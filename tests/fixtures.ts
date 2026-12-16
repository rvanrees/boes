import { DatabaseSync } from 'node:sqlite';
import { AsyncLocalStorage } from 'node:async_hooks';
import { readFileSync,readdirSync } from 'node:fs';
const sql=new DatabaseSync(':memory:');for(const f of readdirSync(new URL('../drizzle/',import.meta.url)).filter(f=>f.endsWith('.sql')).sort())sql.exec(readFileSync(new URL('../drizzle/'+f,import.meta.url),'utf8'));
class Statement {args:unknown[]=[];constructor(public query:string){}bind(...args:unknown[]){this.args=args;return this}async first(){return sql.prepare(this.query).get(...this.args as any[])??null}async run(){const r=sql.prepare(this.query).run(...this.args as any[]);return {success:true,meta:{changes:Number(r.changes)}}}}
const files=new Map<string,{bytes:Uint8Array;mime:string}>();
export const env={DB:{prepare:(q:string)=>new Statement(q)},BUCKET:{async put(id:string,bytes:Uint8Array,options:any){files.set(id,{bytes,mime:options.httpMetadata.contentType})},async get(id:string){const f=files.get(id);return f?{body:f.bytes}:null},async delete(id:string){files.delete(id)}}};
const requestContext=new AsyncLocalStorage<Headers>();
export async function headers(){return requestContext.getStore()??new Headers()}
export function asUser<T>(identity:'owner'|'visitor'|'anonymous',fn:()=>T){const h=new Headers();if(identity!=='anonymous'){h.set('oai-authenticated-user-id',identity==='owner'?'test-owner-site-sub':'test-visitor-site-sub');h.set('oai-authenticated-user-email',identity==='owner'?'philipboes1996@gmail.com':'visitor@example.com')}return requestContext.run(h,fn)}
export function redirect(url:string){throw new Error('Redirect: '+url)}
