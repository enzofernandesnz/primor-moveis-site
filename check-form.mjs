import ts from 'typescript';
import fs from 'node:fs';
import assert from 'node:assert/strict';

const source=fs.readFileSync('app/api/orcamento/route.ts','utf8').replace("import {getRuntimeEnv} from '../../../lib/runtime-env';","const getRuntimeEnv=()=>globalThis.__TEST_MAIL_ENV__;");
const code=ts.transpile(source,{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext});
const {POST}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));

let calls=[];
globalThis.fetch=async(url,options)=>{
 calls.push({url:String(url),options});
 return Response.json(String(url).includes('/api/upload')?{url:'https://example.test/photo.jpg'}:{id:'email_test'});
};

function req(values={},file){
 const form=new FormData();
 for(const [key,value] of Object.entries({Nome:'Teste local',Email:'teste@example.test',Telefone:'31999999999',Ambiente:'Cozinhas',Mensagem:'Teste isolado sem envio externo.',...values}))form.set(key,value);
 if(file)form.set('anexos',file);
 return new Request('http://localhost/api/orcamento',{method:'POST',headers:{origin:'http://localhost'},body:form});
}

globalThis.__TEST_MAIL_ENV__=undefined;
assert.equal((await POST(req())).status,200);
assert.equal(calls.length,1);
assert.match(JSON.parse(calls[0].options.body).Mensagem,/Cozinhas/);

calls=[];
assert.equal((await POST(req({Email:'inválido'}))).status,400);
assert.equal(calls.length,0);
assert.equal((await POST(req({},new File(['fake'],'bad.exe',{type:'application/octet-stream'})))).status,400);

assert.equal((await POST(req({},new File(['test'],'foto.jpg',{type:'image/jpeg'})))).status,200);
assert.equal(calls.length,2);
assert.equal(JSON.parse(calls[1].options.body).fileUrls.length,1);

calls=[];
globalThis.__TEST_MAIL_ENV__={RESEND_API_KEY:'re_test',RESEND_FROM_EMAIL:'Primor <orcamentos@example.test>',CONTACT_TO_EMAIL:'destino@example.test'};
assert.equal((await POST(req({},new File(['pdf'],'projeto.pdf',{type:'application/pdf'})))).status,200);
assert.equal(calls.length,1);
assert.equal(calls[0].url,'https://api.resend.com/emails');
assert.equal(calls[0].options.headers.Authorization,'Bearer re_test');
assert.equal(JSON.parse(calls[0].options.body).attachments.length,1);
assert.equal(JSON.parse(calls[0].options.body).to[0],'destino@example.test');

globalThis.fetch=async()=>new Response('',{status:500});
assert.equal((await POST(req())).status,502);
console.log('6 cenários passaram: serviço atual, validação, tipo de arquivo, anexos, Resend independente e falha simulada. Nenhuma mensagem real enviada.');
