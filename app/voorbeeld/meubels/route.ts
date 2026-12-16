import { owner,readRow,failure } from '@/lib/cms';
import { renderSite } from '@/lib/render';
export const dynamic='force-dynamic';
export async function GET(){try{await owner();const row=await readRow();return new Response(renderSite(JSON.parse(row.draft),true,true),{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff'}})}catch(e){return failure(e)}}
