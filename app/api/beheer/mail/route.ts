import { owner,sameOrigin,result,CmsError,db } from '@/lib/cms';
import { settings,encrypt,decrypt,limit,smallBody,mailFailure } from '@/lib/mail';
import { sendMail,MAILBOX } from '@/lib/smtp';
export const dynamic='force-dynamic';
export async function GET(){try{await owner();const s=await settings();return result({configured:!!s,active:s?.verified===1,mailbox:MAILBOX})}catch(e){return mailFailure(e)}}
export async function POST(request:Request){try{
 await owner();sameOrigin(request);const b=await smallBody(request);
 if(b.action==='disable'){await db().prepare('UPDATE mail_settings SET verified=0 WHERE id=1').run();return result({active:false})}
 if(b.action!=='test')throw new CmsError('Onbekende actie.');
 if(typeof b.password!=='string'||b.password.length>256||/[\r\n\0]/.test(b.password))throw new CmsError('Controleer het mailboxwachtwoord.');
 await limit('owner-mail-test',5,600);
 const old=await settings();const password=b.password||(old?await decrypt(old.password):'');
 if(!password)throw new CmsError('Vul het wachtwoord van info@boesarchitecten.nl in.');
 const encrypted=await encrypt(password);
 await sendMail(password,MAILBOX,'Dit is een testbericht van het contactformulier van Boes Architecten. De verbinding met TransIP werkt. Berichten van bezoekers worden naar deze mailbox gestuurd.',true);
 await db().prepare('INSERT INTO mail_settings (id,password,verified) VALUES (1,?,1) ON CONFLICT(id) DO UPDATE SET password=excluded.password,verified=1').bind(encrypted).run();
 return result({active:true,configured:true});
 }catch(e){return mailFailure(e)}}
