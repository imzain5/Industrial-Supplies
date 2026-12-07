// The recipient and sender are controlled on the server. Never relay to an address from the request.
const formats = {pdf:'25504446', jpg:'ffd8ff', jpeg:'ffd8ff', png:'89504e470d0a1a0a', xlsx:'504b0304'};
module.exports = async function enquiry(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const end = (code, message) => res.status(code).json({message});
  const {RESEND_API_KEY, ENQUIRY_FROM} = process.env;
  const ready = Boolean(RESEND_API_KEY && ENQUIRY_FROM);
  if (req.method === 'GET') return res.status(200).json({ready});
  if (req.method !== 'POST') return end(405,'Use POST.');
  if (!ready) return end(503,'Please use the email option.');
  if (!/^application\/json\b/i.test(req.headers['content-type'] || '')) return end(415,'Expected JSON.');
  if (req.headers.origin && req.headers.origin !== 'https://' + req.headers.host) return end(403,'Invalid origin.');
  const {name,email,topic,message,files=[],website} = req.body || {};
  const topics = ['Material quotation','Project supply','Supplier partnership','Careers','Other'];
  if (website || !topics.includes(topic) || typeof email !== 'string' || email.length > 254 ||
      !/^[^\s@<>;,]+@[^\s@<>;,]+\.[^\s@<>;,]+$/.test(email) ||
      typeof name !== 'string' || !name.trim() || name.length>140 ||
      typeof message !== 'string' || !message.trim() || message.length>70000 ||
      !Array.isArray(files) || files.length>3) return end(400,'Check your name, email, message and files.');
  let bytes = 0;
  const attachments = [];
  for (const file of files) {
    const {filename,content} = file || {};
    if (typeof filename !== 'string' || typeof content !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(content))
      return end(400,'Invalid attachment.');
    const ext = filename.split('.').pop().toLowerCase();
    const data = Buffer.from(content,'base64');
    bytes += data.length;
    if (bytes > 3000000 || !Object.hasOwn(formats,ext) || !data.subarray(0,8).toString('hex').startsWith(formats[ext]))
      return end(400,'Use PDF, XLSX, JPG or PNG files up to 3 MB combined.');
    attachments.push({filename:filename.replace(/[^a-zA-Z0-9_.-]/g,'_').slice(-110),content});
  }
  const to = topic === 'Careers' ? 'careers@industrialsupplies.ae' : 'sales@industrialsupplies.ae';
  try {
    const response = await fetch('https://api.resend.com/emails',{
      method:'POST',signal:AbortSignal.timeout(12000),
      headers:{Authorization:'Bearer '+RESEND_API_KEY,'Content-Type':'application/json'},
      body:JSON.stringify({from:ENQUIRY_FROM,to:[to],reply_to:email,subject:'Website enquiry – '+topic,
        text:[name,email,message].join('\n\n'),attachments})
    });
    if (response.ok) return end(200,'Your enquiry has been submitted.');
  } catch { /* Keep the draft available for retry or email. */ }
  return end(502,'Submission could not be confirmed. Your draft is still available.');
};
