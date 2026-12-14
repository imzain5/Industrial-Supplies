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
