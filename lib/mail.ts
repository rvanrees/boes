import { env } from 'cloudflare:workers';
import { db,CmsError,result } from './cms';
import { MailError } from './smtp';
export type MailSettings={password:string;verified:number};
export async function settings(){return db().prepare('SELECT password,verified FROM mail_settings WHERE id=1').first<MailSettings>()}
async function key(){const hex=(env as unknown as {MAIL_ENCRYPTION_KEY?:string}).MAIL_ENCRYPTION_KEY;if(!hex||!/^[a-f0-9]{64}$/.test(hex))throw new CmsError('De beveiligde mailinstellingen zijn nog niet beschikbaar.',503);return crypto.subtle.importKey('raw',Uint8Array.from(hex.match(/../g)!,v=>parseInt(v,16)),'AES-GCM',false,['encrypt','decrypt'])}
const b64=(v:Uint8Array)=>btoa(String.fromCharCode(...v));
const bytes=(s:string)=>Uint8Array.from(atob(s),v=>v.charCodeAt(0));
export async function encrypt(password:string){const iv=crypto.getRandomValues(new Uint8Array(12));const data=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode('boes-smtp-v1')},await key(),new TextEncoder().encode(password));return b64(iv)+'.'+b64(new Uint8Array(data))}
export async function decrypt(value:string){const [iv,data]=value.split('.');return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(iv),additionalData:new TextEncoder().encode('boes-smtp-v1')},await key(),bytes(data)))}
export async function limit(name:string,max:number,seconds:number){
 const now=Math.floor(Date.now()/1000),period=Math.floor(now/seconds),id=name+':'+period;
 await db().prepare('DELETE FROM mail_limits WHERE expires < ?').bind(now).run();
 const r=await db().prepare('INSERT INTO mail_limits (key,count,expires) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 WHERE count < ?').bind(id,(period+1)*seconds,max).run();
 if(!r.meta.changes)throw new CmsError('Er zijn te veel pogingen. Wacht even en probeer het later opnieuw.',429);
}
export async function smallBody(request:Request){
 if(!request.headers.get('content-type')?.startsWith('application/json'))throw new CmsError('Ongeldig aanvraagtype.',415);
 const reader=request.body?.getReader();if(!reader)throw new CmsError('Vul het formulier in.');
 let size=0,raw='';const decoder=new TextDecoder();
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>24000){await reader.cancel();throw new CmsError('Het bericht is te lang.',413)}raw+=decoder.decode(value,{stream:true})}raw+=decoder.decode();return JSON.parse(raw)}catch(e){if(e instanceof CmsError)throw e;throw new CmsError('Ongeldige inhoud.')}
}
export function mailFailure(e:unknown){return result({error:e instanceof CmsError||e instanceof MailError?e.message:'Versturen is nu niet mogelijk. Probeer het later opnieuw of mail ons rechtstreeks.'},e instanceof CmsError?e.status:503)}
