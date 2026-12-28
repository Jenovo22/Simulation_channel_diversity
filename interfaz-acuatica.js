// Orquestación de configuración, rutas y paquetes acústicos.
const InterfazAcuatica = (() => {
  'use strict';
  const CAMPOS_CONVENCIONALES=['modo','formato','fuente','bits','longitud','semilla','canal','snr','eje','tecnica','ramas','rho','kdb','kzero','coherencia','csi','pilotos','taps','fir','retardo','sps','beta','span'];
  const IDS_ACUSTICOS={T:'acusticaT',S:'acusticaS',pH:'acusticaPH',fondo:'acusticaFondo',H:'acusticaH',R:'acusticaR',zTX:'acusticaZtx',zRX:'acusticaZrx',f_kHz:'acusticaFrecuencia'};
  let gesto=null,escalaRPresentacion=null;
  let estado=null,aplicacion=null;
  let configuracionRutas=CanalAcustico.configuracionInicial(),configuracionRutasAplicada=null,resultadoRutas=null,snapshotRutas=null;
  const CAMPOS_TRANSFERENCIA={mode:'modoTransferenciaAcustica',frequencyHz:'frecuenciaTransferenciaAcustica',
    referenceDistance_m:'referenciaTransferenciaAcustica',spreadingExponent:'exponenteTransferenciaAcustica'};
  const CAMPOS_PAQUETE={bits:'bitsCadenaAcustica',format:'formatoCadenaAcustica',Rs:'RsCadenaAcustica',
    sps:'spsCadenaAcustica',beta:'betaCadenaAcustica',span:'spanCadenaAcustica'};
  const CAMPOS_RAMA={count:'numeroReceptoresAcusticos',spatialCorrelation:'rhoEspacialAcustica',
    zRX2:'profundidadRx2Acustica',zRX3:'profundidadRx3Acustica',zRX4:'profundidadRx4Acustica'};
  const CAMPOS_PERTURBACIONES={fading:'fadingCadenaAcustica',k:'kCadenaAcustica',rho:'rhoCadenaAcustica',
    velocity:'velocidadCadenaAcustica',noise:'ruidoCadenaAcustica',power:'potenciaRuidoCadenaAcustica',
    shipping:'traficoCadenaAcustica',wind:'vientoCadenaAcustica',seed:'semillaCadenaAcustica'};
  const LOTE_FILAS_PAQUETE=32;
  let transferenciaAplicada=null,ejecucionPaquete=null,paquetePublicado=null;
  let ejecucionBarrido=null,barridoPublicado=null;
  const $=id=>document.getElementById(id);
  const iguales=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  function leerCampos(campos,textos){
    return Object.fromEntries(Object.entries(campos).map(([campo,id])=>{
      const valor=$(id).value;
      return [campo,textos.includes(campo)?valor:valor===''?NaN:Number(valor)];
    }));
  }
  const leerTransferencia=()=>leerCampos(CAMPOS_TRANSFERENCIA,['mode']);
  function leerPaquete(){
    const receptor=$('receptorCadenaAcustica').value;
    return {...leerCampos(CAMPOS_PAQUETE,['bits','format']),
      receptores:leerCampos(CAMPOS_RAMA,[]),combinar:$('combinarCadenaAcustica').value==='comparar',
      perturbaciones:{...leerCampos(CAMPOS_PERTURBACIONES,['fading','noise']),soundSpeed:resultadoRutas.c_mps},
      ...(receptor&&receptor!=='desactivado'?{receptor}:{})};
  }
  function capturarConvencional(){
    const snapshot={};
    for(const id of CAMPOS_CONVENCIONALES){const elemento=$(id);snapshot[id]=elemento.type==='checkbox'?{checked:elemento.checked}:String(elemento.value);}
    return snapshot;
  }
  function restaurarConvencional(snapshot){
    if(!snapshot)return;
    for(const id of CAMPOS_CONVENCIONALES){const elemento=$(id),valor=snapshot[id];if(valor===undefined)continue;
      if(elemento.type==='checkbox')elemento.checked=Boolean(valor&&valor.checked);else elemento.value=String(valor);}
  }
  function leerAcuatico(){
    const valores={};
    for(const [campo,id] of Object.entries(IDS_ACUSTICOS)){
      const raw=$(id).value;
      valores[campo]=campo==='fondo'?String(raw):(raw===''?NaN:Number(raw));
    }
    return valores;
  }
  function renderAcuatico(){
    const c=estado.acustico.borrador;
    $('perfilAcustico').value=c.presetId;
    for(const [campo,id] of Object.entries(IDS_ACUSTICOS))$(id).value=String(c.valores[campo]);
    $('procedenciaAcustica').textContent=`${c.procedencia}${c.modificado?' · Modificado; el restablecimiento es explícito.':''}`;
    renderEstadoAplicada();renderGeometria();actualizarEstadoGraficas();actualizarEstadoRutas();
  }
  function publicar(){if(aplicacion){aplicacion.medioAcuatico=estado;aplicacion.canalAcustico={borrador:configuracionRutas,aplicada:configuracionRutasAplicada,resultado:resultadoRutas};} if(typeof RecorridoAcuatico!=='undefined')RecorridoAcuatico.actualizar();}
  function renderConfiguracionRutas(){
    $('rhoAguaAcustica').value=String(configuracionRutas.rhoAgua_kg_m3);
    $('fronteraSuperiorAcustica').value=configuracionRutas.fronteraSuperior;
    $('rhoAireAcustica').value=String(configuracionRutas.rhoAire_kg_m3);
    $('cAireAcustica').value=String(configuracionRutas.cAire_mps);
    $('materialFondoRuta').value=configuracionRutas.materialFondo;
    $('rhoFondoAcustico').value=String(configuracionRutas.rhoFondo_kg_m3);
    $('cFondoAcustico').value=String(configuracionRutas.cFondo_mps);
    $('numeroRebotesAcusticos').value=String(configuracionRutas.maxRebotes);
  }
  function leerConfiguracionRutas(){
    return {rhoAgua_kg_m3:Number($('rhoAguaAcustica').value),fronteraSuperior:$('fronteraSuperiorAcustica').value,
      rhoAire_kg_m3:Number($('rhoAireAcustica').value),cAire_mps:Number($('cAireAcustica').value),
      materialFondo:$('materialFondoRuta').value,rhoFondo_kg_m3:Number($('rhoFondoAcustico').value),
      cFondo_mps:Number($('cFondoAcustico').value),maxRebotes:Number($('numeroRebotesAcusticos').value)};
  }
  function editarConfiguracionRutas(e){
    const candidate=leerConfiguracionRutas();
    if(['rhoFondoAcustico','cFondoAcustico'].includes(e.target.id))candidate.materialFondo='personalizado';
    configuracionRutas=candidate;
    if(candidate.materialFondo==='personalizado')$('materialFondoRuta').value='personalizado';
    $('procedenciaRutaAcustica').textContent=candidate.materialFondo==='personalizado'
      ?'Propiedades personalizadas para reflexión; se conservan como supuestos del usuario, no como mediciones.'
      :`Valores representativos editables de ${CanalAcustico.MATERIALES_FONDO[candidate.materialFondo]?.nombre||'material'}; no son mediciones.`;
    publicar();actualizarEstadoRutas();
  }
  function seleccionarMaterialRuta(){
    const id=$('materialFondoRuta').value,material=CanalAcustico.MATERIALES_FONDO[id];
    if(material){configuracionRutas={...configuracionRutas,materialFondo:id,rhoFondo_kg_m3:material.rho_kg_m3,cFondo_mps:material.c_mps};renderConfiguracionRutas();}
    else configuracionRutas={...leerConfiguracionRutas(),materialFondo:'personalizado'};
    $('procedenciaRutaAcustica').textContent=id==='personalizado'
      ?'Propiedades personalizadas para reflexión; se conservan como supuestos del usuario, no como mediciones.'
      :`Valores representativos editables de ${material.nombre}; no son mediciones.`;
    publicar();actualizarEstadoRutas();
  }
  function estadoGeometriaAplicada(aplicada){
    const v=aplicada.valores,z=(v.zTX+v.zRX)/2;
    const c=FisicaAcustica.velocidadCoppens({T:v.T,S:v.S,z_m:z});
    return {H_m:v.H,R_m:v.R,zTX_m:v.zTX,zRX_m:v.zRX,c_mps:c.c_mps};
  }
  function snapshotRutaActual(){
    if(!estado.acustico.aplicada)return null;
    return {p1:JSON.parse(JSON.stringify(estado.acustico.borrador.valores)),config:JSON.parse(JSON.stringify(configuracionRutas))};
  }
  function actualizarEstadoRutas(){
    actualizarEstadoPaquete();
    if(!resultadoRutas||!snapshotRutas){$('estadoRutasAcusticas').textContent=estado.acustico.aplicada
      ?'Rutas P2-01 aún no calculadas; use la configuración P1 aplicada.':'Aplique una configuración P1 válida antes de calcular rutas.';return;}
    $('estadoRutasAcusticas').textContent=!rutasVigentes()
      ?'Rutas de la última configuración aplicada; el borrador P1/P2 está obsoleto hasta un cálculo válido. Se conserva el último resultado.'
      :'Rutas calculadas desde la configuración aplicada P1+P2; transferencia P2-02 sin ruido, fading ni BER.';
  }
  function prepararTransferencia(rutas,p1,controles){
    const {mode,frequencyHz}=controles;
    const absorptionAt=f=>FisicaAcustica.absorcionAcuatica({T:p1.T,S:p1.S,pH:p1.pH,
      z_m:(p1.zTX+p1.zRX)/2,f_kHz:f/1000}).alpha_total_db_km;
    try{
      const frequenciesHz=[frequencyHz/2,frequencyHz,frequencyHz*2];
      const opciones=mode==='narrowband'?{...controles,absorption_db_km:absorptionAt(frequencyHz)}:
        {...controles,frequenciesHz,absorptionByFrequency_db_km:frequenciesHz.map(absorptionAt)};
      return {opciones,resultado:CanalAcustico.calcularTransferencia(rutas,opciones)};
    }catch(error){return {opciones:controles,resultado:{ok:false,error:error.message}};}
  }
  function renderRutasCalculadas(){
    if(!resultadoRutas||!snapshotRutas)return;
    const p1=snapshotRutas.p1,geometry=estadoGeometriaAplicada({valores:p1});
    const mapPoint=point=>({x:70+(point.x_m/geometry.R_m)*540,y:56+(point.z_m/geometry.H_m)*248});
    const colors=['#087e8b','#b54708','#7f56d9','#027a48','#b42318','#175cd3','#c11574','#667085','#53389e'];
    const lines=resultadoRutas.rutas.map((route,index)=>{
      const positions=[{x_m:0,z_m:geometry.zTX_m},...route.puntosRebote,{x_m:geometry.R_m,z_m:geometry.zRX_m}].map(mapPoint);
      return `<polyline points="${positions.map(p=>`${p.x.toFixed(3)},${p.y.toFixed(3)}`).join(' ')}" fill="none" stroke="${colors[index%colors.length]}" stroke-width="2"/><text x="${positions[Math.floor(positions.length/2)].x.toFixed(2)}" y="${positions[Math.floor(positions.length/2)].y.toFixed(2)-4}">${route.secuencia.length?route.secuencia.join('→'):'directa'}</text>`;
    }).join('');
    $('diagramaRutasAcusticas').innerHTML=`<svg viewBox="0 0 640 360" role="img" aria-label="Rutas especulares calculadas; la tabla textual contiene sus valores"><title>Rutas acústicas calculadas desde snapshot P1 aplicado</title><line x1="70" y1="56" x2="610" y2="56" stroke="#667085"/><line x1="70" y1="304" x2="610" y2="304" stroke="#667085"/><text x="12" y="60">superficie</text><text x="12" y="308">fondo</text>${lines}<circle cx="70" cy="${(56+geometry.zTX_m/geometry.H_m*248).toFixed(3)}" r="5" fill="#101828"/><circle cx="610" cy="${(56+geometry.zRX_m/geometry.H_m*248).toFixed(3)}" r="5" fill="#101828"/></svg>`;
    const rows=resultadoRutas.rutas.map(route=>{
      const sequence=route.secuencia.length?route.secuencia.join(' → '):'Directa';
      const angle=route.anguloIncidencia_rad===null?'—':`${(route.anguloIncidencia_rad*180/Math.PI).toFixed(4)}°`;
      const gamma=`${route.gamma.re.toPrecision(8)} ${route.gamma.im<0?'−':'+'} j${Math.abs(route.gamma.im).toPrecision(8)}`;const gammaPower=(route.moduloGamma*route.moduloGamma).toPrecision(8);const gammaPhase=Math.atan2(route.gamma.im,route.gamma.re).toPrecision(8);
      const points=route.puntosRebote.map(p=>`${p.frontera}: x=${p.x_m.toPrecision(6)} m, z=${p.z_m} m`).join('; ')||'Sin reflexión';
      const interfaces=route.reflexiones.map(r=>`${r.frontera} (${r.modelo}): Γ=${r.gamma.re.toPrecision(6)} ${r.gamma.im<0?'−':'+'} j${Math.abs(r.gamma.im).toPrecision(6)}, |Γ|²=${(r.modulo*r.modulo).toPrecision(6)}, fase=${r.fase_rad.toPrecision(6)} rad`).join('; ')||'Sin interfaz reflectora';
      return `<tr><th scope="row">${sequence}</th><td>${route.distancia_m.toPrecision(8)} m</td><td>${angle}</td><td>${route.retrasoAbsoluto_s.toPrecision(8)} s</td><td>${route.retrasoRelativo_s.toPrecision(8)} s</td><td>${gamma}</td><td>${gammaPower}; fase ${gammaPhase} rad</td><td>${points}; ${interfaces}</td></tr>`;
    }).join('');
    const c=geometry.c_mps;
    const {opciones:{mode,frequencyHz,referenceDistance_m,spreadingExponent},resultado:transfer}=transferenciaAplicada;
    const transferP1=snapshotRutas.p1;
    const transferRows=transfer.ok?transfer.routes.map(route=>mode==='narrowband'
      ?`${route.id}: absorción ${route.absorptionLoss_db.toFixed(6)} dB; spreading ${route.spreadingLoss_db.toFixed(6)} dB; reflexión ${route.reflectionLoss_db===null?'cero':route.reflectionLoss_db.toFixed(6)+' dB'}; total ${route.totalLoss_db===null?'cero':route.totalLoss_db.toFixed(6)+' dB'}; |H|=${route.pressureAmplitude.toExponential(6)}`
      :`${route.id}: `+route.frequencyResponse.map(bin=>`${bin.frequencyHz} Hz |H|=${bin.pressureAmplitude.toExponential(6)}; absorción=${bin.absorptionLoss_db.toFixed(4)} dB; spreading=${bin.spreadingLoss_db.toFixed(4)} dB`).join(' · ')).join('<br>'):'Transferencia no calculable: revise modo, frecuencia, d_ref, k y configuración P1 aplicada.';
    $('datosRutasAcusticas').innerHTML=`<p>Convención: ${resultadoRutas.convencion}. c=${c.toPrecision(8)} m/s; τ=d/c; Γ conserva solo fase de reflexión; exp(−j2πfτ) se aplica una sola vez. Modo ${mode}; frecuencia ${frequencyHz} Hz; d_ref=${referenceDistance_m} m; k=${spreadingExponent}. Absorción [dB/km] usa ${transferP1.T} °C, ${transferP1.S} ppt, pH ${transferP1.pH}, z representativa ${(transferP1.zTX+transferP1.zRX)/2} m. Broadband muestra H_i(f) por ruta y no realiza convolución circular ni waveform. Sin ruido/fading/BER.</p><p>${transferRows}</p><table><caption>Rutas de imagen acústicas calculadas</caption><thead><tr><th scope="col">Camino y fronteras</th><th scope="col">Longitud</th><th scope="col">Ángulo desde normal</th><th scope="col">Retardo absoluto</th><th scope="col">Retardo relativo a primera llegada</th><th scope="col">Γ total</th><th scope="col">|Γ total|² y fase</th><th scope="col">Puntos y Γ por interfaz</th></tr></thead><tbody>${rows}</tbody></table>`;
    actualizarEstadoRutas();
  }
  function* prepararFilas(items,formatear){
    const filas=[];
    for(let i=0;i<items.length;i++){
      filas.push(formatear(items[i],i));
      if((i+1)%LOTE_FILAS_PAQUETE===0)yield;
    }
    return filas.join('');
  }
  function* renderCadenaMuestras(resultado){
    const muestra=resultado.waveform.slice(0,512),max=Math.max(1e-12,...muestra.flatMap(item=>[Math.abs(item.re),Math.abs(item.im)]));
    const x=i=>24+i*572/Math.max(1,muestra.length-1),y=v=>90-v*66/max;
    const waveI=muestra.map((item,index)=>`${x(index).toFixed(2)},${y(item.re).toFixed(2)}`).join(' ');
    const waveQ=muestra.map((item,index)=>`${x(index).toFixed(2)},${y(item.im).toFixed(2)}`).join(' ');
    const iq=yield* prepararFilas(resultado.iq,item=>`<circle cx="${(520+item.re*60).toFixed(2)}" cy="${(90-item.im*60).toFixed(2)}" r="4" fill="#b54708"><title>Símbolo ${item.symbolIndex+1}: I=${item.re.toPrecision(6)}, Q=${item.im.toPrecision(6)}</title></circle>`);
    const diagrama=`<svg viewBox="0 0 640 190" role="img" aria-label="Forma de onda I/Q a ritmo de muestra y constelación recibida"><title>Forma de onda I/Q y símbolos recibidos por P3</title><line x1="24" y1="90" x2="596" y2="90" stroke="#667085"/><polyline points="${waveI}" fill="none" stroke="#087e8b" stroke-width="2"/><polyline points="${waveQ}" fill="none" stroke="#7f56d9" stroke-width="2" stroke-dasharray="4 3"/><text x="26" y="18">I</text><text x="48" y="18">Q</text><text x="430" y="18">Rx IQ</text><line x1="480" y1="24" x2="480" y2="164" stroke="#667085"/><line x1="410" y1="94" x2="550" y2="94" stroke="#667085"/>${iq}</svg>`;
    const routes=resultado.effectiveRoutes.map(route=>`<tr><th scope="row">${route.id}</th><td>${route.delaySeconds.toPrecision(8)} s</td><td>${route.delaySamples.toPrecision(8)} samples</td><td>${route.relativeDelaySeconds===null?'—':route.relativeDelaySeconds.toPrecision(8)+' s'}</td></tr>`).join('');
    const ramas=resultado.branches?.map((branch,index)=>`<tr><th scope="row">${branch.receiverId||`RX${index+1}`}</th><td>${branch.effectiveRoutes.length}</td><td>${branch.effectiveRoutes[0].delaySeconds.toPrecision(8)} s</td><td>${branch.energy.tx.toPrecision(8)}</td></tr>`).join('')||'';
    const k={QPSK:2,'8-QAM':3,'16-QAM':4}[resultado.format];
    const complejo=([re,im])=>`${re.toPrecision(8)} ${im<0?'−':'+'} j${Math.abs(im).toPrecision(8)}`;
    const symbols=yield* prepararFilas(resultado.rxSymbols,(symbol,index)=>`<tr><th scope="row">${index+1}</th><td>${resultado.timeline.symbolSeconds[index].toPrecision(8)} s</td><td>${complejo(resultado.txSymbols[index])}</td><td>${complejo(symbol)}</td><td>${resultado.bits.slice(index*k,(index+1)*k)} → ${resultado.bitsRx.slice(index*k,(index+1)*k)}</td></tr>`);
    const pulse=yield* prepararFilas(resultado.pulse,(tap,index)=>`<tr><th scope="row">${index}</th><td>${tap.toPrecision(10)}</td></tr>`);
    const samples=yield* prepararFilas(resultado.waveform.slice(0,128),item=>`<tr><th scope="row">${item.sampleIndex}</th><td>${item.timeSeconds.toPrecision(9)} s</td><td>${item.re.toPrecision(8)}</td><td>${item.im.toPrecision(8)}</td></tr>`);
    const datos=`<p>QAM=${resultado.format}; Rs=${resultado.Rs} símbolos/s; sps=${resultado.sps}; Fs=${resultado.Fs} muestras/s. RRC TX y RRC RX: β=${resultado.beta}, extensión=${resultado.span} símbolos, ${resultado.pulse.length} coeficientes; retardos de grupo TX/RX=${resultado.groupDelayTx_samples}/${resultado.groupDelayRx_samples} muestras.</p>
      <p>Banda estrecha aplicada: fc=${resultado.frequencyHz} Hz, d_ref=${resultado.referenceDistance_m} m, k=${resultado.spreadingExponent}, α=${resultado.absorption_db_km.toPrecision(8)} dB/km. La decisión usa el primer arribo físico; se conservan los ecos relativos.</p>
      <p>Paquete independiente sin memoria entre ejecuciones. Guardas: inicial=${resultado.guards.before}, TX=${resultado.guards.txAfter}, canal=${resultado.guards.channelAfter}, RX=${resultado.guards.rxAfter} muestras. Retardo físico sin redondear e interpolación lineal. Energía del paquete: TX=${resultado.energy.tx.toPrecision(8)}, símbolos RX=${resultado.energy.rxSymbols.toPrecision(8)}.</p>
      ${resultado.branches?`<p>SIMO P5-01: ${resultado.branches.length} recepciones independientes, ρs=${resultado.spatialCorrelation}; presupuesto TX compartido y sin combinación.</p><table><caption>Geometría y energía TX por rama</caption><thead><tr><th>Receptor</th><th>Rutas</th><th>Primer retardo</th><th>Energía TX compartida</th></tr></thead><tbody>${ramas}</tbody></table>`:''}
       ${resumenPerturbaciones(resultado.perturbaciones)}${renderCombinacion(resultado.combinacion)}
       ${resultado.receptor?yield* renderReceptor(resultado.receptor,resultado.guards):''}
      <p>Forma de onda I/Q TX a Fs (hasta 512 puntos en el gráfico y 128 de ${resultado.waveform.length} muestras en la tabla). Tiempo físico por muestra 1/Fs y reloj de símbolos 1/Rs. Retardos efectivos de rutas:</p>
      <table><caption>Rutas acústicas muestreadas</caption><thead><tr><th>Ruta</th><th>Retardo físico</th><th>Retardo en Fs</th><th>Retardo relativo</th></tr></thead><tbody>${routes}</tbody></table>
      <table><caption>Decisiones de QAM recibidas en centros de símbolo</caption><thead><tr><th>Símbolo</th><th>Tiempo de símbolo</th><th>TX</th><th>RX</th><th>Bits TX → RX</th></tr></thead><tbody>${symbols}</tbody></table>
      <details><summary>Coeficientes RRC TX y RX (energía unitaria)</summary><table><caption>Conformación RRC TX y filtro adaptado RX</caption><thead><tr><th>Coeficiente</th><th>Valor</th></tr></thead><tbody>${pulse}</tbody></table></details>
      <details><summary>Primeras muestras físicas TX</summary><table><caption>Forma de onda compleja a Fs</caption><thead><tr><th>n</th><th>t [s]</th><th>I</th><th>Q</th></tr></thead><tbody>${samples}</tbody></table></details>`;
    return {diagrama,datos};
  }
  function* renderReceptor(r,guardas){
    const fmt=v=>v==null?'—':v.toPrecision(6);
    const par=z=>`${fmt(z[0])}, ${fmt(z[1])}`;
    const cuenta=c=>`${c.errores}/${c.N} (${fmt(c.valor)})`;
    const etiquetas={directo:'Directo (antes)',fir:'FIR regularizado',zf:'ZF de bloque',mmse:'MMSE lineal'};
    const tabla=(titulo,cab,filas)=>`<h5>${titulo}</h5>${Grafico.tabla(cab,filas)}`;
    const filas=Object.entries(r.metodos).map(([id,m])=>m.motivo?[etiquetas[id],'—','—','—','—','—','—',m.motivo]
      :[etiquetas[id],cuenta(m.ber),cuenta(m.ser),fmt(m.evm),fmt(m.snr?.snrDb),fmt(m.snr?.sinrDb),fmt(m.snr?.ebN0Db),'Calculado']);
    const {cir,frecuencia,tvir}=r.respuesta,{tasa,referencias:ref}=r;
    const tvirFilas=[];
    for(const item of tvir){
      tvirFilas.push([item.muestra,fmt(item.segundos),par(item.ganancia)]);
      if(tvirFilas.length%LOTE_FILAS_PAQUETE===0)yield;
    }
    return `<section aria-label="Comparación del receptor SISO"><h4>Comparación SISO sobre la misma carga útil</h4>
      <p>Sincronía asistida: primer arribo ${fmt(r.sincronia.primero)} muestras; Doppler compensado ${fmt(r.sincronia.dopplerHz)} Hz antes del RRC RX.
      CSI: ${r.csi?.modo==='perfecta'?'perfecta del modelo estático':r.csi?.modo==='pilotos'?'estimada con pilotos aislados':'no utilizada'}.</p>
      ${Grafico.tabla(['Método','BER','SER','EVM RMS','SNR / Es/N₀ [dB]','SINR [dB]','Eb/N₀ [dB]','Estado'],filas)}
      <p>Un cero observado no demuestra tasa nula; no se aplica un intervalo binomial a este paquete. SNR y SINR son referencias de potencia con AWGN; la SNR excluye ISI y Eb/N₀ no incluye overhead. —: no aplicable o no calculado.</p>
      <p>Es nominal TX=${fmt(ref.esTx)}; Eb nominal TX=${fmt(ref.ebTx)}; varianza compleja de ruido por muestra=${fmt(ref.varianzaMuestra)} y en decisión AWGN=${fmt(ref.varianzaDecision)} (I/Q relativas²).</p>
      <p>${tasa.simbolosUtiles} símbolos útiles, ${tasa.pilotos} pilotos, ${tasa.ceros} ceros explícitos (${fmt(100*tasa.overheadFraccion)} % de overhead por ranuras);
      colas TX/canal/RX ${guardas.txAfter}/${guardas.channelAfter}/${guardas.rxAfter} muestras. Servicio ${fmt(tasa.segundos)} s; tasa útil ${fmt(tasa.bitsPorSegundo)} bit/s.</p>
      ${r.entrenamiento.length?tabla('Pilotos transmitidos y observados',['Ranura','TX (I,Q)','RX central (I,Q)'],r.entrenamiento.map(p=>[p.slot,par(p.tx),par(p.observaciones[(p.observaciones.length-1)/2])])):''}
      <details><summary>CIR, PDP, H(f) y diagnóstico temporal</summary>
      ${tabla('CIR y PDP base (retardos absolutos)',['Muestra','Retardo [s]','h (I,Q)','|h|²'],cir.map(t=>[t.muestra,fmt(t.segundos),par(t.h),fmt(t.pdp)]))}
      ${tabla('H(f) base en la banda ocupada',['f − fc [Hz]','H (I,Q)'],frecuencia.map(t=>[fmt(t.offsetHz),par(t.h)]))}
      ${tvir.length?`<p>TVIR tras compensar Doppler: h[n,d] = g[n]·h[d]; centros útiles antes de RRC RX.</p>${tabla('Ganancia realizada',['Muestra','Tiempo [s]','g (I,Q)'],tvirFilas)}`:'<p>Canal base sin variación de fading.</p>'}
      </details></section>`;
  }
  function renderCombinacion(combinacion){
    if(!combinacion)return '';
    const rows=Object.entries(combinacion.metodos).map(([name,r])=>[name.toUpperCase(),
      r.motivo||`${r.ber.errores}/${r.ber.N}`,r.evm===undefined?'—':r.evm.toPrecision(6)]);
    return `<section aria-label="Combinación tras compensación"><h4>Combinación tras compensación y ecualización conjunta</h4>
      <p>${combinacion.hipotesis}. Comparación limitada a 16 símbolos útiles; un cero se reporta como 0/N, sin piso ni afirmación de ganancia poblacional.</p>
      ${Grafico.tabla(['Método','Errores/N o no aplicabilidad','EVM RMS'],rows)}</section>`;
  }
  function resumenPerturbaciones(p){
    if(!p)return '<p>Modo determinista P3-01, sin perturbaciones aplicadas.</p>';
    const fading={none:'ninguno',rayleigh:`Rayleigh (ρ=${p.rho})`,rician:`Rician (K=${p.k} lineal, ρ=${p.rho})`};
    const ruido={none:'ninguno',awgn:'AWGN',wenz:'tipo Wenz · perfil relativo, no calibrado'};
    const doppler=p.dopplerHz?`${p.dopplerHz.toPrecision(8)} Hz (vr=${p.velocity} m/s, c=${p.soundSpeed.toPrecision(8)} m/s)`:'desactivado';
    const potencia=p.power?`; varianza compleja teórica por muestra antes de RRC RX=${p.power} (I/Q relativas²)`:'';
    const decision=p.varianzaPrimeraDecision===null?'':`; varianza AWGN en primera decisión interpolada=${p.varianzaPrimeraDecision.toPrecision(8)} (I/Q relativas²)`;
    const color=p.bins?`; ${p.bins} bins, tráfico=${p.shipping}, viento=${p.wind} m/s`:'';
    return `<p>P3-02 (${p.version}) · semilla ${p.seed} · desvanecimiento ${fading[p.fading]} · Doppler ${doppler} · ruido ${ruido[p.noise]}${potencia}${decision}${color}.</p>`;
  }
  function rutasVigentes(){
    return snapshotRutas&&iguales(snapshotRutaActual(),snapshotRutas)
      &&iguales(estado.acustico.aplicada.valores,snapshotRutas.p1)
      &&iguales(leerTransferencia(),transferenciaAplicada.controles);
  }
  function paqueteVigente(paquete){
    return rutasVigentes()&&paquete.origen===transferenciaAplicada
      &&paquete.p1===estado.acustico.aplicada&&iguales(paquete.snapshot.p3,leerPaquete());
  }
  function mostrarEstadoPaquete(mensaje){
    const obsoleto=Boolean(paquetePublicado&&!paqueteVigente(paquetePublicado));
    if(aplicacion)aplicacion.enlaceAcustico=paquetePublicado
      ?{snapshot:paquetePublicado.snapshot,resultado:paquetePublicado.resultado,obsoleto}:null;
    $('cancelarCadenaMuestras').disabled=!ejecucionPaquete;
    $('exportarReceptorAcustico').disabled=Boolean(estado.medioActivo!=='acustico'||ejecucionPaquete||obsoleto||!paquetePublicado?.resultado.receptor);
    $('estadoCadenaMuestras').textContent=mensaje+(obsoleto?' · El resultado anterior está obsoleto.':'');
    if(typeof RecorridoAcuatico!=='undefined')RecorridoAcuatico.actualizar();
  }
  function exportarReceptor(){
    if(!paquetePublicado?.resultado.receptor||!paqueteVigente(paquetePublicado)||ejecucionPaquete||estado.medioActivo!=='acustico')
      throw Error('Resultado del receptor ausente, obsoleto o en cálculo.');
    const {snapshot,resultado}=paquetePublicado;
    return JSON.stringify({version:resultado.receptor.version,snapshot,resultado},null,2);
  }
  function descargarReceptor(){
    let datos;
    try{datos=exportarReceptor();}catch(error){mostrarEstadoPaquete(error.message);return;}
    const url=URL.createObjectURL(new Blob([datos],{type:'application/json'}));
    const enlace=document.createElement('a');
    enlace.href=url;enlace.download='receptor-acustico.json';enlace.click();
    setTimeout(()=>URL.revokeObjectURL(url),0);
  }
  function cancelarPaquete(mensaje='Cálculo del paquete cancelado.'){
    if(!ejecucionPaquete)return;
    const trabajo=ejecucionPaquete;ejecucionPaquete=null;
    clearTimeout(trabajo.timer);
    trabajo.tarea.return();
    mostrarEstadoPaquete(mensaje);
    trabajo.resolver(false);
  }
  function actualizarEstadoPaquete(){
    invalidarBarrido();
    if(ejecucionPaquete&&!paqueteVigente(ejecucionPaquete))cancelarPaquete('Paquete cancelado por cambios de configuración.');
    else if(!ejecucionPaquete)mostrarEstadoPaquete(paquetePublicado?'Último paquete independiente calculado.':'Calcule primero rutas válidas P2 y luego ejecute el paquete.');
  }
  function prepararOpcionesPaquete(snapshot){
    const p1=snapshot.p1.valores;
    const count=snapshot.p3.receptores.count;
    if(!Number.isInteger(count)||count<1||count>4)return {error:'Receptores: entero de 1 a 4.'};
    const branches=count>1?[{id:'RX1',routes:snapshot.p2.rutas}]:undefined;
    for(let index=2;index<=count;index++){
      const zRX=snapshot.p3.receptores[`zRX${index}`];
      if(!Number.isFinite(zRX)||zRX<=0||zRX>=p1.H)return {error:`La profundidad de RX${index} debe estar dentro de (0, H).`};
      const geometry={H_m:p1.H,R_m:p1.R,zTX_m:p1.zTX,zRX_m:zRX,c_mps:snapshot.p2.c_mps};
      const rutas=CanalAcustico.calcularRutas(geometry,snapshot.p2.config);
      if(!rutas.ok)return {error:`No se pudo calcular la geometría de RX${index}: ${rutas.errores.join(', ')}.`};
      branches.push({id:`RX${index}`,routes:rutas.rutas});
    }
    return {options:{...snapshot.p3,...snapshot.p2.transferencia,
      routes:snapshot.p2.rutas,branches,spatialCorrelation:snapshot.p3.receptores.spatialCorrelation}};
  }
  function* calcularYPrepararPaquete(snapshot){
    const prepared=prepararOpcionesPaquete(snapshot);
    if(prepared.error)return {resultado:{ok:false,error:prepared.error}};
    const resultado=yield* EnlaceAcusticoMuestras.crearTarea(prepared.options);
    if(!resultado.ok)return {resultado};
    yield 'Preparando la presentación del paquete…';
    const vista=yield* renderCadenaMuestras(resultado);
    return {resultado,vista};
  }
  function capturarPaquete(p1,opciones){
    const p2={config:snapshotRutas.config,rutas:resultadoRutas.rutas,transferencia:opciones,
      convencion:resultadoRutas.convencion,c_mps:resultadoRutas.c_mps};
    return {...JSON.parse(JSON.stringify({p1,p2})),p3:leerPaquete()};
  }
  function calcularCadenaMuestrasDesdeUI(){
    cancelarBarrido();
    cancelarPaquete();
    const rechazar=mensaje=>{mostrarEstadoPaquete(mensaje);return false;};
    if(estado.medioActivo!=='acustico'||!snapshotRutas)return rechazar('Seleccione el medio acústico y calcule rutas válidas P2 antes del paquete P3-01.');
    if(!rutasVigentes())return rechazar('El snapshot P2 está obsoleto: recalcule rutas antes de P3-01.');
    const {opciones,resultado}=transferenciaAplicada;
    if(!resultado.ok)return rechazar('P3-01 requiere una transferencia P2 válida.');
    if(opciones.mode!=='narrowband')return rechazar('P3-01 no ejecuta banda ancha. Seleccione banda estrecha y recalcule P2.');
    const p1=estado.acustico.aplicada;
    const snapshot=capturarPaquete(p1,opciones);
    const trabajo={snapshot,p1,origen:transferenciaAplicada,tarea:calcularYPrepararPaquete(snapshot)};
    return new Promise(resolver=>{
      trabajo.resolver=resolver;ejecucionPaquete=trabajo;
      const avanzar=()=>{
        if(ejecucionPaquete!==trabajo)return;
        if(estado.medioActivo!=='acustico'||!paqueteVigente(trabajo))return cancelarPaquete('Paquete cancelado por cambios de configuración.');
        const paso=trabajo.tarea.next();
        if(!paso.done){
          if(paso.value)mostrarEstadoPaquete(paso.value);
          trabajo.timer=setTimeout(avanzar,0);
          return;
        }
        ejecucionPaquete=null;
        const {resultado,vista}=paso.value;
        if(!resultado.ok){rechazar(resultado.error);resolver(false);return;}
        $('diagramaCadenaMuestras').innerHTML=vista.diagrama;
        $('datosCadenaMuestras').innerHTML=vista.datos;
        paquetePublicado={snapshot,p1,origen:trabajo.origen,resultado};
        mostrarEstadoPaquete(`Paquete independiente calculado · ${resultado.txSymbols.length} símbolos · Fs=${resultado.Fs} muestras/s.`);
        resolver(true);
      };
      mostrarEstadoPaquete('Calculando el paquete por lotes…');
      trabajo.timer=setTimeout(avanzar,0);
    });
  }
  function leerBarrido(){
    return {powers:$('potenciasBarridoAcustico').value.split(',').map(p=>p.trim()===''?NaN:Number(p)),
      replicas:Number($('replicasBarridoAcustico').value)};
  }
  function cancelarBarrido(mensaje='Barrido cancelado; se conserva la última salida completa.'){
    if(!ejecucionBarrido)return;
    const job=ejecucionBarrido;ejecucionBarrido=null;clearTimeout(job.timer);job.tarea.return();
    $('cancelarBarridoAcustico').disabled=true;$('estadoBarridoAcustico').textContent=mensaje;job.resolve(false);
  }
  function invalidarBarrido(){
    cancelarBarrido('Barrido cancelado por cambios de configuración.');
    if(barridoPublicado){barridoPublicado.obsoleto=true;$('estadoBarridoAcustico').textContent='Barrido anterior obsoleto; se conserva como historial, no es exportable como vigente.';}
  }
  function exportarBarrido(){
    if(!barridoPublicado||barridoPublicado.obsoleto||ejecucionBarrido||estado.medioActivo!=='acustico'
      ||!paqueteVigente(barridoPublicado)||!iguales(barridoPublicado.controles,leerBarrido()))return null;
    return JSON.stringify({snapshot:barridoPublicado.snapshot,resultado:barridoPublicado.resultado},null,2);
  }
  function iniciarBarrido(){
    cancelarBarrido();cancelarPaquete();
    const fail=message=>{$('estadoBarridoAcustico').textContent=message;return false;};
    if(estado.medioActivo!=='acustico'||!rutasVigentes()||!transferenciaAplicada?.resultado.ok)return fail('Aplique P1 y recalcule rutas P2 válidas antes del barrido.');
    const p1=estado.acustico.aplicada,snapshot=capturarPaquete(p1,transferenciaAplicada.opciones);
    const prepared=prepararOpcionesPaquete(snapshot);if(prepared.error)return fail(prepared.error);
    const controles=leerBarrido(),options={base:prepared.options,...controles},coste=BarridoAcustico.validar(options);
    if(typeof coste==='string')return fail(coste);
    const job={p1,snapshot,controles,origen:transferenciaAplicada,tarea:BarridoAcustico.crearTarea(options),started:Date.now()};
    $('estadoBarridoAcustico').textContent=`Estimación previa: ${coste.jobs} paquetes; hasta ${coste.maxSamplesEstimate} muestras por rama; ${coste.operaciones} operaciones estimadas, no coste FPGA. Plazo 30 s.`;
    $('cancelarBarridoAcustico').disabled=false;
    return new Promise(resolve=>{
      job.resolve=resolve;ejecucionBarrido=job;
      const avanzar=()=>{
        if(ejecucionBarrido!==job)return;
        if(estado.medioActivo!=='acustico'||!paqueteVigente(job)||!iguales(controles,leerBarrido()))return cancelarBarrido('Barrido cancelado por configuración obsoleta.');
        if(Date.now()-job.started>30000)return cancelarBarrido('Plazo de 30 s agotado; barrido incompleto, sin publicación parcial.');
        let paso;
        for(let i=0;i<8;i++){paso=job.tarea.next();if(paso.done)break;}
        if(!paso.done){job.timer=setTimeout(avanzar,0);return;}
        ejecucionBarrido=null;$('cancelarBarridoAcustico').disabled=true;
        if(!paso.value.ok){fail(paso.value.error);resolve(false);return;}
        barridoPublicado={...job,resultado:paso.value,obsoleto:false};
        $('jsonBarridoAcustico').value=exportarBarrido();
        $('csvBarridoAcustico').value=BarridoAcustico.csv(paso.value);
        $('graficaBarridoAcustico').innerHTML=BarridoAcustico.svg(paso.value);
        $('estadoBarridoAcustico').textContent=`Barrido completo: ${paso.value.registros.length} paquetes apareados. ${paso.value.evidencia}`;
        resolve(true);
      };
      job.timer=setTimeout(avanzar,0);
    });
  }
  function calcularRutasDesdeUI(){
    const aplicada=estado.acustico.aplicada;
    if(!aplicada){$('estadoRutasAcusticas').textContent='No se calcularon rutas: aplique primero una configuración P1 válida.';return false;}
    const candidate=leerConfiguracionRutas();
    const geometric=estadoGeometriaAplicada(aplicada);
    const calculated=CanalAcustico.calcularRutas(geometric,candidate);
    if(!calculated.ok){$('estadoRutasAcusticas').textContent=`No se calcularon rutas; se conserva el resultado previo. Revise: ${calculated.errores.join(', ')}.`;return false;}
    configuracionRutas=candidate;configuracionRutasAplicada=JSON.parse(JSON.stringify(candidate));resultadoRutas=calculated;
    snapshotRutas={p1:JSON.parse(JSON.stringify(aplicada.valores)),config:JSON.parse(JSON.stringify(candidate))};
    const controles=leerTransferencia();
    transferenciaAplicada={controles,...prepararTransferencia(calculated.rutas,snapshotRutas.p1,controles)};
    publicar();renderRutasCalculadas();return true;
  }
  function actualizarDraftDesdeUI(){
    const actual=estado.acustico.borrador.valores,leido=leerAcuatico(),cambios={};
    for(const campo of Object.keys(IDS_ACUSTICOS))if(!Object.is(actual[campo],leido[campo]))cambios[campo]=leido[campo];
    if(Object.keys(cambios).length)estado=MedioAcuatico.editarAcuatico(estado,cambios);
  }
  function cambiarMedio(){
    const elegido=$('medio').value;
    if(elegido===estado.medioActivo)return;
    cancelarBarrido('Barrido cancelado por cambio de medio.');
    cancelarPaquete('Paquete cancelado por cambio de medio.');
    if(estado.medioActivo==='convencional')estado=MedioAcuatico.actualizarConvencional(estado,capturarConvencional());
    else if(estado.medioActivo==='acustico')actualizarDraftDesdeUI();
    estado=MedioAcuatico.cambiarMedio(estado,elegido);publicar();
    if(elegido==='convencional')restaurarConvencional(estado.convencional.borrador);
    const acustico=elegido==='acustico';
    if(elegido!=='optico')renderAcuatico();
    $('medioAviso').textContent=acustico
      ?'Medio acústico seleccionado. Calcule las rutas y ejecute un paquete; las métricas de error requieren activar el receptor SISO.'
      :elegido==='optico'?'Medio óptico seleccionado. Aplique el borrador para calcular el enlace OOK IM/DD.'
      :'Canal convencional seleccionado. La configuración editada se conserva; vuelva a Aplicar para crear una realización nueva.';
    aplicacion?.medioCambiado(elegido);
  }
  function seleccionarPreset(){estado=MedioAcuatico.seleccionarPreset(estado,$('perfilAcustico').value);escalaRPresentacion=GeometriaAcuatica.escalaHorizontal(estado.acustico.borrador.valores.R);publicar();renderAcuatico();
    $('avisoAcustico').textContent='Borrador actualizado. Aplique la configuración para validarla; no se simula un enlace.';}
  function editar(e){
    const campo=Object.keys(IDS_ACUSTICOS).find(k=>IDS_ACUSTICOS[k]===e.target.id);if(!campo)return;
    const value=campo==='fondo'?String(e.target.value):(e.target.value===''?NaN:Number(e.target.value));
    estado=MedioAcuatico.editarAcuatico(estado,{[campo]:value});
    if(GeometriaAcuatica.esValida(estado.acustico.borrador.valores)) {
      const escala=GeometriaAcuatica.escalaHorizontal(estado.acustico.borrador.valores.R);
      if(Number.isFinite(escala)&&GeometriaAcuatica.esRepresentable(estado.acustico.borrador.valores,escala))escalaRPresentacion=escala;
    }
    publicar();
    $('perfilAcustico').value='personalizado';
    const c=estado.acustico.borrador;$('procedenciaAcustica').textContent=`${c.procedencia} · Modificado; el restablecimiento es explícito.`;
    renderEstadoAplicada();renderGeometria();actualizarEstadoGraficas();actualizarEstadoRutas();
    $('avisoAcustico').textContent='Borrador editado; todavía no aplicado.';
  }
  function transformar(sensor,punto) {
    $(sensor==='tx'?'txHandle':'rxHandle').setAttribute('transform',`translate(${punto.x} ${punto.y})`);
  }
  function renderGeometria(){
    const borrador=estado.acustico.borrador.valores;
    const applied=estado.acustico.aplicada;
    const geometriaValida=MedioAcuatico.validarGeometria(borrador).length===0;
    const escalaBorrador=gesto?.escalaR??escalaRPresentacion;
    const borradorRepresentable=geometriaValida&&GeometriaAcuatica.esRepresentable(borrador,escalaBorrador);
    const aplicadaRepresentable=applied&&MedioAcuatico.validarGeometria(applied.valores).length===0
      &&GeometriaAcuatica.esRepresentable(applied.valores);
    const usandoAplicada=!borradorRepresentable&&aplicadaRepresentable;
    const valores=borradorRepresentable?borrador:(usandoAplicada?applied.valores:null);
    const tx=$('txHandle'),rx=$('rxHandle');
    if(!valores){tx.hidden=true;rx.hidden=true;$('lineaSeparacion').hidden=true;
      $('estadoGeometriaAcustica').textContent=geometriaValida
        ?'El borrador geométrico excede la representación numérica del diagrama; no hay geometría aplicada para mostrar.'
        :'Borrador geométrico inválido; no hay una geometría aplicada para mostrar.';
      $('exageracionGeometria').textContent='Escalas no disponibles hasta ingresar geometría válida y representable.';return;}
    tx.hidden=false;rx.hidden=false;$('lineaSeparacion').hidden=false;
    const scale=usandoAplicada?null:(gesto?.escalaR??escalaRPresentacion);
    const puntos=GeometriaAcuatica.proyectar(valores,scale);
    const svgNumber=value=>String(Number(value.toPrecision(15)));
    transformar('tx',{x:Number(svgNumber(puntos.tx.x)),y:Number(svgNumber(puntos.tx.y))});
    transformar('rx',{x:Number(svgNumber(puntos.rx.x)),y:Number(svgNumber(puntos.rx.y))});
    $('lineaSeparacion').setAttribute('x1',String(puntos.tx.x));$('lineaSeparacion').setAttribute('y1',String(puntos.tx.y));
    $('lineaSeparacion').setAttribute('x2',String(puntos.rx.x));$('lineaSeparacion').setAttribute('y2',String(puntos.rx.y));
    tx.setAttribute('aria-valuetext',`profundidad ${valores.zTX} metros`);
    rx.setAttribute('aria-valuetext',`separación ${valores.R} metros, profundidad ${valores.zRX} metros`);
    const invalidReason=geometriaValida?'La geometría del borrador excede la representación numérica del diagrama.':'La geometría del borrador es inválida.';
    if(usandoAplicada){
      tx.setAttribute('aria-label',`TX; vista de geometría aplicada obsoleta; ${invalidReason}`);
      rx.setAttribute('aria-label',`RX; vista de geometría aplicada obsoleta; ${invalidReason}`);
      $('estadoGeometriaAcustica').textContent=`Vista de geometría aplicada obsoleta: ${invalidReason} La última aplicación permanece intacta.`;
    } else {
      tx.setAttribute('aria-label','Transmisor TX; solo se mueve en profundidad; usa flecha arriba o abajo');
      rx.setAttribute('aria-label','Receptor RX; arrastra para editar R y profundidad; flechas para cambios de un metro');
      $('estadoGeometriaAcustica').textContent=applied?'Vista del borrador; los resultados físicos pertenecen a la última configuración aplicada.':'Vista del borrador, todavía no aplicada.';
    }
    const pxH=248/valores.H,pxR=540/puntos.xMax;
    $('exageracionGeometria').textContent=`Escala vertical ${pxH.toFixed(3)} unidades SVG/m; horizontal ${pxR.toFixed(3)} unidades SVG/m; exageración vertical ${puntos.exageracionVertical.toFixed(3)}×.`;
  }
  function aceptarGeometria(candidato){
    if(MedioAcuatico.validarGeometria(candidato).length||!GeometriaAcuatica.esRepresentable(candidato,gesto?.escalaR??escalaRPresentacion)){
      $('avisoGeometriaAcustica').textContent='Movimiento rechazado: conserve una geometría válida y representable dentro del dominio geométrico.';return false;
    }
    estado=MedioAcuatico.editarAcuatico(estado,{H:candidato.H,R:candidato.R,zTX:candidato.zTX,zRX:candidato.zRX});
    publicar();renderAcuatico();$('perfilAcustico').value='personalizado';
    $('avisoGeometriaAcustica').textContent='Borrador geométrico actualizado; todavía no aplicado.';return true;
  }
  function iniciarArrastre(sensor,e){
    const valores={...estado.acustico.borrador.valores};
    if(!GeometriaAcuatica.esValida(valores)){$('avisoGeometriaAcustica').textContent='No se puede arrastrar una geometría inválida.';return;}
    const punto=GeometriaAcuatica.desdeCliente(e.clientX,e.clientY,$('geometriaAcustica').getBoundingClientRect());
    const proyeccion=GeometriaAcuatica.proyectar(valores,escalaRPresentacion);
    escalaRPresentacion=proyeccion.xMax;
    gesto={sensor,pointerId:e.pointerId,valores,punto,escalaR:proyeccion.xMax};
    e.currentTarget.setPointerCapture?.(e.pointerId);e.preventDefault();
  }
  function moverArrastre(e){
    if(!gesto||e.pointerId!==gesto.pointerId)return;
    const punto=GeometriaAcuatica.desdeCliente(e.clientX,e.clientY,$('geometriaAcustica').getBoundingClientRect());
    const candidato=GeometriaAcuatica.desdeArrastre(gesto.valores,gesto.sensor,
      {dx:punto.x-gesto.punto.x,dy:punto.y-gesto.punto.y,escalaR:gesto.escalaR});
    aceptarGeometria(candidato);
  }
  function finalizarArrastre(e){if(gesto&&e.pointerId===gesto.pointerId){$(gesto.sensor==='tx'?'txHandle':'rxHandle').releasePointerCapture?.(e.pointerId);gesto=null;}}
  function teclaGeometria(sensor,e){
    const candidato=GeometriaAcuatica.desdeTecla(estado.acustico.borrador.valores,sensor,e.key);
    if(candidato){e.preventDefault();
      if(GeometriaAcuatica.esValida(candidato)){
        const escala=GeometriaAcuatica.escalaHorizontal(candidato.R);
        if(Number.isFinite(escala)&&GeometriaAcuatica.esRepresentable(candidato,escala))escalaRPresentacion=escala;
      }
      aceptarGeometria(candidato);}
    else if(sensor==='tx'&&['ArrowLeft','ArrowRight'].includes(e.key))
      $('avisoGeometriaAcustica').textContent='TX fija el origen horizontal y no tiene movimiento horizontal.';
  }
  function renderEstadoAplicada(){
    const aplicada=estado.acustico.aplicada;
    $('estadoAplicadaAcustica').textContent=aplicada
      ?`Configuración aplicada: ${aplicada.procedencia}. El borrador puede contener cambios todavía no aplicados.`
      :'No hay configuración acústica aplicada; los valores visibles son solo un borrador.';
  }
  function renderSvgSerie(series, ejeX, seriesNames, unidadX, unidadY, marker) {
    const width=640,height=260,left=54,right=18,top=16,bottom=42;
    const values=series.flatMap(item=>item.points.map(p=>p.y));
    if(marker)values.push(marker.y);
    const low=Math.min(...values),high=Math.max(...values),span=high-low||1;
    const xAt=x=>left+(x-ejeX[0])/(ejeX[1]-ejeX[0])*(width-left-right);
    const yAt=y=>top+(high-y)/span*(height-top-bottom);
    const lines=series.map(item=>`<polyline class="serie-${item.key}" points="${item.points.map(p=>`${xAt(p.x).toFixed(2)},${yAt(p.y).toFixed(2)}`).join(' ')}" fill="none" stroke="${item.color}" stroke-width="2.5"/>`).join('');
    const dot=marker?`<circle cx="${xAt(marker.x).toFixed(2)}" cy="${yAt(marker.y).toFixed(2)}" r="5" fill="#101828" stroke="#fff" stroke-width="2"><title>Configuración aplicada</title></circle>`:'';
    const legend=series.map((item,i)=>`<text x="${left+i*125}" y="${height-8}" fill="${item.color}">${item.label}</text>`).join('');
    return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${seriesNames}"><line x1="${left}" y1="${height-bottom}" x2="${width-right}" y2="${height-bottom}" stroke="#475467"/><line x1="${left}" y1="${top}" x2="${left}" y2="${height-bottom}" stroke="#475467"/>${lines}${dot}<text x="${left}" y="12">${low.toPrecision(4)}–${high.toPrecision(4)}</text><text x="${left}" y="${height-bottom+17}">${ejeX[0]}</text><text x="${width-right}" y="${height-bottom+17}" text-anchor="end">${ejeX[1]}</text><text x="${width/2}" y="${height-23}" text-anchor="middle">${unidadX}</text><text x="12" y="${height/2}" transform="rotate(-90 12 ${height/2})">${unidadY}</text>${legend}</svg>`;
  }
  function renderTablaSerie(series, marker, xLabel, yLabel, fixed, model) {
    const headings=series.map(item=>`<th scope="col">${item.label} [${yLabel}]</th>`).join('');
    const rows=series[0].points.map((point,index)=>`<tr><th scope="row">${point.x}</th>${series.map(item=>`<td>${item.points[index].y.toPrecision(8)}</td>`).join('')}</tr>`).join('');
    const markerValues=marker?(marker.y!==undefined?`y=${marker.y.toPrecision(8)} ${yLabel}.`:`αB=${marker.alphaB.toPrecision(8)}, αMg=${marker.alphaMg.toPrecision(8)}, αW=${marker.alphaW.toPrecision(8)}, αtotal=${marker.total.toPrecision(8)} ${yLabel}.`):'';
    const mark=marker?`Marcador de configuración aplicada: x=${marker.x} ${xLabel}; ${markerValues}`:'Marcador de configuración aplicada fuera del dominio del eje.';
    return `<p>${model}; eje ${xLabel}; ${fixed}; ${mark}</p><table><caption>Datos calculados (${xLabel}, ${yLabel})</caption><thead><tr><th scope="col">${xLabel}</th>${headings}</tr></thead><tbody>${rows}</tbody></table>`;
  }
  function renderGraficas(aplicada) {
    if(!aplicada)return;
    const eje=$('ejeVelocidadAcustica').value;
    const c=GraficasAcusticas.velocidad(aplicada,eje), a=GraficasAcusticas.absorcion(aplicada);
    const serieC=[{key:'c',label:'c',color:'#087e8b',points:c.puntos}];
    $('graficaVelocidadAcustica').innerHTML=renderSvgSerie(serieC,c.dominio,'Velocidad del sonido calculada',c.unidadX,c.unidadY,c.marcador&&{x:c.marcador.x,y:c.marcador.y});
    const ejeLabels={T:'T [°C]',S:'S [ppt]',z:'z representativa [m]'};
    const inputs={T:['T',c.parametrosFijos.T,'°C'],S:['S',c.parametrosFijos.S,'ppt'],z:['z',c.parametrosFijos.z_m,'m']};
    const fixedInputs=Object.entries(inputs).filter(([key])=>key!==eje).map(([, [name,value,unit]])=>`${name}=${value} ${unit}`).join(', ');
    const domainNote=eje==='z'?'; sensibilidad en dominio completo Coppens; no describe columna H':'';
    const fixedC=`Variable ${ejeLabels[eje]}; parámetros fijos: ${fixedInputs}; Coppens${domainNote}`;
    $('datosGraficaVelocidad').innerHTML=renderTablaSerie(serieC,c.marcador,c.unidadX,c.unidadY,fixedC,c.modelo);
    const defs=[['alphaB','αB','#087e8b'],['alphaMg','αMg','#b54708'],['alphaW','αW','#7f56d9'],['total','αtotal','#101828']];
    const absSeries=defs.map(([key,label,color])=>({key,label,color,points:a.puntos.map(p=>({x:p.x,y:p[key]}))}));
    $('graficaAbsorcionAcustica').innerHTML=renderSvgSerie(absSeries,a.dominio,'Absorción calculada: αB, αMg, αW y αtotal',a.unidadX,a.unidadY,{x:a.marcador.x,y:a.marcador.total});
    const branchNote=a.rama==='agua-dulce-aproximacion'?'; αB=0 y αMg=0 por rama dulce; '+a.advertencia:'';
    const fixedA=`${a.modelo}; T=${a.parametrosFijos.T} °C, S=${a.parametrosFijos.S} ppt, pH=${a.parametrosFijos.pH}, z=${a.parametrosFijos.z_m} m; rama ${a.rama||'marina'}${branchNote}`;
    $('datosGraficaAbsorcion').innerHTML=renderTablaSerie(absSeries,a.marcador,a.unidadX,a.unidadY,fixedA,a.modelo);
    $('estadoGraficasAcusticas').textContent='Gráficas calculadas desde la configuración aplicada; los marcadores identifican ese snapshot.';
  }
  function actualizarEstadoGraficas() {
    const aplicada=estado.acustico.aplicada;
    if(!aplicada){$('estadoGraficasAcusticas').textContent='Todavía no hay una configuración aplicada; no se grafican borradores.';return;}
    const stale=JSON.stringify(estado.acustico.borrador.valores)!==JSON.stringify(aplicada.valores);
    $('estadoGraficasAcusticas').textContent=stale
      ?'Gráficas de la última configuración aplicada; el borrador está obsoleto hasta una aplicación válida.'
      :'Gráficas actualizadas para la configuración aplicada.';
  }
  function renderResultadosFisicos(aplicada){
    const v=aplicada.valores;
    const z=(v.zTX+v.zRX)/2;
    const c=FisicaAcustica.velocidadCoppens({T:v.T,S:v.S,z_m:z});
    const a=FisicaAcustica.absorcionAcuatica({T:v.T,S:v.S,pH:v.pH,z_m:z,f_kHz:v.f_kHz});
    $('velocidadSonidoResultado').textContent=`${c.modelo} · T=${v.T} °C, S=${v.S} ppt, z=(zTX+zRX)/2=${z} m → ${c.c_mps.toFixed(5)} m/s. H=${v.H} m es el límite geométrico, no la profundidad del modelo.`;
    $('absorcionResultado').textContent=`${a.modelo} · f=${v.f_kHz} kHz, T=${v.T} °C, S=${v.S} ppt, z=${z} m → αB=${a.alpha_b_db_km.toFixed(5)}, αMg=${a.alpha_mg_db_km.toFixed(5)}, αW=${a.alpha_w_db_km.toFixed(5)}, αtotal=${a.alpha_total_db_km.toFixed(5)} dB/km (${a.unidad}).`;
    $('avisosModeloAcustico').textContent=a.advertencia||'Componentes αB, αMg y αW; modelo marino escalar. Este resultado no calcula transferencia acústica ni un canal de waveform/BER; P2-01 informa geometría/reflexión y retardos por separado.';
    renderGraficas(aplicada);
  }
  function aplicar(){
    actualizarDraftDesdeUI();
    const valores=estado.acustico.borrador.valores;
    if(MedioAcuatico.validarGeometria(valores).length===0&&!GeometriaAcuatica.esRepresentable(valores)){
      renderEstadoAplicada();renderGeometria();actualizarEstadoRutas();$('avisoAcustico').textContent='Configuración no aplicada: la geometría excede la representación numérica del diagrama.';return false;
    }
    const resultado=MedioAcuatico.aplicarAcuatico(estado);
    if(!resultado.ok){estado=resultado.estado;publicar();renderEstadoAplicada();actualizarEstadoRutas();$('avisoAcustico').textContent=`Configuración no aplicada. Revise: ${resultado.errores.join(', ')}.`;return false;}
    estado=resultado.estado;publicar();renderEstadoAplicada();renderGeometria();renderResultadosFisicos(estado.acustico.aplicada);actualizarEstadoRutas();$('avisoAcustico').textContent='Configuración acústica P1 aplicada y modelos escalares calculados. No se ejecutó canal, recepción ni BER.';return true;
  }
  function restablecer(){estado=MedioAcuatico.restablecerPreset(estado);escalaRPresentacion=GeometriaAcuatica.escalaHorizontal(estado.acustico.borrador.valores.R);publicar();renderAcuatico();
    $('avisoAcustico').textContent='Borrador restablecido al perfil base. Aplique para confirmar; no se ejecuta canal.';}
  function registrarConvencionalAplicada(){
    if(!estado)return;
    estado=MedioAcuatico.actualizarConvencional(estado,capturarConvencional());
    estado=MedioAcuatico.registrarConvencionalAplicada(estado,estado.convencional.borrador);publicar();
  }
  function iniciar(app){
    aplicacion=app;estado=MedioAcuatico.crearEstado(capturarConvencional());publicar();$('ejeVelocidadAcustica').value='T';renderConfiguracionRutas();renderAcuatico();
    InterfazOptica.iniciar(()=>estado.optico,optico=>{estado=MedioAcuatico.actualizarOptico(estado,optico);publicar();},
      ()=>estado.medioActivo==='optico');
    $('medio').value='convencional';$('medio').addEventListener('change',cambiarMedio);
    $('perfilAcustico').addEventListener('change',seleccionarPreset);
    for(const id of Object.values(IDS_ACUSTICOS))$(id).addEventListener('input',e=>editar(e));
    $('txHandle').addEventListener('pointerdown',e=>iniciarArrastre('tx',e));$('rxHandle').addEventListener('pointerdown',e=>iniciarArrastre('rx',e));
    $('txHandle').addEventListener('keydown',e=>teclaGeometria('tx',e));$('rxHandle').addEventListener('keydown',e=>teclaGeometria('rx',e));
    $('geometriaAcustica').addEventListener('pointermove',moverArrastre);$('geometriaAcustica').addEventListener('pointerup',finalizarArrastre);$('geometriaAcustica').addEventListener('pointercancel',finalizarArrastre);
    $('ejeVelocidadAcustica').addEventListener('change',()=>{if(estado.acustico.aplicada){renderGraficas(estado.acustico.aplicada);actualizarEstadoGraficas();}});
    $('aplicarAcustico').addEventListener('click',aplicar);
    $('restablecerAcustico').addEventListener('click',restablecer);
    $('calcularRutasAcusticas').addEventListener('click',calcularRutasDesdeUI);
    $('calcularCadenaMuestras').addEventListener('click',calcularCadenaMuestrasDesdeUI);
    $('cancelarCadenaMuestras').addEventListener('click',()=>cancelarPaquete());
    $('iniciarBarridoAcustico').addEventListener('click',iniciarBarrido);
    $('cancelarBarridoAcustico').addEventListener('click',()=>cancelarBarrido());
    for(const id of ['potenciasBarridoAcustico','replicasBarridoAcustico'])$(id).addEventListener('input',invalidarBarrido);
    $('exportarReceptorAcustico').addEventListener('click',descargarReceptor);
    for(const id of [...Object.values(CAMPOS_PAQUETE),...Object.values(CAMPOS_RAMA),...Object.values(CAMPOS_PERTURBACIONES),'receptorCadenaAcustica','combinarCadenaAcustica']){
      $(id).addEventListener('input',actualizarEstadoPaquete);
      $(id).addEventListener('change',actualizarEstadoPaquete);
    }
    for(const id of Object.values(CAMPOS_TRANSFERENCIA))$(id).addEventListener('input',actualizarEstadoRutas);
    $('modoTransferenciaAcustica').addEventListener('change',actualizarEstadoRutas);
    $('exponenteTransferenciaAcustica').addEventListener('change',actualizarEstadoRutas);
    $('fronteraSuperiorAcustica').addEventListener('change',editarConfiguracionRutas);
    $('numeroRebotesAcusticos').addEventListener('input',editarConfiguracionRutas);
    $('rhoAguaAcustica').addEventListener('input',editarConfiguracionRutas);
    $('rhoAireAcustica').addEventListener('input',editarConfiguracionRutas);
    $('cAireAcustica').addEventListener('input',editarConfiguracionRutas);
    $('rhoFondoAcustico').addEventListener('input',editarConfiguracionRutas);
    $('cFondoAcustico').addEventListener('input',editarConfiguracionRutas);
    $('materialFondoRuta').addEventListener('change',seleccionarMaterialRuta);
    $('form').addEventListener('input',()=>{estado=MedioAcuatico.actualizarConvencional(estado,capturarConvencional());publicar();});
    return estado;
  }
  return {iniciar,registrarConvencionalAplicada,get estado(){return estado;},cambiarMedio,aplicar,restablecer,calcularRutasDesdeUI,calcularCadenaMuestrasDesdeUI,exportarReceptor,exportarBarrido};
})();
