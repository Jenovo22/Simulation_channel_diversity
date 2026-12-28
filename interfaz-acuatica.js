// Orquestación de configuración acústica P1 y geometría/reflexión P2-01.
const InterfazAcuatica = (() => {
  'use strict';
  const CAMPOS_CONVENCIONALES=['modo','formato','fuente','bits','longitud','semilla','canal','snr','eje','tecnica','ramas','rho','kdb','kzero','coherencia','csi','pilotos','taps','fir','retardo','sps','beta','span'];
  const IDS_ACUSTICOS={T:'acusticaT',S:'acusticaS',pH:'acusticaPH',fondo:'acusticaFondo',H:'acusticaH',R:'acusticaR',zTX:'acusticaZtx',zRX:'acusticaZrx',f_kHz:'acusticaFrecuencia'};
  let gesto=null,escalaRPresentacion=null;
  let estado=null,aplicacion=null;
  let configuracionRutas=CanalAcustico.configuracionInicial(),configuracionRutasAplicada=null,resultadoRutas=null,snapshotRutas=null;
  const $=id=>document.getElementById(id);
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
  function publicar(){if(aplicacion){aplicacion.medioAcuatico=estado;aplicacion.canalAcustico={borrador:configuracionRutas,aplicada:configuracionRutasAplicada,resultado:resultadoRutas};}}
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
    if(!resultadoRutas||!snapshotRutas){$('estadoRutasAcusticas').textContent=estado.acustico.aplicada
      ?'Rutas P2-01 aún no calculadas; use la configuración P1 aplicada.':'Aplique una configuración P1 válida antes de calcular rutas.';return;}
    const actual=snapshotRutaActual();
    const stale=!actual||JSON.stringify(actual)!==JSON.stringify(snapshotRutas);
    $('estadoRutasAcusticas').textContent=stale
      ?'Rutas de la última configuración aplicada; el borrador P1/P2 está obsoleto hasta un cálculo válido. Se conserva el último resultado.'
      :'Rutas calculadas desde la configuración aplicada P1+P2; transferencia P2-02 sin ruido, fading ni BER.';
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
    const mode=$('modoTransferenciaAcustica').value,frequencyHz=Number($('frecuenciaTransferenciaAcustica').value);
    const referenceDistance_m=Number($('referenciaTransferenciaAcustica').value),spreadingExponent=Number($('exponenteTransferenciaAcustica').value);
    const transferP1=snapshotRutas.p1,absorptionAt=f=>FisicaAcustica.absorcionAcuatica({T:transferP1.T,S:transferP1.S,pH:transferP1.pH,z_m:(transferP1.zTX+transferP1.zRX)/2,f_kHz:f/1000}).alpha_total_db_km;
    let transfer;
    try {transfer=mode==='narrowband'
      ?CanalAcustico.calcularTransferencia(resultadoRutas.rutas,{mode,frequencyHz,absorption_db_km:absorptionAt(frequencyHz),referenceDistance_m,spreadingExponent})
      :CanalAcustico.calcularTransferencia(resultadoRutas.rutas,{mode,frequenciesHz:[frequencyHz/2,frequencyHz,frequencyHz*2],absorptionByFrequency_db_km:[frequencyHz/2,frequencyHz,frequencyHz*2].map(absorptionAt),referenceDistance_m,spreadingExponent});
    } catch {transfer={ok:false};}
    const transferRows=transfer.ok?transfer.routes.map(route=>mode==='narrowband'
      ?`${route.id}: absorción ${route.absorptionLoss_db.toFixed(6)} dB; spreading ${route.spreadingLoss_db.toFixed(6)} dB; reflexión ${route.reflectionLoss_db===null?'cero':route.reflectionLoss_db.toFixed(6)+' dB'}; total ${route.totalLoss_db===null?'cero':route.totalLoss_db.toFixed(6)+' dB'}; |H|=${route.pressureAmplitude.toExponential(6)}`
      :`${route.id}: `+route.frequencyResponse.map(bin=>`${bin.frequencyHz} Hz |H|=${bin.pressureAmplitude.toExponential(6)}; absorción=${bin.absorptionLoss_db.toFixed(4)} dB; spreading=${bin.spreadingLoss_db.toFixed(4)} dB`).join(' · ')).join('<br>'):'Transferencia no calculable: revise modo, frecuencia, d_ref, k y configuración P1 aplicada.';
    $('datosRutasAcusticas').innerHTML=`<p>Convención: ${resultadoRutas.convencion}. c=${c.toPrecision(8)} m/s; τ=d/c; Γ conserva solo fase de reflexión; exp(−j2πfτ) se aplica una sola vez. Modo ${mode}; frecuencia ${frequencyHz} Hz; d_ref=${referenceDistance_m} m; k=${spreadingExponent}. Absorción [dB/km] usa ${transferP1.T} °C, ${transferP1.S} ppt, pH ${transferP1.pH}, z representativa ${(transferP1.zTX+transferP1.zRX)/2} m. Broadband muestra H_i(f) por ruta y no realiza convolución circular ni waveform. Sin ruido/fading/BER.</p><p>${transferRows}</p><table><caption>Rutas de imagen acústicas calculadas</caption><thead><tr><th scope="col">Camino y fronteras</th><th scope="col">Longitud</th><th scope="col">Ángulo desde normal</th><th scope="col">Retardo absoluto</th><th scope="col">Retardo relativo a primera llegada</th><th scope="col">Γ total</th><th scope="col">|Γ total|² y fase</th><th scope="col">Puntos y Γ por interfaz</th></tr></thead><tbody>${rows}</tbody></table>`;
    actualizarEstadoRutas();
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
    publicar();renderRutasCalculadas();return true;
  }
  function actualizarDraftDesdeUI(){
    const actual=estado.acustico.borrador.valores,leido=leerAcuatico(),cambios={};
    for(const campo of Object.keys(IDS_ACUSTICOS))if(!Object.is(actual[campo],leido[campo]))cambios[campo]=leido[campo];
    if(Object.keys(cambios).length)estado=MedioAcuatico.editarAcuatico(estado,cambios);
  }
  function cambiarMedio(){
    const elegido=$('medio').value;
    if(elegido==='optico'){
      $('medio').value=estado.medioActivo;
      $('medioAviso').textContent='El medio óptico no está disponible: corresponde a una etapa futura (P4).';return;
    }
    if(elegido===estado.medioActivo)return;
    if(estado.medioActivo==='convencional')estado=MedioAcuatico.actualizarConvencional(estado,capturarConvencional());
    else actualizarDraftDesdeUI();
    estado=MedioAcuatico.cambiarMedio(estado,elegido);publicar();
    if(elegido==='convencional')restaurarConvencional(estado.convencional.borrador);
    const acustico=elegido==='acustico';
    $('form').hidden=acustico;$('modoConvencional').hidden=acustico;
    $('panelAcustico').hidden=!acustico;
    renderAcuatico();
    $('medioAviso').textContent=acustico
      ?'Medio acústico seleccionado. Se conserva P1 y se habilitan rutas geométricas/reflexión deterministas P2-01; no se ejecuta waveform, recepción ni BER.'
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
  return {iniciar,registrarConvencionalAplicada,get estado(){return estado;},cambiarMedio,aplicar,restablecer,calcularRutasDesdeUI};
})();
