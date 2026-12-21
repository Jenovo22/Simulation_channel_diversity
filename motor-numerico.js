// Motor compartido: script clásico después de motor.js o módulo CommonJS.
const Numerico = ((M) => {
  'use strict';
  const version = '2.0.0';
  const complejo = {
    add: (a,b) => [a[0]+b[0],a[1]+b[1]],
    sub: (a,b) => [a[0]-b[0],a[1]-b[1]],
    mul: (a,b) => [a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],
    conj: a => [a[0],-a[1]],
    esc: (a,s) => [a[0]*s,a[1]*s],
    abs2: a => a[0]*a[0]+a[1]*a[1],
    div: (a,b) => complejo.esc(complejo.mul(a,complejo.conj(b)),1/complejo.abs2(b))
  };
  const C=complejo;
  const entero=(x,min,max,nombre)=>{
    if(!Number.isInteger(x)||x<min||x>max) throw Error(`${nombre}: entero entre ${min} y ${max}.`);
    return x;
  };
  const finito=(x,min,max,nombre)=>{
    if(!Number.isFinite(x)||x<min||x>max) throw Error(`${nombre}: valor entre ${min} y ${max}.`);
    return x;
  };
  function derivar(semilla,etiqueta) {
    let h=(Number(semilla)>>>0)^2166136261;
    for(const c of String(etiqueta)) h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;
    return h||1;
  }
  function aleatorio(semilla) {
    // Mulberry32 para simulación, no apto para usos criptográficos.
    let a=Number(semilla)>>>0, reserva=null;
    function uniforme() {
      a=(a+0x6D2B79F5)>>>0;
      let t=Math.imul(a^(a>>>15),1|a);
      t^=t+Math.imul(t^(t>>>7),61|t);
      return ((t^(t>>>14))>>>0)/4294967296;
    }
    function normal() {
      if(reserva!==null){const v=reserva;reserva=null;return v;}
      const r=Math.sqrt(-2*Math.log(1-uniforme())), t=2*Math.PI*uniforme();
      reserva=r*Math.sin(t);return r*Math.cos(t);
    }
    return {uniforme,normal};
  }
  function prbs31(semilla=1) {
    let estado=entero(semilla,1,0x7fffffff,'Semilla PRBS31');
    function siguiente() {
      // Salida MSB, desplaza a izquierda; realimentación bit30 XOR bit27.
      const salida=(estado>>>30)&1, bit=((estado>>>30)^(estado>>>27))&1;
      estado=((estado<<1)&0x7fffffff)|bit;
      return salida;
    }
    return {siguiente,bits:n=>Array.from({length:entero(n,1,10000000,'Bits')},siguiente).join(''),estado:()=>estado};
  }
  function crearEstado(semilla=1) {
    entero(semilla,0,0xffffffff,'Semilla');
    return {
      fuente:prbs31(derivar(semilla,'bits')&0x7fffffff||1),
      comun:aleatorio(derivar(semilla,'canal-comun')),
      canal:Array.from({length:4},(_,i)=>aleatorio(derivar(semilla,`canal-${i}`))),
      ruido:Array.from({length:4},(_,i)=>aleatorio(derivar(semilla,`ruido-${i}`))),
      pilotos:Array.from({length:4},(_,i)=>aleatorio(derivar(semilla,`pilotos-${i}`)))
    };
  }
  const gauss=r=>[r.normal()/Math.SQRT2,r.normal()/Math.SQRT2];
  const ruido=(rng,n0)=>C.esc(gauss(rng),Math.sqrt(n0));
  function rrc(sps=8,beta=.35,span=10) {
    entero(sps,2,32,'Muestras/símbolo');entero(span,2,32,'Extensión');
    finito(beta,0,1,'Roll-off');
    if(span*sps%2) throw Error('El filtro requiere retardo de grupo entero.');
    const h=Array.from({length:span*sps+1},(_,i)=>{
      const t=(i-span*sps/2)/sps;
      if(Math.abs(t)<1e-12) return 1+beta*(4/Math.PI-1);
      if(beta===0) return Math.sin(Math.PI*t)/(Math.PI*t);
      if(Math.abs(Math.abs(t)-1/(4*beta))<1e-10)
        return beta/Math.SQRT2*((1+2/Math.PI)*Math.sin(Math.PI/(4*beta))+(1-2/Math.PI)*Math.cos(Math.PI/(4*beta)));
      return (Math.sin(Math.PI*t*(1-beta))+4*beta*t*Math.cos(Math.PI*t*(1+beta)))/(Math.PI*t*(1-(4*beta*t)**2));
    });
    const e=Math.sqrt(h.reduce((s,v)=>s+v*v,0));
    return h.map(v=>v/e);
  }
  function convolucion(x,h) {
    const y=Array.from({length:x.length+h.length-1},()=>[0,0]);
    x.forEach((v,i)=>h.forEach((a,j)=>{y[i+j]=C.add(y[i+j],C.mul(v,a));}));
    return y;
  }
  function onda(x,{sps=8,beta=.35,span=10,seleccion=0}={}) {
    if(!x.length||x.length>4096) throw Error('La vista de onda admite de 1 a 4096 símbolos.');
    const pulso=rrc(sps,beta,span), up=Array.from({length:(x.length-1)*sps+1},()=>[0,0]);
    x.forEach((v,i)=>up[i*sps]=v);
    const tx=convolucion(up,pulso.map(v=>[v,0]));
    const rx=convolucion(tx,[...pulso].reverse().map(v=>[v,0]));
    const retardoTotal=pulso.length-1;
    const muestras=x.map((_,i)=>rx[retardoTotal+i*sps]);
    const energia=x.reduce((s,v)=>s+C.abs2(v),0);
    const evm=Math.sqrt(muestras.reduce((s,v,i)=>s+C.abs2(C.sub(v,x[i])),0)/energia);
    const contribucion=tx.map((_,i)=>{
      const j=i-seleccion*sps;
      return j>=0&&j<pulso.length?C.esc(x[seleccion]||[0,0],pulso[j]):[0,0];
    });
    return {sps,beta,span,pulso,tx,rx,muestras,retardoGrupo:(pulso.length-1)/2,retardoTotal,evm,contribucion,
      modelo:'Onda ideal sin canal: incluye transitorios completos; muestra después de ambos retardos de grupo.'};
  }
  function combinar(y,h,modo='MRC') {
    if(!['SISO','SC','EGC','MRC'].includes(modo)||!y.length||y.length!==h.length) throw Error('Combinador o dimensiones incompatibles.');
    const potencias=h.map(C.abs2);
    let pesos,denominador,rama=null;
    if(modo==='SC'||modo==='SISO') {
      rama=modo==='SISO'?0:potencias.indexOf(Math.max(...potencias));
      pesos=h.map((v,i)=>i===rama?C.conj(v):[0,0]);denominador=potencias[rama];
    } else if(modo==='EGC') {
      pesos=h.map((v,i)=>potencias[i]>0?C.esc(C.conj(v),1/Math.sqrt(potencias[i])):[0,0]);
      denominador=potencias.reduce((s,v)=>s+Math.sqrt(v),0);
    } else {pesos=h.map(C.conj);denominador=potencias.reduce((s,v)=>s+v,0);}
    const aportes=y.map((v,i)=>C.mul(pesos[i],v));
    const borrado=denominador<=1e-14;
    const z=borrado?[0,0]:C.esc(aportes.reduce(C.add,[0,0]),1/denominador);
    const potenciaPesos=pesos.reduce((s,v)=>s+C.abs2(v),0);
    return {z,pesos,aportes,denominador,rama,borrado,
      gananciaSNR:borrado?0:denominador**2/potenciaPesos};
  }
  function alamoutiCodificar([a,b]) {
    return [[C.esc(a,1/Math.SQRT2),C.esc(b,1/Math.SQRT2)],
      [C.esc(C.conj(b),-1/Math.SQRT2),C.esc(C.conj(a),1/Math.SQRT2)]];
  }
  function alamoutiDecodificar([a,b],[h1,h2]) {
    const denominador=C.abs2(h1)+C.abs2(h2), borrado=denominador<=1e-14;
    const z=borrado?[[0,0],[0,0]]:[
      C.esc(C.add(C.mul(C.conj(h1),a),C.mul(h2,C.conj(b))),Math.SQRT2/denominador),
      C.esc(C.sub(C.mul(C.conj(h2),a),C.mul(h1,C.conj(b))),Math.SQRT2/denominador)];
    return {z,denominador,borrado,gananciaSNR:denominador/2};
  }
  function estimarLS(pilotosTx,pilotosRx) {
    if(pilotosTx.length!==pilotosRx.length||!pilotosTx.length) throw Error('Pilotos incompatibles.');
    const energia=pilotosTx.reduce((s,v)=>s+C.abs2(v),0);
    if(energia===0) throw Error('Pilotos sin energía.');
    return C.esc(pilotosRx.reduce((s,v,i)=>C.add(s,C.mul(C.conj(pilotosTx[i]),v)),[0,0]),1/energia);
  }
  function canalPlano(c,e) {
    if(['ideal','awgn'].includes(c.canal)) return Array.from({length:c.tecnica==='Alamouti'?2:c.ramas},()=>[1,0]);
    const comun=gauss(e.comun), numero=c.tecnica==='Alamouti'?2:c.ramas;
    return Array.from({length:numero},(_,i)=>{
      const g=C.add(C.esc(comun,Math.sqrt(c.rho)),C.esc(gauss(e.canal[i]),Math.sqrt(1-c.rho)));
      if(c.canal==='rayleigh'||c.kLineal===0) return g;
      return C.add([Math.sqrt(c.kLineal/(c.kLineal+1))*Math.cos(c.faseLOS),Math.sqrt(c.kLineal/(c.kLineal+1))*Math.sin(c.faseLOS)],C.esc(g,Math.sqrt(1/(c.kLineal+1))));
    });
  }
  function configurar(opciones={}) {
    const c={formato:'QPSK',canal:'ideal',tecnica:'SISO',ramas:1,semilla:1,snrDb:10,eje:'Es/N0',
      rho:0,kLineal:1,faseLOS:0,csi:'perfecta',pilotos:8,coherencia:1,cantidadBits:12000,
      limiteTrazas:240,sinRuido:false,...opciones};
    if(!Object.hasOwn(M.formatos,c.formato)) throw Error('Modulación no admitida.');
    if(!['ideal','awgn','rayleigh','rician','multitrayecto'].includes(c.canal)) throw Error('Canal no admitido.');
    if(!['SISO','SC','EGC','MRC','Alamouti'].includes(c.tecnica)) throw Error('Técnica conceptual: no existe simulación numérica.');
    if(!['perfecta','pilotos'].includes(c.csi)) throw Error('CSI no admitida.');
    if(!['Es/N0','Eb/N0'].includes(c.eje)) throw Error('Eje SNR no admitido.');
    entero(c.ramas,1,4,'Ramas');entero(c.semilla,0,0xffffffff,'Semilla');
    entero(c.coherencia,1,1000000,'Coherencia');entero(c.pilotos,1,1024,'Pilotos');
    entero(c.cantidadBits,1,10000000,'Cantidad de bits');entero(c.limiteTrazas,0,10000,'Trazas');
    finito(c.snrDb,-40,100,'SNR dB');finito(c.rho,0,1,'Correlación');finito(c.kLineal,0,1e9,'K lineal');finito(c.faseLOS,-1e6,1e6,'Fase LOS');
    if(c.kDb!==undefined) c.kLineal=10**(finito(c.kDb,-100,90,'K dB')/10);
    if(c.tecnica==='SISO') c.ramas=1;
    if(c.tecnica==='Alamouti') {
      if(c.ramas!==1) throw Error('Alamouti implementado únicamente como 2×1.');
      c.coherencia=Math.max(2,c.coherencia);
      if(c.coherencia%2) throw Error('La coherencia de Alamouti debe contener pares completos.');
    }
    if(c.canal==='multitrayecto'&&(c.tecnica!=='SISO'||c.csi!=='perfecta'))
      throw Error('Multitrayecto solo SISO con CSI perfecta de taps; falta un modelo selectivo de diversidad/estimación.');
    if(c.canal==='ideal') c.sinRuido=true;
    c.k=M.formatos[c.formato];
    // Pilotos unitarios por enlace y bloque; Alamouti usa pilotos ortogonales en tiempo.
    c.usosPiloto=c.csi==='pilotos'?c.pilotos*(c.tecnica==='Alamouti'?2:1):0;
    c.tasaUtil=c.coherencia/(c.coherencia+c.usosPiloto);
    c.esN0Db=c.snrDb+(c.eje==='Eb/N0'?10*Math.log10(c.k*c.tasaUtil):0);
    c.n0=c.sinRuido?0:10**(-c.esN0Db/10);
    return c;
  }
  function alfabeto(formato) {
    const k=M.formatos[formato],media={'QPSK':2,'8-QAM':6,'16-QAM':10}[formato];
    return Array.from({length:2**k},(_,i)=>{
      const bits=i.toString(2).padStart(k,'0'),iq=M.mapear(bits);
      return {bits,iq,x:M.normalizar(iq,media)};
    });
  }
  function tapsNormalizados(taps=[{retardo:0,h:[1,0]},{retardo:1,h:[.35,.2]}]) {
    if(!Array.isArray(taps)||!taps.length||taps.length>17) throw Error('Se requieren de 1 a 17 trayectos.');
    const h=Array.from({length:17},()=>[0,0]);let ultimo=0;
    taps.forEach(t=>{
      entero(t.retardo,0,16,'Retardo en símbolos');
      if(!Array.isArray(t.h)||t.h.length!==2||!t.h.every(Number.isFinite)) throw Error('Ganancia compleja inválida.');
      h[t.retardo]=C.add(h[t.retardo],t.h);ultimo=Math.max(ultimo,t.retardo);
    });
    const e=h.reduce((s,v)=>s+C.abs2(v),0);
    if(e<1e-14) throw Error('Canal sin energía.');
    return h.slice(0,ultimo+1).map(v=>C.esc(v,1/Math.sqrt(e)));
  }
  function resolver(A,b) {
    // Eliminación gaussiana compleja con pivoteo parcial, sistema acotado a 64.
    const n=b.length, a=A.map((row,i)=>row.map(v=>[...v]).concat([[...b[i]]]));
    for(let k=0;k<n;k++) {
      let p=k;for(let i=k+1;i<n;i++) if(C.abs2(a[i][k])>C.abs2(a[p][k])) p=i;
      [a[k],a[p]]=[a[p],a[k]];
      if(C.abs2(a[k][k])<1e-24) throw Error('Ecualizador singular: aumente regularización.');
      const divisor=a[k][k];for(let j=k;j<=n;j++) a[k][j]=C.div(a[k][j],divisor);
      for(let i=0;i<n;i++) if(i!==k) {
        const factor=a[i][k];for(let j=k;j<=n;j++) a[i][j]=C.sub(a[i][j],C.mul(factor,a[k][j]));
      }
    }
    return a.map(row=>row[n]);
  }
  function ecualizador(h,{longitud=15,retardo=h.length-1,regularizacion=1e-8}={}) {
    entero(longitud,1,64,'Longitud FIR');entero(retardo,0,h.length+longitud-2,'Alineación FIR');
    finito(regularizacion,1e-12,1e6,'Regularización');
    const filas=h.length+longitud-1;
    const matriz=Array.from({length:filas},(_,r)=>Array.from({length:longitud},(_,j)=>h[r-j]||[0,0]));
    const A=Array.from({length:longitud},(_,i)=>Array.from({length:longitud},(_,j)=>{
      let s=matriz.reduce((v,row)=>C.add(v,C.mul(C.conj(row[i]),row[j])),[0,0]);
      if(i===j) s=C.add(s,[regularizacion,0]);return s;
    }));
    const f=resolver(A,matriz[retardo].map(C.conj));
    return {f,retardo,regularizacion,respuesta:convolucion(h,f)};
  }
  function intervalo(errores,n) {
    if(!n) return {inferior:null,superior:null,superiorCero:null,metodo:'Sin datos'};
    const z=1.959963984540054,p=errores/n,d=1+z*z/n;
    const medio=(p+z*z/(2*n))/d,margen=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;
    return {inferior:Math.max(0,medio-margen),superior:Math.min(1,medio+margen),
      superiorCero:errores===0?-Math.expm1(Math.log(.05)/n):null,metodo:'Wilson bilateral 95%; límite cero unilateral 95%, hipótesis de bits independientes'};
  }
  function simular(opciones={}) {
    const c=configurar(opciones), e=opciones.estado||crearEstado(c.semilla), tabla=alfabeto(c.formato);
    let bits=c.bits===undefined?e.fuente.bits(c.cantidadBits):c.bits;
    if(typeof bits!=='string'||!/^[01]+$/.test(bits)||bits.length>10000000) throw Error('Fuente binaria no vacía de hasta diez millones de bits.');
    const utiles=bits.length, unidad=c.k*(c.tecnica==='Alamouti'?2:1);
    const relleno=(unidad-bits.length%unidad)%unidad;
    const padded=bits+'0'.repeat(relleno), grupos=padded.match(new RegExp(`.{${c.k}}`,'g'));
    const x=grupos.map(b=>tabla[parseInt(b,2)].x), trazas=[];
    let eb=0,es=0,simbolosEvaluados=0,simbolosParciales=0,borrados=0,errorEVM=0,energiaEVM=0;
    let h,hEst,pilotosRx, multicanal=null, eq=null, yMulti=null, zMulti=null;
    if(c.canal==='multitrayecto') {
      multicanal=tapsNormalizados(c.taps);
      eq=ecualizador(multicanal,{regularizacion:Math.max(c.n0,1e-8),...c.ecualizador});
      yMulti=convolucion(x,multicanal).map(v=>C.add(v,ruido(e.ruido[0],c.n0)));
      // Cola de ruido explícita para el FIR, sin acceso a los símbolos de referencia.
      for(let i=0;i<eq.f.length-1;i++) yMulti.push(ruido(e.ruido[0],c.n0));
      zMulti=convolucion(yMulti,eq.f);
    }
    function nuevoCanal() {
      h=canalPlano(c,e);pilotosRx=[];
      hEst=h.map((v,i)=>{
        if(c.csi==='perfecta') return [...v];
        const tx=Array.from({length:c.pilotos},()=>[1,0]);
        const rx=tx.map(p=>C.add(C.mul(v,p),ruido(e.pilotos[i],c.n0)));
        pilotosRx.push(rx);return estimarLS(tx,rx);
      });
    }
    function evaluar(i,z,datos) {
      const decision=M.decidir(z,tabla),rx=M.demapear(tabla,decision.indice);
      const n=Math.min(c.k,Math.max(0,utiles-i*c.k));
      for(let b=0;b<n;b++) if(grupos[i][b]!==rx[b]) eb++;
      if(n===c.k) {simbolosEvaluados++;if(grupos[i]!==rx) es++;}
      else if(n>0) simbolosParciales++;
      if(n>0&&datos.borrado) borrados++;
      if(n===c.k) {errorEVM+=C.abs2(C.sub(z,x[i]));energiaEVM+=C.abs2(x[i]);}
      if(trazas.length<c.limiteTrazas) trazas.push({...tabla[parseInt(grupos[i],2)],bits:grupos[i],indiceFuente:i,
        z,...decision,rx,bitsUtiles:n,relleno:c.k-n,...datos});
    }
    for(let i=0;i<x.length;) {
      if(c.canal==='multitrayecto') {
        const z=zMulti[i+eq.retardo];
        evaluar(i,z,{y:[yMulti[i]],h:[multicanal[0]],hEst:[multicanal[0]],ruido:[],borrado:false,
          taps:multicanal,ecualizador:eq,modelo:'SISO FIR estático, CSI perfecta, guardas cero y retardo en símbolos'});i++;continue;
      }
      if(i%c.coherencia===0) nuevoCanal();
      if(c.tecnica==='Alamouti') {
        const tx=alamoutiCodificar([x[i],x[i+1]]);
        const n=tx.map(()=>ruido(e.ruido[0],c.n0));
        const y=tx.map((fila,t)=>C.add(fila.reduce((s,v,j)=>C.add(s,C.mul(h[j],v)),[0,0]),n[t]));
        const r=alamoutiDecodificar(y,hEst);
        for(let t=0;t<2;t++) evaluar(i+t,r.z[t],{y,h,hEst,ruido:n,tx,companero:i+1-t,pilotosRx,...r,z:r.z[t]});
        i+=2;
      } else {
        const n=h.map((_,j)=>ruido(e.ruido[j],c.n0));
        const y=h.map((v,j)=>C.add(C.mul(v,x[i]),n[j]));
        const r=combinar(y,hEst,c.tecnica);
        evaluar(i,r.z,{y,h,hEst,ruido:n,pilotosRx,...r,snrInstantanea:c.n0?r.gananciaSNR/c.n0:null});i++;
      }
    }
    const ber=eb/utiles,ser=simbolosEvaluados?es/simbolosEvaluados:null;
    // Se informa la hipótesis: fading por bloques correlaciona errores, no son ensayos Bernoulli independientes.
    const independiente=['ideal','awgn'].includes(c.canal)&&c.csi==='perfecta'&&c.tecnica!=='Alamouti';
    const {estado,...parametros}=c;
    delete parametros.bits;
    return {version,parametros,semilla:c.semilla,bits:c.limiteTrazas?bits.slice(0,c.limiteTrazas*c.k):null,
      tabla,trazas,relleno,bitsEvaluados:utiles,simbolosEvaluados,simbolosParciales,eb,es,ber,ser,
      borrados,criterioBorrado:'Denominador ≤ 1e-14: z=0, empate por primer índice; no se descarta ningún bit útil.',
      errorEVM,energiaEVM,evm:energiaEVM?Math.sqrt(errorEVM/energiaEVM):null,
      puntoEVM:'Tras compensación/combinación o FIR y antes de decisión; solo símbolos útiles completos.',
      intervaloBER:independiente?intervalo(eb,utiles):null,
      incertidumbre:independiente?'Intervalo binomial orientativo: bits de QAM pueden compartir errores de símbolo.':'Errores agrupados: usar réplicas independientes; no atribuir intervalo binomial a estos bits.',
      eq,taps:multicanal};
  }
  function q(t) {
    // Aproximación de erf de Abramowitz-Stegun, error absoluto aproximado < 1.5e-7.
    const x=Math.abs(t)/Math.SQRT2,a=1/(1+.3275911*x);
    const erf=1-(((((1.061405429*a-1.453152027)*a)+1.421413741)*a-.284496736)*a+.254829592)*a*Math.exp(-x*x);
    return .5*(1-(t<0?-erf:erf));
  }
  function teoria(formato,esN0Db) {
    const g=10**(esN0Db/10),F=a=>(3*q(a)+2*q(3*a)-q(5*a))/4;
    if(formato==='QPSK') return q(Math.sqrt(g));
    if(formato==='16-QAM') return F(Math.sqrt(g/5));
    if(formato==='8-QAM') {const a=Math.sqrt(g/3);return (2*F(a)+q(a))/3;}
    throw Error('Teoría AWGN no disponible.');
  }
  function agregar(a,r) {
    for(const k of ['eb','es','bitsEvaluados','simbolosEvaluados','simbolosParciales','borrados','errorEVM','energiaEVM']) a[k]=(a[k]||0)+r[k];
    a.ber=a.eb/a.bitsEvaluados;a.ser=a.simbolosEvaluados?a.es/a.simbolosEvaluados:null;
    a.evm=a.energiaEVM?Math.sqrt(a.errorEVM/a.energiaEVM):null;
    return a;
  }
  async function barrer(opciones={}) {
    const {snrs=Array.from({length:13},(_,i)=>i+10),formatos=['QPSK','8-QAM','16-QAM'],
      iteraciones=100,cantidadBits=12000,loteBits=12000,control,onProgress}=opciones;
    entero(iteraciones,1,100000,'Iteraciones');entero(cantidadBits,1,10000000,'Bits/iteración');entero(loteBits,12,100000,'Bits/lote');
    if(!Array.isArray(snrs)||!snrs.length||snrs.length>1000||!Array.isArray(formatos)||!formatos.length) throw Error('Barrido vacío o demasiado extenso.');
    const filas=[],replicas=[], total=snrs.length*formatos.length*iteraciones*cantidadBits;
    let bitsProcesados=0,cancelado=false;
    const {control:omitido,onProgress:callback,estado,...solicitados}=opciones;
    const exportables={...configurar(solicitados),snrs,formatos,iteraciones,cantidadBits,loteBits};
    delete exportables.bits;
    const salida=()=>({version,parametros:exportables,filas,replicas,bitsProcesados,total,cancelado});
    for(const formato of formatos) for(const snrDb of snrs) {
      const punto=configurar({...opciones,formato,snrDb});
      const fila={formato,snrDb,eje:punto.eje,esN0Db:punto.esN0Db,n0:punto.n0,tasaUtil:punto.tasaUtil,
        csi:punto.csi,coherencia:punto.coherencia,pilotos:punto.usosPiloto,
        iteracionesCompletas:0,completa:false};filas.push(fila);
      const valores=[];
      for(let it=0;it<iteraciones;it++) {
        const semilla=derivar(opciones.semilla??1,`${formato}/${snrDb}/${it}`),e=crearEstado(semilla);
        const replica={formato,snrDb,iteracion:it,semilla};
        let hechos=0;
        const unidad=M.formatos[formato]*(opciones.tecnica==='Alamouti'?2:1);
        // Lotes alineados a coherencia para no cambiar el canal en mitad de un bloque.
        const coherencia=opciones.tecnica==='Alamouti'?Math.max(2,opciones.coherencia||2):(opciones.coherencia||1);
        const bloque=unidad*coherencia;
        if(bloque>loteBits) throw Error('La coherencia completa excede el máximo de bits/lote: reduzca coherencia o aumente el lote conscientemente.');
        const lote=Math.floor(loteBits/bloque)*bloque;
        while(hechos<cantidadBits) {
          if(control?.aborted) {cancelado=true;if(hechos){replica.completa=false;replicas.push(replica);}return salida();}
          const n=Math.min(lote,cantidadBits-hechos);
          const r=simular({...opciones,bits:undefined,formato,snrDb,semilla,estado:e,cantidadBits:n,limiteTrazas:0});
          agregar(fila,r);agregar(replica,r);hechos+=n;bitsProcesados+=n;
          if(onProgress) onProgress({bitsProcesados,total,fraccion:bitsProcesados/total,formato,snrDb,iteracion:it});
          await new Promise(resolve=>setTimeout(resolve,0));
        }
        fila.iteracionesCompletas++;replica.completa=true;replicas.push(replica);valores.push(replica.ber);
      }
      const promedio=valores.reduce((s,v)=>s+v,0)/valores.length;
      const se=valores.length>1?Math.sqrt(valores.reduce((s,v)=>s+(v-promedio)**2,0)/(valores.length*(valores.length-1))):null;
      fila.completa=true;
      fila.incertidumbreReplicas={media:promedio,errorEstandar:se,numero:valores.length,
        intervalo95Aproximado:valores.length>=30&&se>0?[Math.max(0,promedio-1.96*se),Math.min(1,promedio+1.96*se)]:null,
        metodo:'Réplicas independientes; error estándar de su media. Intervalo normal aproximado solo con ≥30 réplicas y variabilidad observada; cero errores no demuestra BER nula.'};
      const c=configurar({...opciones,formato,snrDb});
      fila.intervaloBER=['ideal','awgn'].includes(c.canal)&&c.csi==='perfecta'&&c.tecnica!=='Alamouti'?intervalo(fila.eb,fila.bitsEvaluados):null;
      fila.teoria=c.canal==='awgn'&&c.tecnica==='SISO'&&c.csi==='perfecta'?teoria(formato,c.esN0Db):null;
    }
    return salida();
  }
  function csv(resultado) {
    const columnas=['formato','snrDb','eje','esN0Db','n0','tasaUtil','eb','bitsEvaluados','ber','es','simbolosEvaluados','ser','evm','borrados','iteracionesCompletas','completa'];
    const celda=v=>'"'+String(v??'').replaceAll('"','""')+'"';
    return [columnas.join(','),...resultado.filas.map(f=>columnas.map(k=>celda(f[k])).join(','))].join('\n');
  }
  const json=r=>JSON.stringify(r,null,2);
  function snrObjetivo(filas,objetivo) {
    finito(objetivo,0,1,'BER objetivo');
    const orden=filas.filter(f=>f.ber>0&&f.eb>=20&&Number.isFinite(f.snrDb)).sort((a,b)=>a.snrDb-b.snrDb);
    for(let i=1;i<orden.length;i++) {
      const a=orden[i-1],b=orden[i];
      if(a.ber>=objetivo&&b.ber<=objetivo&&a.ber!==b.ber)
        return a.snrDb+(b.snrDb-a.snrDb)*(Math.log(objetivo)-Math.log(a.ber))/(Math.log(b.ber)-Math.log(a.ber));
    }
    return null;
  }
  return {version,complejo,derivar,aleatorio,prbs31,crearEstado,ruido,rrc,convolucion,onda,combinar,
    alamoutiCodificar,alamoutiDecodificar,estimarLS,configurar,alfabeto,tapsNormalizados,ecualizador,
    intervalo,simular,q,teoria,barrer,csv,json,snrObjetivo};
})(typeof module!=='undefined'?require('./motor'):Motor);
if(typeof module!=='undefined') module.exports=Numerico;
