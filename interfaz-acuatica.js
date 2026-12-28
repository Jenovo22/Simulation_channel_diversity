// Orquestación del estado/configuración acústica P1; no ejecuta un canal.
const InterfazAcuatica = (() => {
  'use strict';
  const CAMPOS_CONVENCIONALES=['modo','formato','fuente','bits','longitud','semilla','canal','snr','eje','tecnica','ramas','rho','kdb','kzero','coherencia','csi','pilotos','taps','fir','retardo','sps','beta','span'];
  const IDS_ACUSTICOS={T:'acusticaT',S:'acusticaS',pH:'acusticaPH',fondo:'acusticaFondo',H:'acusticaH',R:'acusticaR',zTX:'acusticaZtx',zRX:'acusticaZrx',f_kHz:'acusticaFrecuencia'};
  let gesto=null,escalaRPresentacion=null;
  let estado=null,aplicacion=null;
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
    renderEstadoAplicada();renderGeometria();actualizarEstadoGraficas();
  }
  function publicar(){if(aplicacion)aplicacion.medioAcuatico=estado;}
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
      ?'Medio acústico seleccionado. Solo configuración P1; no se ejecuta canal, recepción, BER ni investigación acústica.'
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
    renderEstadoAplicada();renderGeometria();actualizarEstadoGraficas();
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
    $('avisosModeloAcustico').textContent=a.advertencia||'Componentes αB, αMg y αW; modelo marino escalar. El resultado no implementa trayecto, propagación, canal ni BER.';
    renderGraficas(aplicada);
  }
  function aplicar(){
    actualizarDraftDesdeUI();
    const valores=estado.acustico.borrador.valores;
    if(MedioAcuatico.validarGeometria(valores).length===0&&!GeometriaAcuatica.esRepresentable(valores)){
      renderEstadoAplicada();renderGeometria();$('avisoAcustico').textContent='Configuración no aplicada: la geometría excede la representación numérica del diagrama.';return false;
    }
    const resultado=MedioAcuatico.aplicarAcuatico(estado);
    if(!resultado.ok){estado=resultado.estado;publicar();renderEstadoAplicada();$('avisoAcustico').textContent=`Configuración no aplicada. Revise: ${resultado.errores.join(', ')}.`;return false;}
    estado=resultado.estado;publicar();renderEstadoAplicada();renderGeometria();renderResultadosFisicos(estado.acustico.aplicada);$('avisoAcustico').textContent='Configuración acústica P1 aplicada y modelos escalares calculados. No se ejecutó canal, recepción ni BER.';return true;
  }
  function restablecer(){estado=MedioAcuatico.restablecerPreset(estado);escalaRPresentacion=GeometriaAcuatica.escalaHorizontal(estado.acustico.borrador.valores.R);publicar();renderAcuatico();
    $('avisoAcustico').textContent='Borrador restablecido al perfil base. Aplique para confirmar; no se ejecuta canal.';}
  function registrarConvencionalAplicada(){
    if(!estado)return;
    estado=MedioAcuatico.actualizarConvencional(estado,capturarConvencional());
    estado=MedioAcuatico.registrarConvencionalAplicada(estado,estado.convencional.borrador);publicar();
  }
  function iniciar(app){
    aplicacion=app;estado=MedioAcuatico.crearEstado(capturarConvencional());publicar();$('ejeVelocidadAcustica').value='T';renderAcuatico();
    $('medio').value='convencional';$('medio').addEventListener('change',cambiarMedio);
    $('perfilAcustico').addEventListener('change',seleccionarPreset);
    for(const id of Object.values(IDS_ACUSTICOS))$(id).addEventListener('input',e=>editar(e));
    $('txHandle').addEventListener('pointerdown',e=>iniciarArrastre('tx',e));$('rxHandle').addEventListener('pointerdown',e=>iniciarArrastre('rx',e));
    $('txHandle').addEventListener('keydown',e=>teclaGeometria('tx',e));$('rxHandle').addEventListener('keydown',e=>teclaGeometria('rx',e));
    $('geometriaAcustica').addEventListener('pointermove',moverArrastre);$('geometriaAcustica').addEventListener('pointerup',finalizarArrastre);$('geometriaAcustica').addEventListener('pointercancel',finalizarArrastre);
    $('ejeVelocidadAcustica').addEventListener('change',()=>{if(estado.acustico.aplicada){renderGraficas(estado.acustico.aplicada);actualizarEstadoGraficas();}});
    $('aplicarAcustico').addEventListener('click',aplicar);
    $('restablecerAcustico').addEventListener('click',restablecer);
    $('form').addEventListener('input',()=>{estado=MedioAcuatico.actualizarConvencional(estado,capturarConvencional());publicar();});
    return estado;
  }
  return {iniciar,registrarConvencionalAplicada,get estado(){return estado;},cambiarMedio,aplicar,restablecer};
})();
