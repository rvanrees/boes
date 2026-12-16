import { requireChatGPTUser,chatGPTSignOutPath } from '@/app/chatgpt-auth';
import { owner,CmsError } from '@/lib/cms';
import Editor from './editor';
export const dynamic='force-dynamic';
export const metadata={title:'Beheer | Boes Architecten',robots:{index:false,follow:false}};
export default async function Admin(){const user=await requireChatGPTUser('/beheer');try{await owner(user)}catch(e){return <main className="access-message"><h1>{e instanceof CmsError?'Geen toegang':'Beheer tijdelijk niet beschikbaar'}</h1><p>{e instanceof CmsError?e.message:'Probeer het over een moment opnieuw. Je inhoud blijft bewaard.'}</p><a href={chatGPTSignOutPath('/beheer')} target="_top">Met een ander account inloggen</a><a href="/">Terug naar de website</a></main>}return <Editor userName={user.displayName}/>}
