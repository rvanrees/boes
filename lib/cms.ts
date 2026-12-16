import { env } from 'cloudflare:workers';
import { getChatGPTUser, type ChatGPTUser } from '@/app/chatgpt-auth';
import { initialContent, contentSchema, imageSources, type Content } from './content';
export class CmsError extends Error { constructor(message:string, public status=400){super(message)} }
export function db():D1Database {const value=(env as unknown as {DB:D1Database}).DB;if(!value)throw new Error('Database unavailable');return value}
export function bucket():R2Bucket {const value=(env as unknown as {BUCKET:R2Bucket}).BUCKET;if(!value)throw new Error('Storage unavailable');return value}
// The dispatcher supplies these identity headers. Bootstrap only the explicitly
// verified Site owner's account, then authorize by its stable Site-specific ID.
const OWNER_EMAIL='philipboes1996@gmail.com';
export async function owner(user?:ChatGPTUser|null){
 const u=user===undefined?await getChatGPTUser():user;
 if(!u)throw new CmsError('Log opnieuw in om verder te gaan.',401);
 let row=await db().prepare('SELECT user_id FROM cms_owners WHERE id = 1').first<{user_id:string}>();
 if(!row){
  if(u.email.toLowerCase()!==OWNER_EMAIL)throw new CmsError('Dit account heeft geen toegang tot het beheer.',403);
  await db().prepare('INSERT OR IGNORE INTO cms_owners (id,user_id,created_at) VALUES (1,?,?)').bind(u.userId,new Date().toISOString()).run();
  row=await db().prepare('SELECT user_id FROM cms_owners WHERE id = 1').first<{user_id:string}>();
 }
 if(row?.user_id!==u.userId)throw new CmsError('Dit account heeft geen toegang tot het beheer.',403);
 return u;
}
export type ContentRow={draft:string;published:string;revision:number;published_revision:number;updated_at:string;published_at:string|null};
export async function readRow():Promise<ContentRow>{
 const row=await db().prepare('SELECT draft,published,revision,published_revision,updated_at,published_at FROM cms_content WHERE id=1').first<ContentRow>();
 return row??{draft:JSON.stringify(initialContent),published:JSON.stringify(initialContent),revision:0,published_revision:0,updated_at:'',published_at:null};
}
export async function ensureRow(){const json=JSON.stringify(initialContent);await db().prepare('INSERT OR IGNORE INTO cms_content (id,draft,published,revision,published_revision,updated_at) VALUES (1,?,?,0,0,?)').bind(json,json,new Date().toISOString()).run();}
export async function state(){const r=await readRow();return {content:JSON.parse(r.draft) as Content,revision:r.revision,publishedRevision:r.published_revision,updatedAt:r.updated_at,publishedAt:r.published_at,hasUnpublished:r.draft!==r.published,...await availability()};}
export function sameOrigin(request:Request){
 const origin=request.headers.get('origin');
 const expected=new URL(request.url).origin;
 if(!origin||origin!==expected||request.headers.get('sec-fetch-site')==='cross-site')throw new CmsError('Deze aanvraag is niet toegestaan. Vernieuw de pagina.',403);
}
export async function jsonBody(request:Request){
 if(!request.headers.get('content-type')?.startsWith('application/json'))throw new CmsError('Ongeldig aanvraagtype.',415);
 if(Number(request.headers.get('content-length')||0)>750000)throw new CmsError('De inhoud is te groot.',413);
 const raw=await request.text();if(raw.length>750000)throw new CmsError('De inhoud is te groot.',413);
 try{return JSON.parse(raw)}catch{throw new CmsError('Ongeldige inhoud.')}
}
export async function validateContent(value:unknown){
 const parsed=contentSchema.safeParse(value);if(!parsed.success)throw new CmsError(parsed.error.issues[0]?.message??'Controleer de inhoud.');
 for(const src of new Set(imageSources(parsed.data))){
  if(src.startsWith('/media/')){const found=await db().prepare('SELECT id FROM cms_media WHERE id=?').bind(src.slice(7)).first();if(!found)throw new CmsError('Een foto ontbreekt. Upload deze opnieuw.');}
  else if(!/^\/assets\/image(?:[1-7]|1[1-46])\.webp$/.test(src))throw new CmsError('Onbekende foto.');
 }
 return parsed.data;
}
export function revision(value:unknown){if(typeof value!=='number'||!Number.isSafeInteger(value)||value<0)throw new CmsError('Ongeldige versie. Vernieuw de pagina.');return value}
export function result(value:unknown,status=200){return Response.json(value,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})}
export function failure(e:unknown){if(e instanceof CmsError)return result({error:e.message},e.status);console.error('CMS request failed',e);return result({error:'Opslaan of laden is nu niet mogelijk. Je invoer blijft behouden; probeer het opnieuw.'},503)}
export async function changed(r:D1Result){if(!r.meta.changes)throw new CmsError('Er is intussen in een ander tabblad opgeslagen. Vernieuw de pagina voordat je verdergaat. Kopieer eerst je eigen wijzigingen.',409)}
export async function availability(){const r=await db().prepare('SELECT online,revision FROM cms_availability WHERE id=1').first<{online:number;revision:number}>();return {siteOnline:r?.online===1,visibilityRevision:r?.revision??0};}
