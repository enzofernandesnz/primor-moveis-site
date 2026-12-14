'use client';
import {useEffect,useState} from 'react';

type Config={gtmId:string|null;ga4Id:string|null;metaPixelId:string|null};
const storageKey='primor-analytics-consent-v1';

function addScript(id:string,src?:string,content?:string){
 if(document.getElementById(id))return;
 const script=document.createElement('script');script.id=id;script.async=true;
 if(src)script.src=src;if(content)script.text=content;document.head.appendChild(script);
}

async function enableAnalytics(){
 const response=await fetch('/api/public-config',{headers:{Accept:'application/json'}});if(!response.ok)return;
 const config=await response.json() as Config;
 if(config.gtmId){
  const target=window as Window&{dataLayer?:unknown[]};
  target.dataLayer??=[];
  target.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});
  addScript('primor-gtm',`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(config.gtmId)}`);
 }else if(config.ga4Id){
  const target=window as Window&{dataLayer?:unknown[];gtag?:(...args:unknown[])=>void};target.dataLayer??=[];target.gtag=(...args:unknown[])=>target.dataLayer?.push(args);target.gtag('js',new Date());target.gtag('config',config.ga4Id);
  addScript('primor-ga4',`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(config.ga4Id)}`);
 }
 if(config.metaPixelId){
  addScript('primor-meta-pixel',undefined,`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/pt_BR/fbevents.js');fbq('init','${config.metaPixelId}');fbq('track','PageView');`);
 }
}

export default function AnalyticsConsent(){
 const [choice,setChoice]=useState<string|null>(null);
 useEffect(()=>{const saved=localStorage.getItem(storageKey);setChoice(saved);if(saved==='accepted')void enableAnalytics();const reopen=()=>setChoice(null);window.addEventListener('primor-open-analytics-consent',reopen);return()=>window.removeEventListener('primor-open-analytics-consent',reopen)},[]);
 function decide(value:'accepted'|'rejected'){const previous=localStorage.getItem(storageKey);localStorage.setItem(storageKey,value);setChoice(value);if(value==='accepted'&&previous!=='accepted')void enableAnalytics();if(value==='rejected'&&previous==='accepted')window.location.reload()}
 if(choice)return null;
 return <aside className="cookie-consent" aria-label="Preferências de medição"><div><strong>Privacidade e medição</strong><p>Com sua autorização, usamos ferramentas de medição para entender visitas e melhorar o site. Você pode continuar sem medição.</p><a href="/privacidade">Ver política de privacidade</a></div><div className="cookie-actions"><button type="button" onClick={()=>decide('rejected')}>Continuar sem medição</button><button className="button" type="button" onClick={()=>decide('accepted')}>Aceitar medição</button></div></aside>;
}
