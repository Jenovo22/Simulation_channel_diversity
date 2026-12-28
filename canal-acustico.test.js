const test = require('node:test');
const assert = require('node:assert/strict');
const CanalAcustico = require('./canal-acustico.js');
const tol = value => 16 * Number.EPSILON * Math.max(1, Math.abs(value));
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) <= tol(expected), `${actual} ≠ ${expected}`);
const geometry = {H_m:20,R_m:40,zTX_m:4,zRX_m:8,c_mps:1500};
const config = CanalAcustico.configuracionInicial();

test('image geometry yields direct, surface and bottom distances and absolute/relative delay', () => {
  const result = CanalAcustico.calcularRutas(geometry, config);
  assert.equal(result.ok, true);
  const [direct, surface, bottom] = result.rutas;
  assert.deepEqual([direct.secuencia, surface.secuencia, bottom.secuencia], [[], ['superficie'], ['fondo']]);
  close(direct.distancia_m, Math.sqrt(1616));
  close(surface.distancia_m, Math.sqrt(1744));
  close(bottom.distancia_m, Math.sqrt(2384));
  close(direct.retrasoAbsoluto_s, Math.sqrt(1616) / 1500);
  close(direct.retrasoRelativo_s, 0);
  assert.ok(direct.retrasoAbsoluto_s < surface.retrasoAbsoluto_s);
  assert.ok(direct.retrasoAbsoluto_s < bottom.retrasoAbsoluto_s);
  close(surface.puntosRebote[0].x_m, 40 / 3);
  close(surface.puntosRebote[0].z_m, 0);
  close(bottom.puntosRebote[0].x_m, 40 * 4 / 7);
  close(bottom.puntosRebote[0].z_m, 20);
});

test('fluid pressure reflection handles identity, normal incidence and pressure-release surface', () => {
  const same = CanalAcustico.reflexionPresion({rho1_kg_m3:1000,c1_mps:1500,rho2_kg_m3:1000,c2_mps:1500,theta_rad:0});
  assert.equal(same.ok, true); close(same.gamma.re, 0); close(same.gamma.im, 0);
  const normal = CanalAcustico.reflexionPresion({rho1_kg_m3:1000,c1_mps:1500,rho2_kg_m3:2000,c2_mps:1800,theta_rad:0});
  assert.equal(normal.ok, true); close(normal.gamma.re, (2000*1800-1000*1500)/(2000*1800+1000*1500)); close(normal.gamma.im, 0);
  const routes = CanalAcustico.calcularRutas(geometry, config);
  const top = routes.rutas.find(route => route.secuencia[0] === 'superficie');
  close(top.gamma.re, -1); close(top.gamma.im, 0);
});

test('identical fluid media remain reflectionless near grazing in direct and route calculations', () => {
  const theta=Math.PI/2-1e-8;
  const result=CanalAcustico.reflexionPresion({rho1_kg_m3:1000,c1_mps:1500,rho2_kg_m3:1000,c2_mps:1500,theta_rad:theta});
  assert.equal(result.ok,true);close(result.gamma.re,0);close(result.gamma.im,0);
  const route=CanalAcustico.calcularRutas({H_m:20,R_m:1e10,zTX_m:4,zRX_m:8,c_mps:1500},{...config,fronteraSuperior:'agua-aire',rhoAire_kg_m3:1000,cAire_mps:1500,rhoFondo_kg_m3:1000,cFondo_mps:1500});
  assert.equal(route.ok,true);
  const bottom=route.rutas.find(path=>path.secuencia[0]==='fondo');
  close(bottom.reflexiones[0].gamma.re,0);close(bottom.reflexiones[0].gamma.im,0);
});

test('evanescent physical root follows the declared exp(+jwt), exp(-jkr) convention and remains finite at critical angle', () => {
  const args = {rho1_kg_m3:1000,c1_mps:1500,rho2_kg_m3:2000,c2_mps:3000,theta_rad:Math.PI/3};
  const total = CanalAcustico.reflexionPresion(args);
  assert.equal(total.ok, true);
  close(Math.hypot(total.gamma.re,total.gamma.im), 1);
  assert.ok(Number.isFinite(total.fase_rad));
  assert.ok(total.gamma.im > 0, 'the exp(-jkr) convention should conjugate the paper phase for evanescence');
  const critical = CanalAcustico.reflexionPresion({...args,theta_rad:Math.asin(0.5)});
  assert.equal(critical.ok, true);
  assert.ok(Number.isFinite(critical.gamma.re) && Number.isFinite(critical.gamma.im));
  close(critical.gamma.re,1);close(critical.gamma.im,0);
  const sameOblique=CanalAcustico.reflexionPresion({rho1_kg_m3:1000,c1_mps:1500,rho2_kg_m3:1000,c2_mps:1500,theta_rad:0.7});
  close(sameOblique.gamma.re,0);close(sameOblique.gamma.im,0);
});

