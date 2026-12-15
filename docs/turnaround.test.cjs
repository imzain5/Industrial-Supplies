const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');
test('Turnaround offsets clamp month ends without rolling forward',()=>{
  const code=read('turnaround.js').split('  const format=')[0].split('  function milestone')[1];
  const at=vm.runInNewContext('function milestone'+code+';milestone');
  for(const [date,months,expected] of [
    ['2028-03-31',1,'2028-02-29'],['2028-02-29',12,'2027-02-28'],
    ['2027-08-31',6,'2027-02-28'],['2027-01-01',0,'2027-01-01']
  ])assert.equal(at(date,months).toISOString().slice(0,10),expected);
});
test('A pack moves atomically, preserves quantity and will not exceed the draft limit',()=>{
  const code=read('buyer.js').split('window.addTurnaroundDraft = ')[1].split('\n  }\n')[0];
  const project={lines:[{note:'existing'}]};
  let saves=0;
  const add=vm.runInNewContext('const transfer='+code+';transfer',{
    productIndex:[{key:'pipes',name:'Pipes'}],project,restore(){},save(){saves++}
  });
  const item={key:'pipes',qty:12.5,unit:'m',note:'Order A'};
  for(const bad of [{qty:0},{qty:Infinity},{unit:'unknown'},{key:'absent'},{note:'x'.repeat(301)}])
    assert.equal(add([item,{...item,...bad}]),false);
  assert.equal(saves,0);
  assert.equal(project.lines.length,1);
  assert.ok(add([item]));
  assert.equal(project.lines[1].qty,12.5);
  assert.equal(project.lines[1].note,item.note);
  assert.equal(add(Array(99).fill(item)),false);
  assert.equal(project.lines.length,2);
  assert.equal(saves,1);
});
