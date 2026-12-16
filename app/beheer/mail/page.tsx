import { requireChatGPTUser } from '@/app/chatgpt-auth';
import { owner } from '@/lib/cms';
import MailEditor from './mail-editor';
export const dynamic='force-dynamic';
export const metadata={title:'Mailkoppeling | Boes Architecten',robots:{index:false,follow:false}};
export default async function Page(){const u=await requireChatGPTUser('/beheer/mail');try{await owner(u)}catch{return <main className="access-message"><h1>Geen toegang</h1><a href="/beheer">Terug naar beheer</a></main>}return <MailEditor/>}
