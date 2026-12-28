// Controlador del laboratorio: una realización persistente, un único motor compartido.
const Aplicacion = (() => {
  'use strict';
  const $=id=>document.getElementById(id),{esc,tabla}=Grafico;
  const etapas=Docente.etapas;
  const medioActivo=()=>InterfazAcuatica?.estado?.medioActivo||'convencional';
  const estado={resultado:null,estadistica:null,paso:0,simbolo:0,sucio:false,ejecutando:false,
    control:null,generacion:0,reloj:null,zoom:1,seleccionado:false,ejemploActivo:false,modo:'didactico',onda:null};
  const numero=id=>Number($(id).value);
  const mensaje=t=>$('aviso').textContent=t;
  function configuracion() {
    if(medioActivo()!=='convencional')throw Error('La configuración I/Q solo se puede ejecutar en el medio convencional.');
    const tecnica=$('tecnica').value,ramas=numero('ramas');
    if(tecnica==='SISO'&&ramas!==1) throw Error('SISO requiere una RX. Elija SC, EGC o MRC para varias ramas.');
    const c={formato:$('formato').value,canal:$('canal').value,tecnica,ramas,
      semilla:numero('semilla'),snrDb:numero('snr'),eje:$('eje').value,rho:numero('rho'),
      coherencia:numero('coherencia'),csi:$('csi').value,pilotos:numero('pilotos'),fuente:$('fuente').value};
    if($('kzero').checked)c.kLineal=0;else c.kDb=numero('kdb');
    if(c.canal==='multitrayecto') {
      c.taps=$('taps').value.split(';').map(texto=>{
        const v=texto.trim().split(':').map(Number);
        if(v.length!==3||v.some(x=>!Number.isFinite(x)))throw Error('Trayectos: use retardo:I:Q separados por punto y coma.');
        return {retardo:v[0],h:v.slice(1)};
      });
      c.ecualizador={longitud:numero('fir'),retardo:numero('retardo')};
    }
    return Numerico.configurar(c);
  }
  function detener() {clearInterval(estado.reloj);estado.reloj=null;$('pausar').disabled=true;}
  function cancelar() {if(estado.control)estado.control.aborted=true;detener();}
  function invalidar() {
    cancelar();estado.generacion++;estado.sucio=true;estado.estadistica=null;
    $('curvas').innerHTML='';$('resultados').innerHTML='';$('ganancias').innerHTML='';
    $('estadoBarrido').textContent='Resultados invalidados: cambió un parámetro. Vuelva a ejecutar.';
    mensaje('Cambios sin aplicar. La cadena anterior está identificada como obsoleta; aplique para recalcular.');
    $('progreso').value=0;if(estado.resultado)pintar();
    habilitarExportacion();
  }
  function habilitarExportacion() {
    const invalido=estado.ejecutando||(estado.sucio&&!estado.estadistica)||(estado.modo!=='didactico'&&!estado.estadistica)||(!estado.resultado&&!estado.estadistica);
    for(const id of ['exportarJSON','exportarCSV','exportarSVG'])$(id).disabled=invalido;
  }
  function aplicar() {
    if(medioActivo()!=='convencional') {mensaje('P1 acústica solo guarda parámetros; no ejecuta canal ni calcula BER.');return false;}
    detener();cancelar();estado.generacion++;
    try {
      const c=configuracion(),ondaConfig={sps:numero('sps'),beta:numero('beta'),span:numero('span')};
      Numerico.rrc(ondaConfig.sps,ondaConfig.beta,ondaConfig.span);
      if($('fuente').value==='manual') {
        if(!/^[01]{1,240}$/.test($('bits').value))throw Error('Fuente didáctica: ingrese de 1 a 240 bits binarios.');
        c.bits=$('bits').value;
      } else {
        c.cantidadBits=numero('longitud');
        if(!Number.isInteger(c.cantidadBits)||c.cantidadBits<1||c.cantidadBits>240)throw Error('PRBS didáctica: de 1 a 240 bits; use modos estadísticos para presupuestos mayores.');
      }
      const resultado=Numerico.simular({...c,limiteTrazas:240});
      estado.resultado=resultado;estado.ondaConfig=ondaConfig;estado.sucio=false;
      InterfazAcuatica?.registrarConvencionalAplicada();
      estado.estadistica=null;estado.paso=0;estado.simbolo=0;estado.seleccionado=estado.ejemploActivo&&c.semilla===79&&c.bits==='101100011101';
      $('curvas').innerHTML='';$('resultados').innerHTML='';$('ganancias').innerHTML='';
      $('estadoBarrido').textContent='Sin resultados estadísticos actuales.';
      $('simbolo').replaceChildren(...resultado.trazas.map((t,i)=>new Option(`${i+1} · ${t.bits}${t.relleno?' · relleno parcial/completo':''}`,i)));
      $('simbolo').value='0';mensaje('Configuración aplicada. Navegar conserva exactamente canal, ruido y bits.');
      pintar();habilitarExportacion();return true;
    } catch(error) {estado.sucio=true;estado.estadistica=null;if(estado.resultado)pintar();mensaje(`${error.message} No se ejecutó la combinación incompatible.`);habilitarExportacion();return false;}
  }
  function pintar() {
    if(medioActivo()!=='convencional')return;
    const r=estado.resultado;if(!r)return;
    const s=estado.simbolo,t=r.trazas[s],c=r.parametros;
    estado.onda=Numerico.onda(r.trazas.map(v=>v.x),{...estado.ondaConfig,seleccion:s});
    if(c.tecnica==='Alamouti') estado.onda.antenas=[0,1].map(antena=>{
      const slots=r.trazas.filter((_,i)=>i%2===0).flatMap(v=>v.tx.map(fila=>fila[antena]));
      return Numerico.onda(slots,{...estado.ondaConfig,seleccion:Math.floor(s/2)*2});
    });
    const d=Docente.ficha(estado.paso,r,s,estado.onda),conceptual=$('conceptual').value;
    $('identidad').textContent=`Motor ${r.version} · ${c.formato} · ${c.canal} / ${c.tecnica} · semilla ${r.semilla} · ${c.snrDb} dB ${c.eje}${estado.sucio?' · OBSOLETO: cambios sin aplicar':''}${estado.seleccionado?' · CASO DIDÁCTICO SELECCIONADO, no Monte Carlo':''}`;
    $('topologia').innerHTML=Grafico.topologia(c,conceptual);
    $('cadena').innerHTML=etapas.map(([nombre,zona],i)=>`<button type="button" data-etapa="${i}" data-zona="${zona}" aria-current="${i===estado.paso?'step':'false'}" class="${[5,7,11,12,16].includes(i)&&c.tecnica!=='SISO'?'diversidad':''}">${i+1}. ${esc(nombre)}${[5,7,11,12,16].includes(i)&&c.tecnica!=='SISO'?' · diversidad':''}</button>`).join('');
    $('titulo').textContent=`${estado.paso+1}/18 · ${d.nombre} · símbolo ${s+1}: ${t.bits}`;
    const figura=Grafico.etapa(d.visual,r,s,estado.onda,estado.zoom);
    $('ficha').innerHTML=`<h3>Objetivo</h3><p>${esc(d.objetivo)}</p><h3>Entrada</h3><p>${esc(d.entrada)}</p>
      <details><summary>Concepto y cálculo con los valores de esta realización</summary><p>${esc(d.concepto)}</p>
      <math display="block"><mtext>${esc(d.calculo)}</mtext></math>
      <p>${esc(d.calculo)}</p><p>Variables: x es símbolo TX normalizado; y observación; z salida compensada; h ganancia; n ruido complejo; N₀ potencia del ruido; k bits/símbolo.</p></details>
      <h3>Visualización</h3><div class="grafica ${estado.zoom>1?'ampliada':''}">${figura}</div>
      <h3>Salida</h3><p>${esc(d.salida)} → ${esc(etapas[estado.paso+1]?.[0]||'volver a la hipótesis y contrastar con datos')}.</p>
      <details><summary>Diversidad: papel y recursos de este bloque</summary><p>${esc(d.diversidad)}</p><p>${esc(c.tecnica==='SISO'?'Una TX y una RX, sin diversidad numérica.':`${c.tecnica}: canales adicionales no son energía transmitida gratuita; RX agrega hardware. Pilotos y guardas reducen tasa útil.`)}</p></details>
      <details><summary>Ver código de la función utilizada</summary><pre>${esc(d.fn.toString())}</pre></details>
      <details><summary>${esc(d.pregunta)}</summary><p>${esc(d.respuesta)}</p></details>`;
    $('mapa').innerHTML=conceptual?`<h3>Recorrido conceptual · ${Docente.conceptos[conceptual].nombre}</h3><p>${esc(Docente.conceptos[conceptual].texto)}</p><p><b>Costo:</b> ${esc(Docente.conceptos[conceptual].costo)}</p><p>No modifica la realización numérica ${c.tecnica}. No se generan curvas de esta técnica.</p>`:`<p>Simulable: ${c.tecnica}, ${c.canal}; ${c.ramas} RX. En AWGN varias observaciones producen ganancia de combinación, no diversidad frente a fading. Con ρ=1 los coeficientes Rayleigh coinciden; el ruido sigue independiente.</p>`;
    $('anterior').disabled=estado.paso===0;$('siguiente').disabled=estado.paso===17;
  }
  function mover(p) {detener();estado.paso=Math.max(0,Math.min(17,p));pintar();}
  function cambiarModo() {
    if(medioActivo()!=='convencional')return;
    cancelar();estado.generacion++;estado.modo=$('modo').value;estado.estadistica=null;
    $('estadistico').hidden=estado.modo==='didactico';
    $('tituloEstadistico').textContent=estado.modo==='investigacion'?'Investigación: compare recursos bajo condiciones equivalentes':'Simulación: QPSK, 8-QAM y 16-QAM';
    $('curvas').innerHTML='';$('resultados').innerHTML='';$('ganancias').innerHTML='';
    $('estadoBarrido').textContent='Sin resultados del modo actual.';habilitarExportacion();
  }
  function variantes(c) {
    if(estado.modo!=='investigacion')return [{nombre:c.tecnica,config:c}];
    if(c.canal==='multitrayecto'||c.tecnica==='Alamouti')throw Error('La comparación de investigación usa canales planos y diversidad RX. Seleccione SISO/SC/EGC/MRC; Alamouti y FIR siguen disponibles en simulación.');
    if($('comparacion').value==='correlacion') {
      if(c.canal!=='rayleigh')throw Error('Comparación de ρ requiere canal Rayleigh; no se cambia el modelo silenciosamente.');
      return [0,.5,1].map(rho=>({nombre:`MRC ${c.ramas} RX · ρ=${rho}`,config:{...c,tecnica:'MRC',rho}}));
    }
    if($('comparacion').value==='rician') {
      if(c.canal!=='rician')throw Error('Comparación K requiere canal Rician.');
      return [0,1,10].map(kLineal=>{const config={...c,tecnica:'MRC',kLineal};delete config.kDb;return {nombre:`MRC ${c.ramas} RX · K=${kLineal}`,config};});
    }
    const v=[{nombre:'SISO · 1 RX',config:{...c,tecnica:'SISO',ramas:1}}];
    for(let ramas=2;ramas<=c.ramas;ramas++)v.push({nombre:`MRC · ${ramas} RX`,config:{...c,tecnica:'MRC',ramas}});
    if(c.ramas>1)for(const tecnica of ['SC','EGC'])v.push({nombre:`${tecnica} · ${c.ramas} RX`,config:{...c,tecnica}});
    return v;
  }
  function rangoSNR() {
    const a=numero('inicioSNR'),b=numero('finSNR'),paso=numero('pasoSNR');
    if(![a,b,paso].every(Number.isFinite)||a>b||paso<=0||a< -40||b>100||(b-a)/paso>200)throw Error('Rango SNR inválido: inicio ≤ fin, paso positivo, máximo 201 puntos entre −40 y 100 dB.');
    return Array.from({length:Math.floor((b-a)/paso+1e-8)+1},(_,i)=>+(a+i*paso).toFixed(6));
  }
  function mostrarResultados() {
    const e=estado.estadistica;if(!e)return;
    $('curvas').innerHTML=Grafico.curvas(e.filas);
    $('resultados').innerHTML=tabla(['Serie','SNR / eje','Bits erróneos / útiles','BER','SER','EVM','Incertidumbre','Estado'],e.filas.map(v=>[
      v.serie,`${v.snrDb} dB ${v.eje}`,`${v.eb}/${v.bitsEvaluados}`,v.ber===0?`0/${v.bitsEvaluados}, no BER nula probada`:v.ber,
      `${v.es}/${v.simbolosEvaluados} = ${v.ser}`,v.evm,
      v.intervaloBER?.superiorCero?`Límite 95% independiente: ${v.intervaloBER.superiorCero}`:v.incertidumbreReplicas?.errorEstandar!==null&&v.incertidumbreReplicas?`EE réplicas=${v.incertidumbreReplicas.errorEstandar}; n=${v.incertidumbreReplicas.numero}`:'Presupuesto parcial/sin intervalo independiente',
      v.completa?'Completo':'Parcial: cancelado'
    ]));
    if(estado.modo==='investigacion')mostrarGanancias();
  }
  function mostrarGanancias() {
    if(!estado.estadistica)return;
    const objetivo=numero('objetivoBER');
    if(!(objetivo>0&&objetivo<1)){$('ganancias').textContent='BER objetivo debe estar entre 0 y 1.';return;}
    const series=[...new Set(estado.estadistica.filas.map(v=>v.serie))];
    const puntos=series.map(serie=>({serie,snr:Numerico.snrObjetivo(estado.estadistica.filas.filter(v=>v.serie===serie&&v.completa),objetivo)}));
    const base=puntos[0]?.snr;
    $('ganancias').innerHTML='<h3>Ganancia horizontal y costo</h3>'+tabla(['Serie','SNR requerida','Ahorro frente a base','Ahorro frente a MRC L−1'],puntos.map((p,i)=>{
      const actual=estado.estadistica.variantes.find(v=>p.serie.endsWith(v.nombre));
      const anterior=actual&&actual.config.tecnica==='MRC'?estado.estadistica.variantes.find(v=>v.config.ramas===actual.config.ramas-1&&(v.config.tecnica==='MRC'||v.config.tecnica==='SISO')):null;
      const ant=anterior?puntos.find(v=>v.serie.endsWith(anterior.nombre))?.snr:null;
      return [p.serie,p.snr===null?'Objetivo sin resolver':`${Docente.f(p.snr)} dB`,p.snr===null||base===null?'Objetivo sin resolver':`${Docente.f(base-p.snr)} dB`,p.snr===null||ant===null||ant===undefined?'Objetivo sin resolver':`${Docente.f(ant-p.snr)} dB`];
    }))+'<p>Interpolación log BER solo con puntos positivos y ≥20 errores que encierren la meta. Antenas/cadenas RX adicionales y pilotos tienen costo; no se atribuye consumo de FPGA. En comparaciones de ρ/K el cambio es de canal, no ahorro marginal por otra antena.</p>';
  }
  async function ejecutarBarrido() {
    if(medioActivo()!=='convencional') {mensaje('P1 acústica no implementa canal ni BER; no se inició el barrido.');return null;}
    if(estado.ejecutando)return;
    // Validar solo parámetros comunes: los bits/onda didácticos no son entrada PRBS del barrido.
    cancelar();estado.generacion++;estado.estadistica=null;
    $('curvas').innerHTML='';$('resultados').innerHTML='';$('ganancias').innerHTML='';
    habilitarExportacion();
    let lista,snrs,c;
    try {c=configuracion();c.fuente='prbs';lista=variantes(c);snrs=rangoSNR();}
    catch(error){mensaje(error.message);return;}
    const formatos=estado.modo==='simulacion'?['QPSK','8-QAM','16-QAM']:[c.formato];
    const iteraciones=numero('iteraciones'),cantidadBits=numero('presupuesto'),loteBits=numero('lote');
    const total=lista.length*snrs.length*formatos.length*iteraciones*cantidadBits;
    $('pronostico').textContent=`Presupuesto: ${total.toLocaleString('es-CO')} bits útiles, ${lista.length} condición(es), ${snrs.length} punto(s), ${iteraciones} réplica(s). Lotes máximos ${loteBits} bits; no se asignan millones de puntos gráficos. Puede cancelar entre lotes.`;
    estado.control={aborted:false};estado.ejecutando=true;$('cancelar').disabled=false;$('ejecutar').disabled=true;
    const control=estado.control,generacion=estado.generacion;
    const salida={version:Numerico.version,parametros:{...c,snrs,formatos,iteraciones,cantidadBits,loteBits},
      semilla:c.semilla,modo:estado.modo,variantes:lista,filas:[],replicas:[],bitsProcesados:0,total,cancelado:false,
      nota:'Fuente PRBS31 no seleccionada. Igual primera rama, bits y semilla para comparaciones; onda ideal fuera de Monte Carlo.'};
    habilitarExportacion();$('progreso').value=0;
    try {
      for(const v of lista) {
        if(control.aborted){salida.cancelado=true;break;}
        const antes=salida.bitsProcesados;
        const parcial=await Numerico.barrer({...v.config,snrs,formatos,iteraciones,cantidadBits,loteBits,control,
          onProgress:p=>{
            if(generacion!==estado.generacion)return;
            $('progreso').value=(antes+p.bitsProcesados)/total;
            $('estadoBarrido').textContent=`${v.nombre}: ${antes+p.bitsProcesados}/${total} bits procesados. ${p.formato}, ${p.snrDb} dB, réplica ${p.iteracion+1}.`;
          }});
        salida.bitsProcesados+=parcial.bitsProcesados;
        salida.filas.push(...parcial.filas.map(f=>({...f,serie:`${f.formato} · ${v.nombre}`})));
        salida.replicas.push(...parcial.replicas.map(r=>({...r,condicion:v.nombre})));
        salida.cancelado=parcial.cancelado;
        if(parcial.cancelado)break;
      }
      if(generacion===estado.generacion) {
        estado.estadistica=salida;mostrarResultados();
        $('estadoBarrido').textContent=`${salida.cancelado?'Cancelado: resultados parciales':'Finalizado'} · ${salida.bitsProcesados}/${total} bits. Ningún cero se sustituye por BER ficticia.`;
      }
    } catch(error) {
      if(generacion===estado.generacion){mensaje(error.message);$('estadoBarrido').textContent='Barrido no completado; revise presupuesto y combinaciones. No se publican resultados inventados.';}
    } finally {
      estado.ejecutando=false;$('cancelar').disabled=true;$('ejecutar').disabled=false;habilitarExportacion();
    }
    return estado.estadistica;
  }
  function exportacion(tipo) {
    if(medioActivo()!=='convencional')throw Error('P1 acústica todavía no tiene resultados de canal para exportar.');
    if(estado.sucio&&!estado.estadistica)throw Error('Resultados obsoletos: aplique la configuración o ejecute un barrido válido.');
    if(estado.modo!=='didactico'&&!estado.estadistica)throw Error('No hay resultados estadísticos actuales para exportar.');
    const r=estado.resultado,e=estado.estadistica;
    if(tipo==='json')return Numerico.json(e||{...r,modo:'didactico',onda:estado.ondaConfig,simbolo:estado.simbolo,
      casoDidacticoSeleccionado:estado.seleccionado});
    if(tipo==='svg')return e?Grafico.curvas(e.filas):Grafico.constelacion(r.tabla,r.trazas[estado.simbolo],{zoom:estado.zoom});
    const resultado=e||{filas:[{formato:r.parametros.formato,snrDb:r.parametros.snrDb,eje:r.parametros.eje,
      esN0Db:r.parametros.esN0Db,n0:r.parametros.n0,tasaUtil:r.parametros.tasaUtil,...r,completa:true,iteracionesCompletas:1}]};
    const csv=Numerico.csv(resultado).split('\n'),q=v=>'"'+String(v).replaceAll('"','""')+'"';
    const meta=[Numerico.version,e?.semilla??r.semilla,JSON.stringify(e?{base:e.parametros,variantes:e.variantes}:{configuracion:r.parametros,onda:estado.ondaConfig}),e?'estadistico':estado.seleccionado?'didactico seleccionado':'didactico'];
    return 'version,semillaBase,parametrosJSON,origen,serie,'+csv[0]+'\n'+csv.slice(1).map((row,i)=>meta.map(q).join(',')+','+q(resultado.filas[i].serie||r.parametros.tecnica)+','+row).join('\n');
  }
  function descargar(tipo) {
    try {
      const contenido=exportacion(tipo),mime={json:'application/json',csv:'text/csv;charset=utf-8',svg:'image/svg+xml'}[tipo];
      const url=URL.createObjectURL(new Blob([contenido],{type:mime})),a=document.createElement('a');
      a.href=url;a.download=`hermes-${Numerico.version}-semilla-${(estado.estadistica?.semilla??estado.resultado.semilla)}.${tipo}`;a.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
    } catch(error){mensaje(error.message);}
  }
  function medioCambiado(medio) {
    const convencional=medio==='convencional';
    cancelar();estado.generacion++;estado.resultado=null;estado.estadistica=null;estado.sucio=true;
    estado.ejecutando=false;estado.control=null;estado.paso=0;estado.simbolo=0;estado.seleccionado=false;
    $('curvas').innerHTML='';$('resultados').innerHTML='';$('ganancias').innerHTML='';$('topologia').innerHTML='';
    $('cadena').innerHTML='';$('ficha').innerHTML='';$('identidad').textContent='';$('titulo').textContent='';
    $('estadoBarrido').textContent=convencional
      ?'Medio convencional restaurado. Aplique la configuración para crear una realización nueva.'
      :medio==='acustico'?'Resultados convencionales invalidados por cambio de medio; no hay simulación acústica.'
      :'Resultados convencionales invalidados por cambio al medio óptico.';
    $('progreso').value=0;$('cancelar').disabled=true;$('ejecutar').disabled=false;
    $('experimentoConvencional').hidden=!convencional;$('form').hidden=!convencional;
    $('modoConvencional').hidden=!convencional;$('panelAcustico').hidden=medio!=='acustico';
    $('panelOptico').hidden=medio!=='optico';
    habilitarExportacion();
    if(medio==='acustico')mensaje('Configuración acústica P1: sin canal, recepción, BER ni barrido.');
    else mensaje(convencional?'Configuración convencional restaurada; aplique para recalcular.':'');
  }
  function ejemplo() {
    const valores={formato:'QPSK',fuente:'manual',bits:'101100011101',canal:'rayleigh',tecnica:'SISO',ramas:'1',
      semilla:'79',snr:'8',eje:'Es/N0',coherencia:'1',csi:'perfecta',rho:'0',modo:'didactico'};
    for(const [id,v] of Object.entries(valores))$(id).value=v;
    cambiarModo();aplicar();estado.ejemploActivo=true;estado.seleccionado=true;pintar();
    mensaje('CASO DIDÁCTICO SELECCIONADO: semilla 79, primer enlace en desvanecimiento profundo. Observe el error; luego elija MRC y 2 RX, aplique y compare h₁/n₁ conservados. Este caso no entra al Monte Carlo.');
  }
  $('form').addEventListener('submit',e=>{e.preventDefault();aplicar();});
  $('form').addEventListener('input',invalidar);
  $('estadistico').addEventListener('input',e=>{if(e.target?.id==='objetivoBER'){mostrarGanancias();return;}invalidar();});
  $('modo').addEventListener('change',cambiarModo);
  $('simbolo').addEventListener('change',()=>{estado.simbolo=numero('simbolo');mover(estado.paso);});
  for(const id of ['cadena','topologia'])$(id).addEventListener('click',e=>{if(e.target?.dataset?.etapa!==undefined)mover(+e.target.dataset.etapa);});
  $('conceptual').addEventListener('change',()=>mover(estado.paso));
  $('anterior').addEventListener('click',()=>mover(estado.paso-1));$('siguiente').addEventListener('click',()=>mover(estado.paso+1));
  $('reiniciar').addEventListener('click',()=>{estado.simbolo=0;$('simbolo').value='0';mover(0);});
  $('pausar').addEventListener('click',detener);
  $('reproducir').addEventListener('click',()=>{
    detener();if(estado.paso===17)estado.paso=0;
    if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){mover(estado.paso+1);mensaje('Movimiento reducido: avance manual sin temporizador.');return;}
    $('pausar').disabled=false;estado.reloj=setInterval(()=>{estado.paso++;pintar();if(estado.paso===17)detener();},3500);
  });
  $('zoom').addEventListener('click',()=>{estado.zoom=estado.zoom===1?1.25:1;pintar();$('zoom').textContent=estado.zoom===1?'Ampliar gráfico':'Restablecer gráfico';});
  $('realizacion').addEventListener('click',()=>{$('semilla').value=String((numero('semilla')+1)>>>0);aplicar();});
  $('ejemplo').addEventListener('click',ejemplo);
  $('ejecutar').addEventListener('click',ejecutarBarrido);$('cancelar').addEventListener('click',cancelar);
  $('altaPrecision').addEventListener('click',()=>{$('iteraciones').value='100';$('presupuesto').value='100000';invalidar();});
  for(const [id,tipo] of [['exportarJSON','json'],['exportarCSV','csv'],['exportarSVG','svg']])$(id).addEventListener('click',()=>descargar(tipo));
  $('decidirManual').addEventListener('click',()=>{
    const z=[numero('manualI'),numero('manualQ')];if(!z.every(Number.isFinite)){mensaje('Observación manual no finita.');return;}
    const r=estado.resultado,d=Motor.decidir(z,r.tabla);
    $('decisionManual').innerHTML=Grafico.constelacion(r.tabla,{x:r.trazas[estado.simbolo].x,z,bits:''})+`<p>Muestra ${esc(Docente.par(z))}: ${r.tabla[d.indice].bits}; d²=${Docente.f(d.d2[d.indice])}. BER del experimento sin modificar.</p>`;
  });
  aplicar();cambiarModo();detener();
  return {estado,etapas,configuracion,aplicar,pintar,mover,invalidar,cambiarModo,ejecutarBarrido,cancelar,exportacion,ejemplo,medioCambiado};
})();
InterfazAcuatica.iniciar(Aplicacion);

if(typeof RecorridoAcuatico!=='undefined')RecorridoAcuatico.iniciar();
