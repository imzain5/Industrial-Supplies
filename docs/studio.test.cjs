const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const path=require('node:path');
const fs=require('node:fs');
const context=vm.createContext({});
context.window=context;
for(const file of ['dims-pipes','dims-valves','dims-flanges','studio-data']){
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file+'.js'),'utf8'),context);
}
const {DIMS,studioReference}=context;
test('Series A class 150 drilling aligns with the existing catalogue',()=>{
  const rows=DIMS.flanges['large-a']['150'];
  assert.equal(rows.length,18);
  for(const r of rows){
    assert.ok(r.hole>0 && r.hub>r.t && r.bc+r.hole<r.od,r.s);
    assert.ok(r.rf>r.root && r.rf<r.bc-r.hole,r.s);
    assert.equal(r.f.filter(f=>f[0]===8).length,1);
  }
});
test('Class 150 globe examples agree with the RF face-to-face table within 1 mm',()=>{
  const list=DIMS.valves['Globe / lift check (shared source column)']['150'];
  for(const [size,[length]] of Object.entries(studioReference.globe)){
    assert.ok(Math.abs(list.find(row=>row[0]===size)[2]-length*25.4)<1,size);
  }
});
test('NPS 4 pipe schedule examples and nominal ID',()=>{
  const p=DIMS.pipes.find(r=>r.s==='4');
  assert.equal(p.od,114.3);
  for(const [schedule,wall] of [['40',6.02],['80',8.56]]){
    const [,wt,id]=p.sch.find(row=>row[0]===schedule);
    assert.equal(wt,wall);
    assert.ok(Math.abs(id-(p.od-2*wt))<.01);
  }
});
