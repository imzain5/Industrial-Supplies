const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const path = require('node:path');
const fs = require('node:fs');
const source = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const products = vm.runInNewContext(source('products-index.js') + ';productIndex');
const geometry = vm.runInNewContext(source('component-model.js').split('export function renderer')[0] + ';geometry');
const modelKeys = new Set(source('workspace.js').match(/const models=new Set\('([^']+)'/)[1].split(' '));

test('Every catalogue range has an inspection view and studio image', () => {
  assert.equal(products.length, modelKeys.size);
  for(const {key} of products){
    assert.ok(modelKeys.has(key),key);
    assert.ok(source(key+'.html').includes('data-key="'+key+'"'),key);
    assert.ok(fs.existsSync(path.join(__dirname,'../studio',key+'-1.webp')),key);
  }
});

test('Closed, cut and separated meshes have finite triangles and inspection points', () => {
  for(const key of [...modelKeys,'assembly']){
    for (const cut of [false,true]){
      const mesh = geometry(key, {cut, variant:0, travel:.6, wall:.21, radius:.55, length:2.4, gap:1});
      assert.ok(mesh.vertices.length>0,key);
      assert.equal(mesh.vertices.length%33,0,key);
      assert.ok(mesh.vertices.every(Number.isFinite),key);
      assert.ok(mesh.pins.length,key);
      for(const pin of mesh.pins)assert.ok(pin.point.every(Number.isFinite)&&pin.en&&pin.ar,key);
    }
  }
});

test('HF exhibition links to inspectable ranges and existing surface studies', () => {
  const keys=[...source('hf-alkylation.html').matchAll(/class="sv-card" href="([\w-]+)\.html"/g)].map(m=>m[1]);
  for (const k of ['pipes','flanges','gaskets','fasteners','valves','bars','steel','exchanger','butt-weld','forged']) assert.ok(keys.includes(k),k);
  for(const k of keys) assert.ok(modelKeys.has(k),k);
  for(const k of ['pipes','flanges','bars']) assert.ok(fs.existsSync(path.join(__dirname,'../studio',k+'-3.webp')));
});

test('Separated valve bonnet and operator stay aligned with the body', () => {
  const pins=geometry('assembly',{gap:1,travel:0,cut:false}).pins;
  assert.equal(pins[4].delta[0],1.45);
  assert.equal(pins[5].delta[0],pins[4].delta[0]);
});
