const test = require('node:test');
const assert = require('node:assert/strict');
const send = require('../api/enquiry.js');
test('enquiries validate files and route only to fixed inboxes', async () => {
  const calls=[];
  global.fetch=async (_,options)=>{calls.push(JSON.parse(options.body));return {ok:true}};
  const res={setHeader(){},status(code){this.code=code;return this},json(body){return [this.code,body]}};
  const req={method:'POST',headers:{'content-type':'application/json'},body:{
    topic:'Material quotation',name:'Test',email:'test@example.org',message:'A213',to:'untrusted@example.org',
    files:[{filename:'spec.pdf',content:Buffer.from('%PDF-1.4').toString('base64')}]}};
  delete process.env.RESEND_API_KEY;
  assert.equal((await send(req,res))[0],503);
  process.env.RESEND_API_KEY='mock';process.env.ENQUIRY_FROM='test@example.org';
  assert.equal((await send(req,res))[0],200);
  assert.deepEqual(calls[0].to,['sales@industrialsupplies.ae']);
  assert.equal(calls[0].attachments.length,1);
  req.body.topic='Careers';
  assert.equal((await send(req,res))[0],200);
  assert.deepEqual(calls[1].to,['careers@industrialsupplies.ae']);
  req.body.files[0].filename='bad.png';
  assert.equal((await send(req,res))[0],400);
  req.body.files=[];
  req.body.email='invalid';
  assert.equal((await send(req,res))[0],400);
  assert.equal(calls.length,2);
});
