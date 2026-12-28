// Contrato v1 offline para rutas acústicas estáticas; no ejecuta física de propagación.
const ImportacionAcuatica = (() => {
  'use strict';
  const SCHEMA = 'acoustic-route-set';
  const VERSION = '1.0.0';
  const PHASE_CONVENTION = 'Re{P exp(+jωt)}; outgoing exp(-jkr)';
  const MAX_BYTES = 2 * 1024 * 1024;
  const MAX_ROUTES = 128;
  const MAX_SAMPLES = 65536;
  const REQUIRED_TEXT = ['source','sourceVersion','license','provenance','amplitudeUnit','delayUnit',
    'phaseConvention','position','condition','measurementTime','calibration','method','responseSemantics'];
  const INCLUDE_KEYS = ['spreading','absorption','reflection','otherGain'];
  const fail = (...errors) => ({ok:false, errors});
  const finite = n => typeof n === 'number' && Number.isFinite(n);

  function validar(value) {
    const errors = [];
    if (!value || typeof value !== 'object' || Array.isArray(value)) return fail('document must be an object');
    if (value.schema !== SCHEMA) errors.push('schema must be acoustic-route-set');
    if (value.version !== VERSION) errors.push('version must be 1.0.0');
    const m = value.metadata;
    if (!m || typeof m !== 'object' || Array.isArray(m)) errors.push('metadata is required');
    else {
      for (const key of REQUIRED_TEXT) if (typeof m[key] !== 'string' || !m[key].trim()) errors.push(`metadata.${key} is required`);
      if (m.phaseConvention !== PHASE_CONVENTION) errors.push('unsupported phaseConvention');
      if (m.responseSemantics !== 'complete-complex-amplitude') errors.push('responseSemantics is unsupported');
      if (m.amplitudeUnit !== 'normalized-pressure') errors.push('amplitudeUnit must be normalized-pressure');
      if (m.delayUnit !== 's') errors.push('delayUnit must be s');
      if (!finite(m.frequencyHz) || m.frequencyHz <= 0) errors.push('frequencyHz must be positive finite Hz');
      if (!Array.isArray(m.bandHz) || m.bandHz.length !== 2 || !m.bandHz.every(finite)
        || m.bandHz[0] <= 0 || m.bandHz[0] > m.frequencyHz || m.frequencyHz > m.bandHz[1])
        errors.push('bandHz must be a positive [low, high] interval containing frequencyHz');
      if (!finite(m.sampleRateHz) || m.sampleRateHz <= 0 || m.sampleRateHz > 1e6) errors.push('sampleRateHz must be in (0, 1000000] Hz');
      if (!m.includes || typeof m.includes !== 'object' || Array.isArray(m.includes)
        || INCLUDE_KEYS.some(key => typeof m.includes[key] !== 'boolean')) errors.push('includes must explicitly declare all four boolean gain flags');
      else if (Object.keys(m.includes).some(key => !INCLUDE_KEYS.includes(key))) errors.push('includes contains unknown flags');
    }
    if (!Array.isArray(value.routes) || !value.routes.length || value.routes.length > MAX_ROUTES) errors.push(`routes must contain 1-${MAX_ROUTES} entries`);
    else {
      const ids = new Set();
      value.routes.forEach((route, index) => {
        if (!route || typeof route !== 'object' || Array.isArray(route)) { errors.push(`routes[${index}] must be an object`); return; }
        if (typeof route.id !== 'string' || !route.id.trim() || route.id.length > 128 || /[\r\n,"]/.test(route.id)) errors.push(`routes[${index}].id is invalid`);
        else if (ids.has(route.id)) errors.push(`duplicate route id: ${route.id}`);
        else ids.add(route.id);
        if (!finite(route.delaySeconds) || route.delaySeconds < 0 || route.delaySeconds > 8) errors.push(`routes[${index}].delaySeconds must be in [0, 8] s`);
        if (!finite(route.re) || !finite(route.im)) errors.push(`routes[${index}] complex amplitude must be finite`);
      });
    }
    if (errors.length) return fail(...errors);
    try { return {ok:true, value:JSON.parse(JSON.stringify(value))}; }
    catch { return fail('document must be JSON-serializable'); }
  }

  function withinTextLimit(text) {
    if (typeof text !== 'string' || text.length > MAX_BYTES) return false;
    let bytes=0;
    for (const character of text) {
      const code=character.codePointAt(0);
      bytes+=code<=0x7f?1:code<=0x7ff?2:code<=0xffff?3:4;
      if (bytes>MAX_BYTES) return false;
    }
    return true;
  }
  function importarJSON(text) {
    if (!withinTextLimit(text)) return fail('JSON input exceeds 2 MiB or is not text');
    let value;
    try { value = JSON.parse(text); } catch { return fail('invalid JSON'); }
    return validar(value);
  }
  function csvCells(line) {
    // v1 intentionally disallows quoted route cells: metadata is JSON in the comment line.
    if (line.includes('"')) return null;
    return line.split(',');
  }
  function importarCSV(text) {
    if (!withinTextLimit(text)) return fail('CSV input exceeds 2 MiB or is not text');
    const lines = text.replace(/\r\n/g, '\n').split('\n');
    if (lines.at(-1) === '') lines.pop();
    if (lines.length < 3 || !lines[0].startsWith('#')) return fail('CSV metadata comment is required');
    let metadata;
    try { metadata = JSON.parse(lines[0].slice(1)); } catch { return fail('invalid CSV metadata JSON'); }
    const header = csvCells(lines[1]);
    if (!header || header.length !== 4 || header.join(',') !== 'id,delaySeconds,re,im') return fail('CSV header must be id,delaySeconds,re,im');
    const routes = [];
    for (let i=2; i<lines.length; i++) {
      const cells = csvCells(lines[i]);
      if (!cells || cells.length !== 4 || cells.some(cell => !cell.trim())) return fail(`CSV row ${i+1} must have exactly four nonempty cells`);
      routes.push({id:cells[0], delaySeconds:Number(cells[1]), re:Number(cells[2]), im:Number(cells[3])});
    }
    return validar({schema:SCHEMA, version:VERSION, metadata, routes});
  }
  function exportarJSON(value) {
    const checked=validar(value); if(!checked.ok)return checked;
    const text=JSON.stringify(checked.value,null,2);
    return withinTextLimit(text)?{ok:true,text}:{ok:false,errors:['JSON output exceeds 2 MiB']};
  }
  function exportarCSV(value) {
    const checked=validar(value); if(!checked.ok)return checked;
    const text=`#${JSON.stringify(checked.value.metadata)}\nid,delaySeconds,re,im\n${checked.value.routes
      .map(route=>`${route.id},${route.delaySeconds},${route.re},${route.im}`).join('\n')}\n`;
    return withinTextLimit(text)?{ok:true,text}:{ok:false,errors:['CSV output exceeds 2 MiB']};
  }
  function aplicar(value, samples, options={}) {
    const checked=validar(value); if(!checked.ok)return checked;
    const {metadata,routes}=checked.value;
    if (!Array.isArray(samples) || !samples.length || !samples.every(sample=>Array.isArray(sample)&&sample.length===2&&sample.every(finite)))
      return fail('samples must be a nonempty array of finite [re, im] pairs');
    if (!finite(options.frequencyHz) || options.frequencyHz !== metadata.frequencyHz) return fail('requested frequency must match static imported frequencyHz exactly');
    if (!finite(options.sampleRateHz) || options.sampleRateHz !== metadata.sampleRateHz) return fail('sampleRateHz must exactly match imported Fs');
    const delays=routes.map(route=>route.delaySeconds*metadata.sampleRateHz);
    if (!delays.every(finite) || Math.ceil(Math.max(...delays)) > MAX_SAMPLES-samples.length) return fail('output exceeds 65536-sample budget');
    const after=Math.ceil(Math.max(...delays));
    const output=Array.from({length:samples.length+after},()=>[0,0]);
    for(let p=0;p<routes.length;p++) {
      const route=routes[p], delay=delays[p], integer=Math.floor(delay), fraction=delay-integer;
      for(let n=0;n<samples.length;n++) {
        const [re,im]=samples[n];
        const valueRe=re*route.re-im*route.im, valueIm=re*route.im+im*route.re;
        output[n+integer][0]+=valueRe*(1-fraction); output[n+integer][1]+=valueIm*(1-fraction);
        if(fraction) { output[n+integer+1][0]+=valueRe*fraction; output[n+integer+1][1]+=valueIm*fraction; }
      }
    }
    if(output.some(sample=>!sample.every(finite)))return fail('derived output is not finite');
    return {ok:true,samples:output,routes:routes.map((route,index)=>({id:route.id,delaySamples:delays[index]})),appliedPhysics:[]};
  }
  return {SCHEMA,VERSION,PHASE_CONVENTION,MAX_BYTES,MAX_ROUTES,MAX_SAMPLES,validar,importarJSON,importarCSV,exportarJSON,exportarCSV,aplicar};
})();
if (typeof module !== 'undefined') module.exports = ImportacionAcuatica;
if (typeof globalThis !== 'undefined') globalThis.ImportacionAcuatica = ImportacionAcuatica;
