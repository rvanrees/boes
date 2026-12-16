import { owner,sameOrigin,bucket,db,result,failure,CmsError } from '@/lib/cms';
export const dynamic='force-dynamic';
const MAX=12*1024*1024;
export async function POST(request:Request){try{
 const user=await owner();sameOrigin(request);
 if(Number(request.headers.get('content-length')||0)>MAX+65536)throw new CmsError('Deze foto is te groot. Kies maximaal 12 MB.',413);
 // Bound streaming input even when Content-Length is absent or inaccurate.
 const reader=request.body?.getReader();if(!reader)throw new CmsError('Geen foto ontvangen.');let total=0;const parts:Uint8Array[]=[];
 while(true){const {done,value}=await reader.read();if(done)break;total+=value.length;if(total>MAX+65536){await reader.cancel();throw new CmsError('Deze foto is te groot. Kies maximaal 12 MB.',413)}parts.push(value)}
 const buffer=new Uint8Array(total);let offset=0;for(const part of parts){buffer.set(part,offset);offset+=part.length}
 const form=await new Response(buffer,{headers:{'Content-Type':request.headers.get('content-type')||''}}).formData();const file=form.get('file');
 if(!(file instanceof File)||file.size===0||file.size>MAX)throw new CmsError('Kies een JPG-, PNG- of WebP-foto van maximaal 12 MB.');
 const bytes=new Uint8Array(await file.arrayBuffer());let mime='';
 if(bytes[0]===255&&bytes[1]===216&&bytes[2]===255)mime='image/jpeg';
 else if(bytes.slice(0,8).join(',')==='137,80,78,71,13,10,26,10')mime='image/png';
 else if(new TextDecoder().decode(bytes.slice(0,4))==='RIFF'&&new TextDecoder().decode(bytes.slice(8,12))==='WEBP')mime='image/webp';
 if(!mime)throw new CmsError('Dit bestand is geen ondersteunde foto. Kies JPG, PNG of WebP.');
 const id=crypto.randomUUID();await bucket().put(id,bytes,{httpMetadata:{contentType:mime}});
 try{await db().prepare('INSERT INTO cms_media (id,owner_id,filename,mime,size,created_at) VALUES (?,?,?,?,?,?)').bind(id,user.userId,file.name.slice(0,250),mime,file.size,new Date().toISOString()).run()}catch(e){await bucket().delete(id);throw e}
 return result({src:'/media/'+id,alt:file.name.replace(/\.[^.]+$/,'').slice(0,500)});
 }catch(e){return failure(e)}}
