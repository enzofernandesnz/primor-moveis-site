import {getRuntimeEnv} from '../../../lib/runtime-env';

const clean=(value:string|undefined,pattern:RegExp)=>value&&pattern.test(value)?value:null;

export async function GET(){
 const env=getRuntimeEnv();
 return Response.json({
  gtmId:clean(env?.PUBLIC_GTM_ID,/^GTM-[A-Z0-9]+$/),
  ga4Id:clean(env?.PUBLIC_GA4_ID,/^G-[A-Z0-9]+$/),
  metaPixelId:clean(env?.PUBLIC_META_PIXEL_ID,/^\d{5,20}$/),
 },{headers:{'Cache-Control':'public, max-age=300'}});
}
