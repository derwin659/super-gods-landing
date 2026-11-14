import test from 'node:test';
import assert from 'node:assert/strict';
import { uploadAcademyChunks } from '../src/api/academyChunkUpload.js';
const ticket={url:'https://api.cloudinary.com/v1_1/demo/video/upload',apiKey:'public-key',signature:'signature',params:{public_id:'academy/test',timestamp:123,overwrite:false}};
function factory(outcomes, calls) {
  return () => {
    const xhr={upload:{},headers:{},open(method,url){this.method=method;this.url=url;},setRequestHeader(key,value){this.headers[key]=value;},send(body){
      calls.push({headers:this.headers,body,url:this.url});
      const outcome=outcomes.shift();
      if(outcome==='timeout'){this.ontimeout();return;}
      if(outcome==='network'){this.onerror();return;}
      this.status=outcome.status || 200;
      this.responseText=JSON.stringify(outcome.body);
      this.upload.onprogress?.({lengthComputable:true,loaded:1,total:1});
      this.onload();
    }};
    return xhr;
  };
}
const file = size => new File([new Uint8Array(size)],'tutorial.mp4',{type:'video/mp4'});
test('sends byte ranges directly and retries only the interrupted chunk', async () => {
  const calls=[], progress=[];
  await uploadAcademyChunks(ticket,file(13*1024*1024),value=>progress.push(value),{delay:async()=>{},xhrFactory:factory([
    {body:{done:false}},'network',{body:{done:false}},{body:{done:true,public_id:'academy/test'}}
  ],calls)});
  assert.equal(calls.length,4);
  assert.equal(calls[1].headers['Content-Range'],calls[2].headers['Content-Range']);
  assert.equal(calls[0].headers['Content-Range'],'bytes 0-6291455/13631488');
  assert.equal(calls[3].headers['Content-Range'],'bytes 12582912-13631487/13631488');
  assert.equal(new Set(calls.map(c=>c.headers['X-Unique-Upload-Id'])).size,1);
  assert.ok(calls.every(c=>!c.headers.Authorization && c.url===ticket.url));
  assert.equal(calls[0].body.get('signature'),'signature');
  assert.equal(progress.at(-1),100);
});
test('does not retry permanent rejection and preserves provider message',async()=>{
  const calls=[];
  await assert.rejects(uploadAcademyChunks(ticket,file(10),()=>{},{delay:async()=>{},xhrFactory:factory([{status:400,body:{error:{message:'Video file size too large'}}}],calls)}),/Video file size too large/);
  assert.equal(calls.length,1);
});
test('stops after three attempts when a chunk times out',async()=>{
  const calls=[];
  await assert.rejects(uploadAcademyChunks(ticket,file(10),()=>{},{delay:async()=>{},xhrFactory:factory(['timeout','timeout','timeout'],calls)}),/tiempo de espera/);
  assert.equal(calls.length,3);
});
test('rejects an incomplete final response',async()=>{
  await assert.rejects(uploadAcademyChunks(ticket,file(10),()=>{},{xhrFactory:factory([{body:{done:false}}],[])}),/video completo/);
});
