// Local-only XLSX interchange. Read literal cells on the first sheet, never execute formulas.
const encoder=new TextEncoder();
const bytes=s=>encoder.encode(s);
const xml=s=>String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const ns='http://schemas.openxmlformats.org/';
const office=ns+'officeDocument/2006/relationships';
const sheetNS=ns+'spreadsheetml/2006/main';
function zip(parts){
  const data=[],index=[];
  let offset=0,central=0;
  function header(signature,size){
    const h=new DataView(new ArrayBuffer(size));h.setUint32(0,signature,true);return h;
  }
  for(const [path,s] of Object.entries(parts)){
    const name=bytes(path),body=bytes(s);
    let crc=-1;
    for(const value of body){
      crc^=value;
      for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
    }
    const local=header(0x04034b50,30),entry=header(0x02014b50,46);
    entry.setUint16(4,20,true);entry.setUint32(42,offset,true);
    for(const [h,n] of [[local,0],[entry,2]]){
      h.setUint16(n+4,20,true);h.setUint16(n+12,33,true);
      h.setUint32(n+14,~crc,true);h.setUint32(n+18,body.length,true);h.setUint32(n+22,body.length,true);
      h.setUint16(n+26,name.length,true);
    }
    data.push(local,name,body);index.push(entry,name);
    offset+=30+name.length+body.length;central+=46+name.length;
  }
  const end=header(0x06054b50,22);
  for(const pos of [8,10])end.setUint16(pos,index.length/2,true);
  end.setUint32(12,central,true);end.setUint32(16,offset,true);
  return new Blob([...data,...index,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
export function workbook(tables,rtl=false){
  const parts={},rel=(id,type,target)=>'<Relationship Id="rId'+id+'" Type="'+office+'/'+type+'" Target="'+target+'"/>';
  const relations=s=>'<Relationships xmlns="'+ns+'package/2006/relationships">'+s+'</Relationships>';
  parts['_rels/.rels']=relations(rel(1,'officeDocument','xl/workbook.xml'));
  const filenames=tables.map((_,i)=>'worksheets/sheet'+(i+1)+'.xml');
  parts['xl/_rels/workbook.xml.rels']=relations(filenames.map((f,i)=>rel(i+1,'worksheet',f)).join(''));
  parts['xl/workbook.xml']='<workbook xmlns="'+sheetNS+'" xmlns:r="'+office+'"><sheets>'+tables.map(([name],i)=>'<sheet name="'+xml(name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>';
  const type=(f,k)=>'<Override PartName="/xl/'+f+'" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.'+k+'+xml"/>';
  parts['[Content_Types].xml']='<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+type('workbook.xml','sheet.main')+filenames.map(f=>type(f,'worksheet')).join('')+'</Types>';
  tables.forEach(([,rows],i)=>{
    const data=rows.map((row,r)=>'<row r="'+(r+1)+'">'+row.map((value,c)=>{
      const ref=String.fromCharCode(65+c)+(r+1);
      return '<c r="'+ref+'" '+(typeof value==='number'?'t="n"><v>'+value+'</v>':'t="inlineStr"><is><t xml:space="preserve">'+xml(value??'')+'</t></is>')+'</c>';
    }).join('')+'</row>').join('');
    parts['xl/'+filenames[i]]='<worksheet xmlns="'+sheetNS+'"><sheetViews><sheetView workbookViewId="0" rightToLeft="'+Number(rtl)+'"><pane ySplit="1" topLeftCell="A2" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="34" customWidth="1"/><col min="2" max="3" width="'+(i?72:16)+'" customWidth="1"/><col min="4" max="5" width="62" customWidth="1"/></cols><sheetData>'+data+'</sheetData></worksheet>';
  });
  return zip(parts);
}
export async function readWorkbook(file){
  if(file.size>5000000)throw Error('Size');
  const raw=await file.arrayBuffer(),view=new DataView(raw);
  const u=i=>view.getUint16(i,true),v=i=>view.getUint32(i,true),decode=b=>new TextDecoder().decode(b);
  let end=raw.byteLength-22;
  while(end>=0&&v(end)!==0x06054b50)end--;
  if(end<0||u(end+10)>1024)throw Error('Zip');
  const files=new Map();
  for(let i=0,p=v(end+16);i<u(end+10);i++){
    if(v(p)!==0x02014b50)throw Error('Entry');
    const name=decode(raw.slice(p+46,p+46+u(p+28)));
    files.set(name,p);p+=46+u(p+28)+u(p+30)+u(p+32);
  }
  let left=8000000;
  async function read(name){
    const p=files.get(name);
    if(p==null||v(p+24)>left||![0,8].includes(u(p+10)))throw Error('Unsupported');
    const h=v(p+42),a=h+30+u(h+26)+u(h+28);
    let stream=new Blob([raw.slice(a,a+v(p+20))]).stream();
    if(u(p+10))stream=stream.pipeThrough(new DecompressionStream('deflate-raw'));
    const reader=stream.getReader(),chunks=[];
    while(true){
      const {done,value}=await reader.read();if(done)break;
      if((left-=value.length)<0){await reader.cancel();throw Error('Size')}
      chunks.push(value);
    }
    const text=await new Blob(chunks).text();
    if(/<!DOCTYPE/i.test(text))throw Error('XML');
    const doc=new DOMParser().parseFromString(text,'application/xml');
    if(doc.querySelector('parsererror'))throw Error('XML');
    return doc;
  }
  const tags=(root,name)=>[...root.getElementsByTagNameNS('*',name)];
  const first=tags(await read('xl/workbook.xml'),'sheet')[0];
  const id=first.getAttributeNS(office,'id');
  const path=tags(await read('xl/_rels/workbook.xml.rels'),'Relationship').find(n=>n.getAttribute('Id')===id).getAttribute('Target');
  const sheet=await read(path.startsWith('/')?path.slice(1):'xl/'+path);
  const shared=files.has('xl/sharedStrings.xml')?tags(await read('xl/sharedStrings.xml'),'si').map(n=>n.textContent):[];
  const rows=[];
  for(const row of tags(sheet,'row')){
    const values=[];
    for(const c of tags(row,'c')){
      if(tags(c,'f').length)throw Error('Formula');
      const raw=tags(c,'v')[0]?.textContent||'',type=c.getAttribute('t');
      const value=(type==='s'?shared[Number(raw)]:type==='inlineStr'?c.textContent:raw)?.trim();
      if(!value)continue;
      const col=c.getAttribute('r').replace(/\d/g,'');
      if(!/^[A-Z]$/.test(col)||value.length>2000)throw Error('Range');
      values[col.charCodeAt(0)-65]=value;
    }
    if(values.length)rows.push(values);
    if(rows.length>101)throw Error('Rows');
  }
  return rows;
}
