import {AsyncLocalStorage} from 'node:async_hooks';

const runtimeEnv=new AsyncLocalStorage<Cloudflare.Env>();

export function runWithRuntimeEnv<T>(env:Cloudflare.Env,run:()=>T):T{
 return runtimeEnv.run(env,run);
}

export function getRuntimeEnv():Cloudflare.Env|undefined{
 return runtimeEnv.getStore();
}
