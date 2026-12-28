// Combinación tras compensación y ecualización multicanal estática, con coste acotado.
const RxCombinacion=typeof module!=='undefined'&&module.exports?require('./receptor-acustico.js'):ReceptorAcustico;
const NumCombinacion=typeof module!=='undefined'&&module.exports?require('./motor-numerico.js'):Numerico;
const CombinacionAcustica=(()=>{
  'use strict';
  const MAX_N=16,MAX_L=4;
  const add=([a,b],[c,d])=>[a+c,b+d],mul=([a,b],[c,d])=>[a*c-b*d,a*d+b*c];
  const conj=([a,b])=>[a,-b],scale=([a,b],s)=>[a*s,b*s],power=([a,b])=>a*a+b*b;
  const finite=z=>Array.isArray(z)&&z.length===2&&z.every(Number.isFinite);
  const fail=motivo=>({ok:false,motivo});
  const zero=()=>[0,0];
  function combinarPlano({metodo,plano,observaciones:y,ganancias:g,varianzas:v}={}){
    if(!plano||!['sc','egc','mrc'].includes(metodo)||!Array.isArray(y)||!y.length||y.length>MAX_L
      ||!Array.isArray(g)||!Array.isArray(v)||g.length!==y.length||v.length!==y.length
      ||!y.every(finite)||!g.every(finite)||!v.every(n=>Number.isFinite(n)&&n>=0))return fail('Canal plano/compensado, método, ganancias o varianzas inválidos.');
    let ids=g.map((_,i)=>i).filter(i=>power(g[i])>1e-24);
    if(!ids.length)return fail('No hay ganancia resoluble.');
    if(metodo!=='egc'&&ids.some(i=>v[i]===0))ids=ids.filter(i=>v[i]===0);
    if(metodo==='sc')ids=[ids.reduce((a,b)=>power(g[b])/(v[b]||1)>power(g[a])/(v[a]||1)?b:a)];
    let out=zero(),norm=0;
    for(const i of ids){
      const p=power(g[i]),den=metodo==='egc'?Math.sqrt(p):metodo==='mrc'?(v[i]||1):1;
      out=add(out,scale(mul(conj(g[i]),y[i]),1/den));norm+=p/den;
    }
    const simbolo=scale(out,1/norm);
    return finite(simbolo)?{ok:true,simbolo,ramas:ids}:fail('Combinación no finita.');
  }
  const matrix=(N,fn)=>Array.from({length:N},(_,i)=>Array.from({length:N},(_,j)=>fn(i,j)));
  const vector=(N,fn)=>Array.from({length:N},(_,i)=>fn(i));
  function positiva(R){
    const N=R.length,L=matrix(N,zero),max=Math.max(...R.map((r,i)=>Math.abs(r[i][0])));
    if(!max)return false;
    for(let i=0;i<N;i++)for(let j=0;j<=i;j++){
      if(Math.abs(R[i][j][0]-R[j][i][0])>max*1e-10||Math.abs(R[i][j][1]+R[j][i][1])>max*1e-10)return false;
      let value=R[i][j];
      for(let k=0;k<j;k++)value=add(value,scale(mul(L[i][k],conj(L[j][k])),-1));
      if(i===j){if(value[0]<=max*1e-10||Math.abs(value[1])>max*1e-10)return false;L[i][j]=[Math.sqrt(value[0]),0];}
      else L[i][j]=scale(value,1/L[j][j][0]);
    }
    return true;
  }
  function validar(sistemas,mmse){
    if(!Array.isArray(sistemas)||!sistemas.length||sistemas.length>MAX_L)return false;
    const N=sistemas[0]?.y?.length;
    return Number.isInteger(N)&&N>0&&N<=MAX_N&&sistemas.every(system=>{
      if(!system||typeof system!=='object')return false;
      const {H,y,R}=system;
      return Array.isArray(y)&&y.length===N&&y.every(finite)
        &&Array.isArray(H)&&H.length===N&&H.every(row=>Array.isArray(row)&&row.length===N&&row.every(finite))
        &&(!mmse||(Array.isArray(R)&&R.length===N
          &&R.every(row=>Array.isArray(row)&&row.length===N&&row.every(finite))&&positiva(R)));
    });
  }
  function* resolverConjunto(sistemas,mmse=false){
    if(!validar(sistemas,mmse))return fail('Sistemas incompatibles, covarianza no positiva definida o presupuesto de 16 símbolos excedido.');
    const N=sistemas[0].y.length,A=matrix(N,(i,j)=>[mmse&&i===j?1:0,0]),b=vector(N,zero);
    for(const {H,y,R} of sistemas){
      let W=H,u=y;
      if(mmse){
        u=yield* RxCombinacion.resolver(R,y);
        const cols=[];
        for(let j=0;j<N;j++)cols.push(yield* RxCombinacion.resolver(R,H.map(r=>r[j])));
        if(!u||cols.some(c=>!c))return fail('Covarianza numéricamente singular.');
        W=matrix(N,(i,j)=>cols[j][i]);
      }
      for(let i=0;i<N;i++){
        for(let k=0;k<N;k++){
          b[i]=add(b[i],mul(conj(H[k][i]),u[k]));
          for(let j=0;j<N;j++)A[i][j]=add(A[i][j],mul(conj(H[k][i]),W[k][j]));
        }
        yield;
      }
    }
    const simbolos=yield* RxCombinacion.resolver(A,b);
    return simbolos?{ok:true,simbolos}:fail('Sistema multicanal singular; no se regulariza LS silenciosamente.');
  }
  function* comparar(packet){
    const all=packet.branches??[packet],N=packet.txSymbols.length;
    const branches=all.filter(b=>b.receptor?.csi);
    const salida={version:'p5-02.1',metodos:{},limites:{maxSymbols:MAX_N,maxBranches:MAX_L},
      hipotesis:'CSI estática; ruido independiente entre RX; TX y pilotos compartidos; sin Alamouti'};
    const omitAll=motivo=>{for(const key of ['sc','egc','mrc','ls','mmse'])salida.metodos[key]={motivo};return salida;};
    if(N>MAX_N)return omitAll('Comparación matricial limitada a 16 símbolos útiles.');
    if(!branches.length||all.some(b=>!b.receptor||b.fadingModel!=='none'||b.noiseModel==='wenz'))
      return omitAll('Se requiere CSI estática y ruido nulo o AWGN; Wenz/fading variable no aplican.');
    if(branches.some(b=>JSON.stringify(b.txSamples)!==JSON.stringify(packet.txSamples)))return omitAll('Las ramas no comparten TX.');
    const sistemas=branches.map(branch=>{
      const {radio,taps}=branch.receptor.csi;
      const H=matrix(N,(i,j)=>taps[i-j+radio]??[0,0]);
      const delta=branch.sampleIndices[0]%1;
      const cov=RxCombinacion.covarianza([...branch.pulse].reverse(),delta,branch.sps,branch.perturbaciones?.power??0);
      return {H,y:branch.rxSymbols,R:branch.noiseModel==='awgn'?matrix(N,(i,j)=>[cov(i-j),0]):null};
    });
    const tabla=NumCombinacion.alfabeto(packet.format);
    const publicar=r=>r.ok?{...RxCombinacion.medir(r.simbolos,tabla,packet.bits,packet.txSymbols),simbolos:r.simbolos}:{motivo:r.motivo};
    salida.metodos.ls=publicar(yield* resolverConjunto(sistemas));
    const aptoMMSE=branches.every(b=>b.receptor.csi.modo==='perfecta'&&b.noiseModel==='awgn'&&(b.perturbaciones?.power??0)>0);
    salida.metodos.mmse=aptoMMSE?publicar(yield* resolverConjunto(sistemas,true)):{motivo:'MMSE requiere CSI perfecta y AWGN positivo en todas las ramas.'};
    const compensadas=[];
    for(const sistema of sistemas){
      const {H,y,R}=sistema,z=yield* RxCombinacion.resolver(H,y);
      if(!z)continue;
      const cols=[];
      for(let j=0;j<N;j++)cols.push(yield* RxCombinacion.resolver(H,vector(N,i=>[Number(i===j),0])));
      if(cols.some(c=>!c))continue;
      const inv=matrix(N,(i,j)=>cols[j][i]);
      const varianzas=vector(N,i=>R?R.reduce((sum,row,j)=>row.reduce((s,r,k)=>s+mul(mul(inv[i][j],r),conj(inv[i][k]))[0],sum),0):0);
      if(varianzas.some(v=>!Number.isFinite(v)||v<0))continue;
      compensadas.push({z,varianzas});
    }
    for(const metodo of ['sc','egc','mrc']){
      const results=vector(N,i=>combinarPlano({metodo,plano:true,observaciones:compensadas.map(b=>b.z[i]),
        ganancias:compensadas.map(()=>[1,0]),varianzas:compensadas.map(b=>b.varianzas[i])}));
      salida.metodos[metodo]=results.every(r=>r.ok)?publicar({ok:true,simbolos:results.map(r=>r.simbolo)}):{motivo:'No hay ramas invertibles con covarianza válida para combinar tras ZF.'};
    }
    return salida;
  }
  return {combinarPlano,resolverConjunto,comparar,MAX_N};
})();
if(typeof module!=='undefined')module.exports=CombinacionAcustica;
