import assert from 'node:assert/strict';
import { renderSite } from '../lib/render';
import { initialContent } from '../lib/content';
import { seoHead,organizationData,robotsText,sitemapXml } from '../lib/seo';
import { GET as sitemap } from '../app/sitemap.xml/route';
import { GET as robots } from '../app/robots.txt/route';
import { PUT as visibility } from '../app/api/beheer/zichtbaarheid/route';
import { asUser } from './fixtures';
for(const furniture of [false,true]){
 const html=renderSite(initialContent,false,furniture);
 assert.equal((html.match(/rel="canonical"/g)??[]).length,1);
 assert(html.includes('href="https://www.boesarchitecten.nl/'+(furniture?'meubels':'')+'"'));
 const data=JSON.parse(html.match(/<script type="application\/ld\+json">([^]*?)<\/script>/)![1]);
 assert.equal(data.name,'Boes Architecten');assert.equal(data.email,initialContent.texts.contact_email);
 const preview=renderSite(initialContent,true,furniture);
 assert(!preview.includes('rel="canonical"'));assert(preview.includes('content="noindex, nofollow"'));
}
const hostile=structuredClone(initialContent);hostile.texts.contact_street='</script><script>alert(1)</script>';
assert(!seoHead(hostile).includes('</script><script>alert(1)'));
assert.equal(organizationData(initialContent).url,'https://www.boesarchitecten.nl/');
const groups=robotsText().split('\n\n').filter(g=>g.startsWith('User-agent:'));
assert.equal(groups.length,5);for(const g of groups){assert(g.includes('Allow: /'));assert(g.includes('Disallow: /beheer'));assert(g.includes('Disallow: /voorbeeld'));assert(g.includes('Disallow: /api/'));assert(!g.includes('Disallow: /\n'));}
assert(!robotsText().includes('User-agent: GPTBot'));assert(!robotsText().includes('User-agent: ClaudeBot'));
assert(sitemapXml(null).includes('<loc>https://www.boesarchitecten.nl/meubels</loc>'));
assert(!sitemapXml(null).includes('lastmod'));assert(!sitemapXml('invalid').includes('Invalid Date'));
assert.equal((await sitemap()).status,503);
const req=new Request('https://boes.test/api/beheer/zichtbaarheid',{method:'PUT',headers:{Origin:'https://boes.test','Content-Type':'application/json'},body:JSON.stringify({online:true,revision:0})});
assert.equal((await asUser('owner',()=>visibility(req))).status,200);
const response=await sitemap();assert.equal(response.status,200);assert(response.headers.get('content-type')?.includes('application/xml'));
const xml=await response.text();assert.equal((xml.match(/<url>/g)??[]).length,2);assert(!xml.includes('/beheer'));assert(!xml.includes('/voorbeeld'));assert(!xml.includes('/projecten/'));
assert.equal((await robots()).status,200);
console.log('PASS: canonical URLs, preview exclusions, safe published organization data, search bot access, sitemap paths and maintenance behavior.');
