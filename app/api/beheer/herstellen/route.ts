import { owner,sameOrigin,jsonBody,revision,ensureRow,db,changed,state,result,failure } from '@/lib/cms';
export const dynamic='force-dynamic';
export async function POST(request:Request){try{await owner();sameOrigin(request);const b=await jsonBody(request),rev=revision(b.revision);await ensureRow();await changed(await db().prepare('UPDATE cms_content SET draft=published,revision=revision+1,updated_at=? WHERE id=1 AND revision=?').bind(new Date().toISOString(),rev).run());return result(await state())}catch(e){return failure(e)}}
