import { owner,state,failure,sameOrigin,jsonBody,validateContent,ensureRow,db,revision,changed,result } from '@/lib/cms';
export const dynamic='force-dynamic';
export async function GET(){try{await owner();return result(await state())}catch(e){return failure(e)}}
export async function PUT(request:Request){try{await owner();sameOrigin(request);const b=await jsonBody(request);const rev=revision(b.revision);const content=await validateContent(b.content);await ensureRow();await changed(await db().prepare('UPDATE cms_content SET draft=?,revision=revision+1,updated_at=? WHERE id=1 AND revision=?').bind(JSON.stringify(content),new Date().toISOString(),rev).run());return result(await state())}catch(e){return failure(e)}}