test('bounded additional bounces are ordered, finite and capped at four', () => {
  const result = CanalAcustico.calcularRutas(geometry, {...config,maxRebotes:4});
  assert.equal(result.ok, true);
  assert.ok(result.rutas.length <= 9);
  assert.ok(result.rutas.some(route => route.secuencia.length === 4));
  const topBottom=result.rutas.find(route=>route.secuencia.join('-')==='superficie-fondo');
  close(topBottom.distancia_m,Math.hypot(40,36));
  close(topBottom.puntosRebote[0].x_m,40*4/36);
  close(topBottom.puntosRebote[1].x_m,40*24/36);
  assert.ok(result.rutas.every(route => route.secuencia.every((boundary,i,list) => i===0 || boundary!==list[i-1])));
  assert.equal(CanalAcustico.calcularRutas(geometry, {...config,maxRebotes:5}).ok, false);
});

test('invalid geometry, critical grazing incidence and invalid material settings are rejected without non-finite paths', () => {
  assert.equal(CanalAcustico.calcularRutas({...geometry,R_m:0},config).ok,false);
  assert.equal(CanalAcustico.calcularRutas({...geometry,c_mps:Infinity},config).ok,false);
  assert.equal(CanalAcustico.reflexionPresion({rho1_kg_m3:1,c1_mps:1,rho2_kg_m3:1,c2_mps:1,theta_rad:Math.PI/2}).ok,false);
  assert.equal(CanalAcustico.reflexionPresion({rho1_kg_m3:0,c1_mps:1500,rho2_kg_m3:2000,c2_mps:1800,theta_rad:0}).ok,false);
});

test('finite input whose reflected image geometry overflows is rejected rather than silently dropping routes', () => {
  const huge = {H_m:1.6e308,R_m:1.6e308,zTX_m:1.0e308,zRX_m:1.2e308,c_mps:1500};
  assert.equal(CanalAcustico.calcularRutas(huge,config).ok,false);
});

test('finite positive speed is rejected when calculated delays are not representable', () => {
  const result=CanalAcustico.calcularRutas({...geometry,c_mps:Number.MIN_VALUE},config);
  assert.equal(result.ok,false);
  assert.match(result.errores.join(' '),/retardo|delay|representaci[oó]n/i);
  assert.equal('rutas' in result,false);
});

test('P2-02 preregistered loss terms expose spreading, absorption, reflection and total pressure gain', () => {
  const routes = CanalAcustico.calcularRutas(geometry, config).rutas.slice(0, 1);
  const result = CanalAcustico.calcularTransferencia(routes, {
    mode: 'narrowband', frequencyHz: 20000, absorption_db_km: 0,
    referenceDistance_m: 1, spreadingExponent: 2
  });
  assert.equal(result.ok, true);
  const route = result.routes[0];
  const expectedSpreading = 10 * 2 * Math.log10(routes[0].distancia_m);
  close(route.spreadingLoss_db, expectedSpreading);
  close(route.absorptionLoss_db, 0);
  close(route.totalLoss_db, expectedSpreading);
  close(route.pressureAmplitude, 1 / routes[0].distancia_m);
  assert.equal(result.mode, 'narrowband');
  assert.equal(result.referenceDistance_m, 1);
  assert.equal(result.spreadingExponent, 2);
});

test('P2-02 pressure gain and absorption convert dB using declared route distance', () => {
  const route = {id:'fixture',distancia_m:10,retrasoAbsoluto_s:0,gamma:{re:1,im:0}};
  const result = CanalAcustico.calcularTransferencia([route], {
    mode:'narrowband',frequencyHz:20000,absorption_db_km:2,
    referenceDistance_m:10,spreadingExponent:2
  });
  assert.equal(result.ok,true);
  const item=result.routes[0];
  close(item.absorptionLoss_db,0.02);
  close(item.spreadingLoss_db,0);
  close(item.totalLoss_db,0.02);
  close(item.pressureAmplitude,10 ** (-0.02/20));
  close(item.pressureAmplitude ** 2,10 ** (-0.02/10));
  const absorptionOnly=CanalAcustico.calcularTransferencia([{...route,distancia_m:1500}],{mode:'narrowband',frequencyHz:20000,absorption_db_km:2,referenceDistance_m:1500,spreadingExponent:2});
  close(absorptionOnly.routes[0].absorptionLoss_db,3);
  const twentyDb=CanalAcustico.calcularTransferencia([{...route,distancia_m:10}],{mode:'narrowband',frequencyHz:20000,absorption_db_km:0,referenceDistance_m:1,spreadingExponent:2});
  close(twentyDb.routes[0].pressureAmplitude,0.1);close(twentyDb.routes[0].pressureAmplitude**2,0.01);
});

