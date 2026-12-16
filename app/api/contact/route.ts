import { z } from 'zod';
import { result,CmsError,sameOrigin,availability } from '@/lib/cms';
import { settings,decrypt,limit,smallBody,mailFailure } from '@/lib/mail';
import { sendMail } from '@/lib/smtp';
export const dynamic='force-dynamic';
const schema=z.object({name:z.string().trim().min(1).max(150),email:z.string().trim().email().max(254).regex(/^[\x21-\x7e]+$/),message:z.string().trim().min(1).max(5000),website:z.string().max(500).optional()}).strict();
export async function GET(){try{return result({active:(await availability()).siteOnline&&(await settings())?.verified===1})}catch{return result({active:false})}}
export async function POST(request:Request){try{
 sameOrigin(request);
 if(!(await availability()).siteOnline)throw new CmsError('Het contactformulier is tijdelijk niet beschikbaar.',503);
 const parsed=schema.safeParse(await smallBody(request));if(!parsed.success)throw new CmsError('Vul je naam, een geldig e-mailadres en je bericht in.');
 const b=parsed.data;if(b.website)throw new CmsError('Dit bericht kon niet worden verstuurd. Neem rechtstreeks per e-mail contact op.');
 const s=await settings();if(!s?.verified)throw new CmsError('Het contactformulier is tijdelijk niet beschikbaar. Mail ons rechtstreeks.',503);
 const ip=request.headers.get('cf-connecting-ip')||'unknown';
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ip+':'+Math.floor(Date.now()/3600000))))).map(v=>v.toString(16).padStart(2,'0')).join('');
 await limit('contact-ip-'+hash,5,3600);await limit('contact-total',50,3600);
 await sendMail(await decrypt(s.password),b.email,'Naam: '+b.name+'\nE-mailadres: '+b.email+'\n\n'+b.message);
 return result({ok:true});
 }catch(e){return mailFailure(e)}}
