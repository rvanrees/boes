import { bucket,db,readRow,owner,availability } from '@/lib/cms';
import { imageSources } from '@/lib/content';
export const dynamic='force-dynamic';
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}){try{
 const {id}=await params;if(!/^[0-9a-f-]{36}$/.test(id))return new Response(null,{status:404});
 const row=await readRow(),isPublished=imageSources(JSON.parse(row.published)).includes('/media/'+id);
 if(!isPublished||!(await availability()).siteOnline){try{await owner()}catch{return new Response(null,{status:404})}}
 const metadata=await db().prepare('SELECT mime FROM cms_media WHERE id=?').bind(id).first<{mime:string}>();if(!metadata)return new Response(null,{status:404});
 const file=await bucket().get(id);if(!file)return new Response(null,{status:404});
 return new Response(file.body,{headers:{'Content-Type':metadata.mime,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox"}});
 }catch(e){console.error('Photo unavailable',e);return new Response(null,{status:503})}}
