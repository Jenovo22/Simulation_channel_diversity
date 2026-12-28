const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync('index.html','utf8');
const css=fs.readFileSync('estilo.css','utf8');

// Structural proof only: this does not certify browser layout or accessibility.
function locations(source){
  const stack=[],ids=new Map();
  for(const token of source.matchAll(/<\/?([a-z][\w-]*)\b[^>]*>/gi)){
    const tag=token[1].toLowerCase(),text=token[0];
    if(text.startsWith('</')){const i=stack.map(x=>x.tag).lastIndexOf(tag);if(i>=0)stack.splice(i);continue;}
    const id=text.match(/\bid="([^"]+)"/)?.[1];
    if(id){assert.ok(!ids.has(id),`Duplicate ID: ${id}`);ids.set(id,stack.map(x=>x.id||x.tag));}
    if(!/^(input|meta|link|br|hr|img)$/.test(tag)&&!text.endsWith('/>'))stack.push({tag,id});
  }
  return ids;
}

test('result surfaces live in the central article and controls stay in the sidebar, IDs remain unique',()=>{
  const ids=locations(html);
  for(const id of ['resultadosFisicosAcusticos','geometriaAcustica','datosRutasAcusticas','datosCadenaMuestras','graficaBarridoAcustico','resumenOptico','histogramaOptico']){
    assert.ok(ids.get(id).includes('experimentoAcuatico'),id);
    assert.ok(!ids.get(id).includes('aside'),id);
  }
  for(const id of ['acusticaT','aplicarAcustico','aplicarOptico','bitsOpticos'])assert.ok(ids.get(id).includes('aside'),id);
  assert.ok(ids.get('cadena').includes('experimentoConvencional'));
  assert.ok(ids.get('cadenaAcuatica').includes('experimentoAcuatico'));
  assert.ok(html.indexOf('src="recorrido-acuatico.js"')<html.indexOf('src="interfaz-acuatica.js"'));
});

test('sidebar permits full labels and complete selected-option text without ellipsis, mobile remains stacked',()=>{
  assert.match(css,/grid-template-columns: minmax\(20rem, 27rem\) minmax\(0, 1fr\)/);
  assert.match(css,/\.seleccion-completa[^}]*white-space: normal/s);
  assert.match(css,/fieldset\s*\{[^}]*min-width:\s*0/);
  assert.match(css,/@media\s*\(max-width:\s*850px\)[\s\S]*grid-template-columns:\s*minmax\(0, 1fr\)/);
  assert.doesNotMatch(css,/text-overflow:\s*ellipsis/);
});

test('complete selected-option label stays linked and updates after programmatic selection',()=>{
  const vm=require('node:vm');
  const element=()=>({listeners:{},hidden:false,addEventListener(t,fn){this.listeners[t]=fn;}});
  const ids=Object.fromEntries(['experimentoAcuatico','anteriorAcuatico','siguienteAcuatico','reiniciarAcuatico','cadenaAcuatica','simboloAcuatico'].map(id=>[id,element()]));
  const attrs={'aria-describedby':'existing-help'};
  const select={...element(),id:'example',selectedOptions:[{textContent:'Una descripción completa de una opción muy extensa que no debe cortarse'}],getAttribute:k=>attrs[k],setAttribute:(k,v)=>attrs[k]=v,insertAdjacentElement:(_,e)=>{ids.preview=e;}};
  const listeners={};
  const document={getElementById:id=>ids[id],querySelectorAll:()=>[select],createElement:()=>({}),addEventListener:(t,fn)=>listeners[t]=fn};
  const context=vm.createContext({document,InterfazAcuatica:{estado:{medioActivo:'convencional'}}});
  vm.runInContext(fs.readFileSync('recorrido-acuatico.js','utf8')+';RecorridoAcuatico.iniciar();',context);
  assert.equal(ids.preview.textContent,select.selectedOptions[0].textContent);
  assert.equal(attrs['aria-describedby'],'existing-help exampleSeleccionCompleta');
  select.selectedOptions=[{textContent:'Nuevo perfil seleccionado por programación'}];listeners.change();
  assert.equal(ids.preview.textContent,'Nuevo perfil seleccionado por programación');
});
