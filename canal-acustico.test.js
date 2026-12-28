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
