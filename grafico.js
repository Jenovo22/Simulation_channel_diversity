// Gráficos locales SVG/HTML: no calculan decisiones ni inventan observaciones.
const Grafico = (() => {
  const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const {f,par}=Docente;
  const colores=['#155f47','#a54b0a','#245b91','#7d3984','#725b05','#007f86'];
  const svg=(titulo,contenido,w=640,h=260)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(titulo)}"><title>${esc(titulo)}</title>${contenido}</svg>`;
  const linea=(x1,y1,x2,y2,color='#64746e',extra='')=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" ${extra}/>`;
  const texto=(x,y,t,extra='')=>`<text x="${x}" y="${y}" ${extra}>${esc(t)}</text>`;
  function bits(cadena,marca=0,k=2) {
    return `<div class="tiraBits" aria-label="Bits con grupo observado resaltado">${[...cadena].map((b,i)=>`<span class="${i>=marca*k&&i<(marca+1)*k?'elegido':''}"><small>${i+1}</small>${b}</span>`).join('')}</div>`;
  }
  function constelacion(tabla,t,{original=false,zoom=1,nube=[]}={}) {
    const puntos=tabla.map(p=>original?p.iq:p.x),rx=original?t.iq:t.z;
    const rango=Math.max(...puntos.flat().map(Math.abs),1)*1.3/zoom;
    const px=x=>170+115*x/rango,py=y=>145-115*y/rango;
    let d=linea(35,145,305,145)+linea(170,20,170,265)+texto(307,148,'I')+texto(174,20,'Q');
    for(const eje of [0,1]) {
      const niveles=[...new Set(puntos.map(p=>p[eje]))].sort((a,b)=>a-b);
      niveles.slice(1).forEach((v,i)=>{const m=(v+niveles[i])/2;d+=eje?linea(35,py(m),305,py(m),'#9b7b52','stroke-dasharray="4 4"'):linea(px(m),20,px(m),265,'#9b7b52','stroke-dasharray="4 4"');});
    }
    nube.slice(0,200).forEach(p=>{if(p.every(v=>Math.abs(v)<=rango)) d+=`<circle cx="${px(p[0])}" cy="${py(p[1])}" r="2" fill="#245b91" opacity=".35"/>`;});
    puntos.forEach((p,i)=>{d+=`<circle cx="${px(p[0])}" cy="${py(p[1])}" r="4" fill="#155f47"/>`+texto(px(p[0]),py(p[1])-9,tabla[i].bits,'text-anchor="middle"');});
    const tx=original?t.iq:t.x;
    d+=`<circle cx="${px(tx[0])}" cy="${py(tx[1])}" r="8" fill="none" stroke="#155f47" stroke-width="2"/>`;
    if(rx.every(v=>Math.abs(v)<=rango)) d+=`<path d="M${px(rx[0])-6} ${py(rx[1])-6} l12 12 m-12 0 l12 -12" stroke="#a54b0a" stroke-width="3"/>`;
    d+=texto(15,288,original?'Coordenadas relativas originales':'Normalizada: círculo TX · cruz z antes de decidir');
    return svg(original?'Constelación original I/Q':'Constelación normalizada y observación compensada',d,340,305);
  }
  function series(datos,titulo,{marcas=[],componentes=['I','Q'],contribucion=null,portadora=false}={}) {
    const w=640,h=260,maxN=datos.length,incremento=Math.max(1,Math.ceil(maxN/600));
    const limite=Math.max(.01,...datos.flat().map(Math.abs),...(contribucion?contribucion.flat().map(Math.abs):[]));
    const px=i=>42+i*570/Math.max(1,maxN-1),py=v=>125-v*90/limite;
    let d=linea(42,125,615,125)+texto(7,30,f(limite))+texto(7,219,f(-limite))+texto(42,245,'muestras / índices de símbolo →');
    for(let q=0;q<Math.min(2,datos[0]?.length||0);q++) {
      const pts=[];for(let i=0;i<maxN;i+=incremento) pts.push(`${px(i)},${py(datos[i][q])}`);
      d+=`<polyline points="${pts.join(' ')}" fill="none" stroke="${colores[q]}" stroke-width="1.8" ${q?'stroke-dasharray="5 3"':''}/>`+texto(460+q*75,25,componentes[q],`fill="${colores[q]}"`);
    }
    if(contribucion){const pts=[];for(let i=0;i<maxN;i+=incremento) pts.push(`${px(i)},${py(contribucion[i]?.[0]||0)}`);d+=`<polyline points="${pts.join(' ')}" fill="none" stroke="#7d3984" stroke-width="2" stroke-dasharray="2 3"/>`+texto(42,25,'Punteado: contribución I del símbolo seleccionado');}
    marcas.filter(m=>m>=0&&m<maxN).slice(0,80).forEach(m=>{d+=linea(px(m),35,px(m),215,'#819b92','stroke-dasharray="2 5"')+`<circle cx="${px(m)}" cy="${py(datos[m][0])}" r="4" fill="#245b91"/>`;});
    if(portadora)d+=texto(42,234,'RF ilustrativa: I(t)cos(2πfct) − Q(t)sen(2πfct); fc arbitraria, no canal RF');
    return svg(titulo,d,w,h);
  }
  function vectores(vector,titulo) {
    const rango=Math.max(1,...vector.flat().map(Math.abs))*1.25,px=v=>320+v*150/rango,py=v=>130-v*95/rango;
    let d=linea(120,130,520,130)+linea(320,20,320,240);
    vector.forEach((p,i)=>{d+=linea(320,130,px(p[0]),py(p[1]),colores[i%colores.length],'stroke-width="3"')+`<circle cx="${px(p[0])}" cy="${py(p[1])}" r="4" fill="${colores[i%colores.length]}"/>`+texto(px(p[0])+5,py(p[1])-6,`${i+1}: ${par(p)}`);});
    return svg(titulo,d+texto(40,25,titulo));
  }
  function tabla(encabezados,filas) {
    return `<div class="tablaDesplazable"><table><thead><tr>${encabezados.map(v=>`<th scope="col">${esc(v)}</th>`).join('')}</tr></thead><tbody>${filas.map(row=>`<tr>${row.map(v=>`<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  function topologia(c,conceptual='') {
    const b=(nombre,p)=>`<button type="button" data-etapa="${p}">${esc(nombre)}</button>`;
    if(conceptual){const a=Docente.conceptos[conceptual];return `<div class="conceptual"><strong>Recorrido conceptual · ${a.nombre} · sin curvas numéricas</strong><div class="nodo">${b(a.recursos[0],5)} → <div class="ramas">${b(a.recursos[1],7)}${b(a.recursos[2],7)}</div> → ${b(a.recursos[3],12)}</div></div>`;}
    if(c.tecnica==='Alamouti') return `<div class="nodo">${b('Par → Alamouti / √2',5)} → <div class="ramas">${b('TX 1: x₁, −x₂* → h₁',7)}${b('TX 2: x₂, x₁* → h₂',7)}</div> → ${b('Suma en una RX + n[t]',8)} → ${b('Decodificar par',12)} → ${b('Decidir',13)}</div>`;
    return `<div class="nodo">${b('Una TX · Es=1',5)} → <div class="ramas">${Array.from({length:c.ramas},(_,i)=>b(`h${i+1} → RX ${i+1} + n${i+1}`,7)).join('')}</div> → ${b(c.canal==='multitrayecto'?'FIR SISO · ecos + ISI':`${c.tecnica} · compensación única`,12)} → ${b('Decisión',13)}</div>`;
  }
  function etapa(tipo,r,s,o,zoom=1) {
    const t=r.trazas[s],k=r.parametros.k;
    if(tipo==='bits') return bits(r.bits,s,k);
    if(tipo==='grupos') return `<div class="grupos">${r.trazas.map((a,i)=>`<span class="${i===s?'elegido':''}">${a.bits}${a.relleno?` (${a.relleno} relleno)`:''}</span>`).join(' | ')}</div>`;
    if(tipo==='gray') return tabla(['Bits','I,Q originales','Hamming respecto al elegido'],r.tabla.map(p=>[p.bits,par(p.iq),[...p.bits].filter((b,i)=>b!==t.bits[i]).length]));
    if(tipo==='iq') return vectores([t.iq],'I y Q originales: proyecciones de un símbolo');
    if(tipo==='normalizacion') return `<div class="comparacion">${constelacion(r.tabla,t,{original:true,zoom})}${constelacion(r.tabla,t,{zoom})}</div><p>Los ejes originales y normalizados tienen unidades distintas, rotuladas; no se renormaliza la realización corta.</p>`;
    if(tipo==='recursos') return t.tx?tabla(['Tiempo','TX 1','TX 2'],t.tx.map((row,i)=>[i+1,...row.map(par)])):topologia(r.parametros);
    if(tipo==='pulso'&&o.antenas) return o.antenas.map((a,i)=>'<h4>TX '+(i+1)+' · slots Alamouti a energía total fija</h4>'+series(a.tx,'Pulso por antena TX '+(i+1)+' sin canal',{contribucion:a.contribucion})).join('');
    if(tipo==='pulso') return series(o.tx,'Onda TX ideal RRC I/Q',{contribucion:o.contribucion})+series(o.tx.map((v,i)=>[v[0]*Math.cos(2*Math.PI*i/8)-v[1]*Math.sin(2*Math.PI*i/8)]),'Portadora ilustrativa, fc = 1/8 ciclos/muestra',{portadora:true});
    if(tipo==='propagacion') return r.taps?series(r.taps,'Respuesta impulsional compleja: ecos y retardos en símbolos'):vectores(t.h,'Ganancias complejas por enlace (no son bits de referencia)')+tabla(['Rama / instante','Contribución limpia (y−n)','Observación y'],t.y.map((y,i)=>[i+1,par(Numerico.complejo.sub(y,t.ruido[i])),par(y)]));
    if(tipo==='ruido') return t.ruido.length?vectores(t.ruido,'Vectores de ruido realizados por RX o instante'):tabla(['Modelo','N₀'],[['Ruido en convolución completa',f(r.parametros.n0)]]);
    if(tipo==='filtro') return series(o.rx,'Salida de filtro adaptado de referencia ideal');
    if(tipo==='muestreo') return series(o.rx,'Muestras alineadas: referencia ideal',{marcas:o.muestras.map((_,i)=>o.retardoTotal+i*o.sps)});
    if(tipo==='csi') return tabla(['Enlace','h real (diagnóstico)','ĥ usado en RX','Pilotos observados'],t.h.map((h,i)=>[i+1,par(h),par(t.hEst[i]),t.pilotosRx?.[i]?.map(par).join(' · ')||'No se estima: CSI perfecta']));
    if(tipo==='combinar') return r.eq?series(r.eq.respuesta,'Respuesta conjunta canal × FIR; pico alineado en D'):t.aportes?vectores(t.aportes,'Aportes ponderados antes de dividir por el denominador')+tabla(['Rama','Peso','Aporte ponderado'],t.pesos.map((w,i)=>[i+1,par(w),par(t.aportes[i])]))+'<p>Ganancia nominal de SNR basada en ĥ: '+f(t.gananciaSNR)+' (lineal); no es una medición independiente si ĥ es estimada.</p>':tabla(['Símbolo seleccionado','z elegido','z compañero'],[[s+1,par(t.z),par(r.trazas[t.companero].z)]]);
    if(tipo==='decision') return constelacion(r.tabla,t,{zoom,nube:r.trazas.map(v=>v.z)})+tabla(['Candidato','d²(z,c)','Decisión'],r.tabla.map((p,i)=>[p.bits,f(t.d2[i]),i===t.indice?'← mínimo':'']));
    if(tipo==='demapeo') return `<p class="grande">Índice ${t.indice} → <mark>${esc(t.rx)}</mark></p>`+bits(t.rx,0,k);
    if(tipo==='recuperacion') return `<h4>Referencia útil TX</h4>${bits(r.bits,s,k)}<h4>Recuperada útil RX</h4>${bits(r.trazas.map(v=>v.rx.slice(0,v.bitsUtiles)).join(''),s,k)}`;
    if(tipo==='metricas') return tabla(['Métrica','Errores / denominador','Resultado'],[['BER',`${r.eb} / ${r.bitsEvaluados}`,r.ber],['SER',`${r.es} / ${r.simbolosEvaluados}`,r.ser],['EVM antes de decidir','Símbolos útiles completos',r.evm],['Símbolos parciales',r.simbolosParciales,'Excluidos de SER/EVM'],['Borrados',r.borrados,'No descartados de BER']]);
    return tabla(['Evidencia','Qué permite concluir'],[[`${r.eb}/${r.bitsEvaluados} bits erróneos`,'Solo esta realización, no una mejora general'],[r.intervaloBER?.superiorCero?`Límite 95% independiente: ${r.intervaloBER.superiorCero}`:'Sin límite binomial independiente aplicable',r.incertidumbre],['Tasa útil asintótica',f(r.parametros.tasaUtil)],['Paso siguiente','Ejecutar réplicas en modo Simulación/Investigación']]);
  }
  function curvas(filas) {
    if(!filas.length)return '';
    const snrs=filas.map(v=>v.snrDb),min=Math.min(...snrs),max=Math.max(...snrs);
    const positivos=filas.flatMap(v=>[v.ber||1/v.bitsEvaluados,v.ser||1/v.simbolosEvaluados,v.teoria]).filter(v=>Number.isFinite(v)&&v>0);
    const ymin=Math.min(-4,Math.max(-14,Math.floor(Math.log10(Math.min(...positivos)))));
    const px=v=>65+(v-min)*510/Math.max(1,max-min),py=v=>35+Math.log10(v)/ymin*235;
    const grupos=[...new Set(filas.map(v=>v.serie||v.formato))];
    let d=linea(65,35,65,270)+linea(65,270,585,270);
    for(let e=0;e>=ymin;e--)d+=linea(65,py(10**e),585,py(10**e),'#dbe4df')+texto(8,py(10**e)+4,`10^${e}`);
    d+=texto(70,320,'SNR [dB], convención en tabla; BER sólida · SER discontinua')+texto(70,342,'▽ cero errores: ubicado en 1/N (no BER medida); huecos si faltan errores');
    grupos.forEach((g,j)=>{
      const rows=filas.filter(v=>(v.serie||v.formato)===g).sort((a,b)=>a.snrDb-b.snrDb),color=colores[j%colores.length];
      for(const metrica of ['ber','ser','teoria']) {
        let previo=null;
        rows.forEach(v=>{
          const n=metrica==='ser'?v.simbolosEvaluados:v.bitsEvaluados,valor=v[metrica];
          if(valor===null||valor===undefined)return;
          if(metrica==='teoria'&&valor<=0){previo=null;return;}
          const y=valor>0?valor:1/n,x=px(v.snrDb);
          if(y<10**ymin||y>1){previo=null;return;}
          const fiable=metrica==='teoria'||(metrica==='ber'?v.eb:v.es)>=20;
          if(previo&&fiable)d+=linea(previo[0],previo[1],x,py(y),color,metrica==='ser'?'stroke-dasharray="6 4"':metrica==='teoria'?'stroke-dasharray="2 4"':'stroke-width="2"');
          if(valor===0)d+=`<path d="M${x-5} ${py(y)-4} h10 l-5 9 Z" fill="white" stroke="${color}"><title>0/${n}; marcador 1/N, no BER medida</title></path>`;
          else d+=`<circle cx="${x}" cy="${py(y)}" r="${fiable?3:4}" fill="${fiable?color:'white'}" stroke="${color}"><title>${esc(g)} ${metrica}=${valor}; ${n} evaluados</title></circle>`;
          previo=fiable?[x,py(y)]:null;
        });
      }
      d+=texto(80+(j%2)*260,365+Math.floor(j/2)*22,g,`fill="${color}"`);
    });
    return svg('BER y SER logarítmicas; puntos con pocos errores no se unen; teoría AWGN punteada',d,640,390+Math.ceil(grupos.length/2)*22);
  }
  return {esc,svg,bits,constelacion,series,vectores,tabla,topologia,etapa,curvas};
})();
