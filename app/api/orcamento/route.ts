import {Buffer} from 'node:buffer';
import {getRuntimeEnv} from '../../../lib/runtime-env';

type Fields={Nome:string;Email:string;Telefone:string;Ambiente:string;Mensagem:string};
type MailEnv={RESEND_API_KEY?:string;RESEND_FROM_EMAIL?:string;CONTACT_TO_EMAIL?:string};

const allowedTypes=new Set(['image/jpeg','image/png','image/webp','application/pdf']);
const fail=(error:string,status=400)=>Response.json({error},{status});

async function sendWithResend(fields:Fields,files:File[],env:MailEnv){
 const attachments=await Promise.all(files.map(async file=>({filename:file.name,content:Buffer.from(await file.arrayBuffer()).toString('base64'),content_type:file.type})));
 const text=[
  'Nova solicitação de orçamento pelo site da Primor Móveis',
  '',
  `Nome: ${fields.Nome}`,
  `E-mail: ${fields.Email}`,
  `WhatsApp: ${fields.Telefone}`,
  `Ambiente: ${fields.Ambiente}`,
  '',
  'Descrição do projeto:',
  fields.Mensagem,
  '',
  `Anexos: ${attachments.length}`,
 ].join('\n');
 const response=await fetch('https://api.resend.com/emails',{
  method:'POST',
  headers:{Authorization:`Bearer ${env.RESEND_API_KEY}`,'Content-Type':'application/json','Idempotency-Key':crypto.randomUUID()},
  body:JSON.stringify({
   from:env.RESEND_FROM_EMAIL,
   to:[env.CONTACT_TO_EMAIL||'faleconosco@primormoveis.com.br'],
   reply_to:fields.Email,
   subject:`Novo orçamento — ${fields.Nome} — ${fields.Ambiente}`,
   text,
   attachments,
  }),
  signal:AbortSignal.timeout(30000),
 });
 if(!response.ok)throw new Error(`Resend retornou ${response.status}`);
}

async function sendWithLegacyService(fields:Fields,files:File[]){
 const fileUrls:string[]=[];
 for(const file of files){
  const response=await fetch('https://primormoveis.com.br/api/upload?filename='+encodeURIComponent(file.name),{method:'POST',headers:{'Content-Type':file.type},body:file,signal:AbortSignal.timeout(30000)});
  if(!response.ok)throw new Error('Falha no anexo do serviço atual');
  const payload=await response.json() as {url?:string};
  if(!payload.url)throw new Error('Anexo sem confirmação do serviço atual');
  fileUrls.push(payload.url);
 }
 const response=await fetch('https://primormoveis.com.br/api/send-email',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({Nome:fields.Nome,Email:fields.Email,Telefone:fields.Telefone,Mensagem:'Ambiente: '+fields.Ambiente+'\n\n'+fields.Mensagem,fileUrls}),signal:AbortSignal.timeout(30000)});
 if(!response.ok)throw new Error('Falha no e-mail do serviço atual');
}

export async function POST(request:Request){
 try{
  if(request.headers.get('origin')!==new URL(request.url).origin)return fail('Origem inválida.',403);
  if(Number(request.headers.get('content-length'))>11*1024*1024)return fail('O limite total é de 10 MB.',413);
  const form=await request.formData();
  if(form.get('website'))return fail('Solicitação inválida.');
  const fields=Object.fromEntries(['Nome','Email','Telefone','Ambiente','Mensagem'].map(key=>[key,String(form.get(key)||'').trim()])) as Fields;
  if(Object.values(fields).some(value=>!value)||fields.Nome.length>120||fields.Email.length>180||fields.Mensagem.length<10||fields.Mensagem.length>5000||!/^\S+@\S+\.\S+$/.test(fields.Email)||!/^\+?[\d() .-]{10,20}$/.test(fields.Telefone))return fail('Confira os dados obrigatórios do formulário.');
  const files=form.getAll('anexos').filter(file=>file instanceof File&&file.size>0) as File[];
  if(files.length>5||files.reduce((total,file)=>total+file.size,0)>10*1024*1024)return fail('Selecione até 5 arquivos e 10 MB no total.',413);
  if(files.some(file=>!allowedTypes.has(file.type)))return fail('Use arquivos JPG, PNG, WebP ou PDF.');
  const env=getRuntimeEnv() as MailEnv|undefined;
  if(env?.RESEND_API_KEY&&env.RESEND_FROM_EMAIL)await sendWithResend(fields,files,env);
  else await sendWithLegacyService(fields,files);
  return Response.json({ok:true});
 }catch{
  return fail('Não foi possível concluir o envio. Tente novamente ou fale com a Primor pelo WhatsApp.',502);
 }
}
