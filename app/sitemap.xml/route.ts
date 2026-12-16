import { readRow,availability } from '@/lib/cms';
import { sitemapXml } from '@/lib/seo';
export const dynamic='force-dynamic';
export async function GET(){
 try{
  if(!(await availability()).siteOnline)return new Response('Website tijdelijk niet beschikbaar.',{status:503,headers:{'Retry-After':'3600','Cache-Control':'no-store','X-Robots-Tag':'noindex'}});
  const row=await readRow();
  return new Response(sitemapXml(row.published_at),{headers:{'Content-Type':'application/xml; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
 }catch{return new Response('Sitemap tijdelijk niet beschikbaar.',{status:503,headers:{'Retry-After':'3600','Cache-Control':'no-store','X-Robots-Tag':'noindex'}})}
}
