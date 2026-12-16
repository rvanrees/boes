import type { Content } from './content';

export const SITE_ORIGIN='https://www.boesarchitecten.nl';
export const publicPaths=['/','/meubels'] as const;
export const canonicalUrl=(furniture=false)=>SITE_ORIGIN+(furniture?'/meubels':'/');

export function organizationData(c:Content){
 const logo=c.branding?.mode==='image'?c.branding.image:c.footerBranding?.mode==='image'?c.footerBranding.image:undefined;
 const address=[c.texts.contact_street,c.texts.contact_city].filter(v=>v?.trim()).join(', ');
 return {
  '@context':'https://schema.org',
  '@type':'Organization',
  '@id':SITE_ORIGIN+'/#organization',
  name:'Boes Architecten',
  url:SITE_ORIGIN+'/',
  ...(c.texts.contact_email?.trim()?{email:c.texts.contact_email.trim()}:{}),
  ...(address?{address}:{}),
  ...(logo?{logo:new URL(logo.src,SITE_ORIGIN).href}:{}),
 };
}
export function seoHead(c:Content,furniture=false,preview=false){
 if(preview)return '<meta name="robots" content="noindex, nofollow">';
 const json=JSON.stringify(organizationData(c),null,2).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
 return `<link rel="canonical" href="${canonicalUrl(furniture)}"><script type="application/ld+json">${json}</script>`;
}

export function robotsText(){
 // Apply identical private-path exclusions to every explicitly allowed search bot.
 // Training crawlers keep the same default access as before this SEO change.
 const rules=['Allow: /','Disallow: /beheer','Disallow: /voorbeeld','Disallow: /api/'].join('\n');
 return ['*','Googlebot','OAI-SearchBot','Claude-SearchBot','Claude-User'].map(bot=>`User-agent: ${bot}\n${rules}`).join('\n\n')+`\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`;
}
export function sitemapXml(publishedAt:string|null){
 const lastmod=publishedAt&&!Number.isNaN(Date.parse(publishedAt))?`<lastmod>${new Date(publishedAt).toISOString()}</lastmod>`:'';
 return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+publicPaths.map(path=>`  <url><loc>${SITE_ORIGIN}${path}</loc>${lastmod}</url>`).join('\n')+'\n</urlset>\n';
}
