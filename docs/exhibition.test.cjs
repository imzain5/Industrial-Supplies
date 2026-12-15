const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const source=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
test('Every project region has a globe anchor and dated filtering excludes unknown years',()=>{
  const ctx={window:{}};
  vm.runInNewContext(source('projects-data.js'),ctx);
  ctx.PROJECTS=ctx.window.PROJECTS;
  const code=source('orbit.js');
  const block=code.slice(code.indexOf(' const coords='),code.indexOf(' const el='));
  const functions=code.slice(code.indexOf(' const matches='),code.indexOf(' let places='));
  vm.runInNewContext(block+'let all=false,cutoff=end;'+functions+';this.out={coords,rows,dated,count:rows.filter(matches).length};',ctx);
  const {coords,rows,dated,count}=ctx.out;
  for(const row of rows)assert.equal(coords[row.country]?.length,2,row.country);
  assert.equal(count,dated.length);
  assert.equal(count,rows.filter(r=>r.date!=='Date to confirm').length);
  const borders=JSON.parse(source('media/orbit/borders.json'));
  for(const key in coords)if(!key.startsWith('Neutral Zone'))assert.ok(borders[key],key);
});
test('HF exhibition products have local photos and interactive models',()=>{
  const sourceList=source('services.js').split('const ZONES =')[1].split('const map =')[0];
  const keys=[...sourceList.matchAll(/'([\w-]+)\.html'/g)].map(x=>x[1]);
  const models=source('workspace.js').match(/const models=new Set\('([^']+)'/)[1].split(' ');
  assert.ok(keys.length>=7);
  for(const k of keys){
    assert.ok(models.includes(k),k);
    assert.ok(fs.existsSync(path.join(__dirname,'..','studio',k+'-1.webp')),k);
  }
});
