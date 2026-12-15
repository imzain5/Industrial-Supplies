const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const text=fs.readFileSync(require('node:path').join(__dirname,'../rfq-workbook.js'));
const modulePromise=import('data:text/javascript;base64,'+text.toString('base64'));
test('Excel export keeps quantities numeric and untrusted strings literal',async()=>{
  const {workbook}=await modulePromise;
  const file=workbook([['Materials',[['Item','Qty'],['=1+1',2.75],['فلنجات & <steel>',1]]],['Project',[['Job']]]],true);
  const data=Buffer.from(await file.arrayBuffer());
  assert.equal(data.readUInt32LE(0),0x04034b50);
  assert.equal(data.readUInt32LE(data.length-22),0x06054b50);
  const xml=data.toString();
  assert.match(xml,/rightToLeft="1"/);
  assert.match(xml,/فلنجات &amp; &lt;steel&gt;/);
  assert.match(xml,/t="n"><v>2.75<\/v>/);
  assert.match(xml,/preserve">=1\+1<\/t>/);
  assert.doesNotMatch(xml,/<f>/);
});
test('Workbook import rejects malformed and oversize uploads',async()=>{
  const {readWorkbook}=await modulePromise;
  await assert.rejects(readWorkbook(new Blob(['not a workbook'])),/Zip/);
  await assert.rejects(readWorkbook({size:5000001}),/Size/);
});