test('P2-02 complex arrivals sum pressure with one propagation phase per path', () => {
  const routes = [
    {id:'a',distancia_m:1,retrasoAbsoluto_s:0,gamma:{re:1,im:0}},
    {id:'b',distancia_m:1,retrasoAbsoluto_s:0.000025,gamma:{re:1,im:0}}
  ];
  const result=CanalAcustico.calcularTransferencia(routes,{mode:'narrowband',frequencyHz:10000,
    absorption_db_km:0,referenceDistance_m:1,spreadingExponent:1});
  assert.equal(result.ok,true);
  close(result.routes[0].response.re,1);close(result.routes[0].response.im,0);
  close(result.routes[1].response.re,0);close(result.routes[1].response.im,-1);
  close(result.sum.re,1);close(result.sum.im,-1);
  close(result.sumPower,2);
  assert.notEqual(result.sumPower,result.routes.reduce((sum,path)=>sum+path.pressureAmplitude**2,0));
});

test('P2-02 broadband bins are frequency-dependent per route and match individual narrowband calls', () => {
  const routes=[{id:'direct',distancia_m:1,retrasoAbsoluto_s:0,gamma:{re:1,im:0}}];
  const broad=CanalAcustico.calcularTransferencia(routes,{mode:'broadband',frequenciesHz:[1000,20000],
    absorptionByFrequency_db_km:[0.1,2],referenceDistance_m:1,spreadingExponent:2});
  assert.equal(broad.ok,true);assert.equal(broad.routes[0].frequencyResponse.length,2);
  assert.notDeepEqual(broad.routes[0].frequencyResponse[0].response,broad.routes[0].frequencyResponse[1].response);
  for(let i=0;i<2;i++){
    const narrow=CanalAcustico.calcularTransferencia(routes,{mode:'narrowband',frequencyHz:[1000,20000][i],
      absorption_db_km:[0.1,2][i],referenceDistance_m:1,spreadingExponent:2});
    close(broad.routes[0].frequencyResponse[i].response.re,narrow.routes[0].response.re);
    close(broad.routes[0].frequencyResponse[i].response.im,narrow.routes[0].response.im);
  }
});

test('P2-02 explicit fractional-delay sampling preserves physical delay and zero-padded tail', () => {
  const routes=[{id:'direct',distancia_m:1,retrasoAbsoluto_s:0,gamma:{re:1,im:0}},
    {id:'echo',distancia_m:1,retrasoAbsoluto_s:0.00015,gamma:{re:1,im:0}}];
  const output=CanalAcustico.aplicarBandaEstrecha([[1,0],[0,0],[0,0]],routes,{sampleRate_Hz:10000,
    frequencyHz:1e-9,referenceDistance_m:1,spreadingExponent:1,absorption_db_km:0});
  assert.equal(output.ok,true);
  assert.equal(output.samples.length,5);
  const expected=[1,0.5,0.5,0,0];
  output.samples.forEach((sample,index)=>close(sample[0],expected[index]));
  close(output.routes[1].delaySamples,1.5);
  assert.equal(output.interpolation,'linear two-point fractional delay');
  assert.equal(output.guards.after,2);
});

test('P2-02 rejects implicit or invalid physical transfer settings', () => {
  const routes=[{id:'d',distancia_m:1,retrasoAbsoluto_s:0,gamma:{re:1,im:0}}];
  assert.equal(CanalAcustico.calcularTransferencia(routes,{frequencyHz:1000}).ok,false);
  for(const opts of [
    {mode:'narrowband',frequencyHz:0,absorption_db_km:0,referenceDistance_m:1,spreadingExponent:2},
    {mode:'narrowband',frequencyHz:1000,absorption_db_km:-1,referenceDistance_m:1,spreadingExponent:2},
    {mode:'narrowband',frequencyHz:1000,absorption_db_km:0,referenceDistance_m:1,spreadingExponent:1.2},
    {mode:'broadband',frequenciesHz:[1000],absorptionByFrequency_db_km:[],referenceDistance_m:1,spreadingExponent:2}
  ]) assert.equal(CanalAcustico.calcularTransferencia(routes,opts).ok,false);
});

test('P2-02 rejects finite inputs whose derived loss or carrier phase is not representable', () => {
  const spreadingOverflow = CanalAcustico.calcularTransferencia([
    {id:'extreme-distance',distancia_m:1e308,retrasoAbsoluto_s:0,gamma:{re:1,im:0}}
  ], {mode:'narrowband',frequencyHz:1,absorption_db_km:0,referenceDistance_m:0.1,spreadingExponent:2});
  assert.equal(spreadingOverflow.ok,true);
  assert.ok(Number.isFinite(spreadingOverflow.routes[0].spreadingLoss_db));
  assert.ok(Number.isFinite(spreadingOverflow.routes[0].pressureAmplitude));
  const phaseOverflow = CanalAcustico.calcularTransferencia([
    {id:'extreme-phase',distancia_m:1,retrasoAbsoluto_s:1,gamma:{re:1,im:0}}
  ], {mode:'narrowband',frequencyHz:Number.MAX_VALUE,absorption_db_km:0,referenceDistance_m:1,spreadingExponent:2});
  assert.equal(phaseOverflow.ok,false);
});
