import { seoHead } from './seo';
import { readableHtml } from './readable-html';
import { typographyCss,type Typography } from './typography';
import { backgroundCss } from './backgrounds';
import template from './site-template.html?raw';
import { getPhases,initialContent,defaultBranding,type Content } from './content';
const escape=(s:unknown)=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const formatted=(text:unknown,style?:Typography)=>{const value=escape(text).replace(/\n/g,'<br>');const css=typographyCss(style);return css?`<span class="formatted-text" style="${escape(css)}">${value}</span>`:value;};
export function renderSite(c:Content,preview=false,furniture=false){
 const e=escape;
 const seo=seoHead(c,furniture,preview);
 const projects=c.projects.filter(p=>Boolean(p.isFurniture)===furniture);
 const values:Record<string,string>={...Object.fromEntries(Object.entries(c.texts).map(([k,v])=>[k,formatted(v,c.textStyles?.[k])])),contact_email:e(c.texts.contact_email)};
 for(const key of ['contact_form_name_label','contact_form_email_label','contact_form_message_label'])values[key]=formatted(c.texts[key]??initialContent.texts[key],c.textStyles?.[key]);
 for(const field of ['name','email','message']){const key='contact_form_'+field+'_placeholder';values[key]=e(c.texts[key]??initialContent.texts[key]);values['FORM_'+field.toUpperCase()+'_STYLE']=e(typographyCss(c.textStyles?.[key]));values['FORM_'+field.toUpperCase()+'_CLASS']=c.textStyles?.[key]?.color?'custom-input-color':'';}
 values.FORM_SEND_LABEL=e(c.texts.contact_form_send??initialContent.texts.contact_form_send);
 values.FORM_SEND_STYLE=e(typographyCss(c.textStyles?.contact_form_send));
 for(const key of ['furniture_label','furniture_title','furniture_empty'])values[key]=formatted(c.texts[key]??initialContent.texts[key],c.textStyles?.[key]);
 values.contact_form_note=formatted(c.texts.contact_form_note??initialContent.texts.contact_form_note,c.textStyles?.contact_form_note);
 values.FAVICON_TAG=c.favicon?`<link rel="icon" href="${e(c.favicon.src)}">`:"<link rel=\"icon\" type=\"image/svg+xml\" href=\"data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2032%2032'%3E%3Crect%20width='32'%20height='32'%20fill='%231c211f'/%3E%3Ctext%20x='6'%20y='25'%20font-family='Arial'%20font-size='25'%20fill='white'%3EB%3C/text%3E%3C/svg%3E\">";
 const baseBrand=furniture&&c.furnitureLogo?{...(c.branding??defaultBranding),mode:'image' as const,image:c.furnitureLogo}:c.branding;
 const brand=furniture&&baseBrand&&c.furnitureLogoSize?{...baseBrand,...c.furnitureLogoSize}:baseBrand;
 values.BRAND_POSITION=brand?.mode==='image'?`transform:translate(${furniture?(c.furnitureLogoPosition?.x??brand.offsetX??0):(brand.offsetX??0)}px,${furniture?(c.furnitureLogoPosition?.y??brand.offsetY??0):(brand.offsetY??0)}px)`:'';
 values.BRAND_LABEL=e((brand?.text??'Boes Architecten')+', home');
 values.HEADER_BRAND=brand?.mode==='image'&&brand.image?`<img class="header-logo" src="${e(brand.image.src)}" alt="${e(brand.text)}" style="width:${brand.width}px;height:${brand.height}px;object-fit:${brand.preserveRatio?'contain':'fill'}">`:brand?((brand.text==='BOES ARCHITECTEN'&&!Object.values(brand.style??{}).some(v=>v!==undefined))?'BOES <span>ARCHITECTEN</span>':`<b class="header-brand-text" style="${e(typographyCss(brand.style))}">${e(brand.text)}</b>`):'BOES <span>ARCHITECTEN</span>';
 const footerBrand=c.footerBranding;
 values.FOOTER_BRAND_LABEL=e((footerBrand?.text??'Boes Architecten')+', home');
 values.FOOTER_BRAND_POSITION=footerBrand?`transform:translate(${footerBrand.offsetX??0}px,${footerBrand.offsetY??0}px)`:'';
 values.FOOTER_BRAND=footerBrand?.mode==='image'&&footerBrand.image?`<img class="footer-logo" src="${e(footerBrand.image.src)}" alt="${e(footerBrand.text)}" style="width:${footerBrand.width}px;height:${footerBrand.height}px;object-fit:${footerBrand.preserveRatio?'contain':'fill'}">`:footerBrand?((footerBrand.text==='BOES ARCHITECTEN'&&!Object.values(footerBrand.style??{}).some(v=>v!==undefined))?'BOES <span>ARCHITECTEN</span>':`<b class="footer-brand-text" style="${e(typographyCss(footerBrand.style))}">${e(footerBrand.text)}</b>`):'BOES <span>ARCHITECTEN</span>';
 values.BACKGROUND_STYLES=backgroundCss(c.backgrounds);
 values.CONTACT_EMAIL_LABEL=formatted(c.texts.contact_email,c.textStyles?.contact_email);
 values.CONTACT_ADDRESS=[c.texts.contact_name,c.texts.contact_street,c.texts.contact_city].map((v,i)=>formatted(v,c.textStyles?.[['contact_name','contact_street','contact_city'][i]])).join('<br>')+'<br><br><a style="text-decoration:underline;text-underline-offset:4px" href="mailto:'+e(c.texts.contact_email)+'">'+formatted(c.texts.contact_email,c.textStyles?.contact_email)+'</a>';
 values.PROJECT_GRID=projects.map((p,i)=>`<button class="project" data-project="${e(p.id)}" aria-label="${e(p.title.trim()||p.images[0]?.alt||'Bekijk project '+(i+1))}">${p.images[0]?`<img loading="lazy" src="${e(p.images[0].src)}" alt="${e(p.images[0].alt)}">`:'<div style="aspect-ratio:1.4;display:grid;place-items:center">Voeg een projectfoto toe</div>'}<span class="project-hover-info">${[p.title,p.projectType??p.category].filter(value=>value?.trim()).map(value=>`<span class="project-hover-row"><strong>${e(value)}</strong></span>`).join('')}</span><span class="project-caption"><span></span><svg class="project-arrow" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 18 18 6M6 6h12v12"/></svg></span></button>`).join('');
 values.HERO_SRC=e(c.homeImages[0].src);values.HERO_ALT=e(c.homeImages[0].alt);values.PORTRAIT_SRC=e(c.portrait.src);values.PORTRAIT_ALT=e(c.portrait.alt);values.SLIDE_COUNT='01 / '+String(c.homeImages.length).padStart(2,'0');
 values.SITE_DATA=JSON.stringify({projects:projects.map(p=>({...p,images:p.images.map(img=>({...img,columnCss:typographyCss(img.columnStyle)})),displayStyles:{title:typographyCss(p.styles?.title),category:typographyCss(p.styles?.category),description:typographyCss(p.styles?.description),disclaimer:typographyCss(p.styles?.disclaimer)}})),homeImages:c.homeImages}).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
 values.PREVIEW_BANNER=preview?'<div style="position:fixed;top:0;left:0;right:0;z-index:99;padding:10px 20px;background:#202521;color:white;text-align:center;font:14px Arial">Conceptvoorbeeld · Nog niet gepubliceerd <a href="/beheer" style="margin-left:20px;text-decoration:underline">Terug naar beheer</a></div>':'';
 values.PROCESS_STEPS=getPhases(c).map((phase,i)=>`<details${i===1?' open':''}><summary><span class="phase-title">${formatted(phase.title,phase.titleStyle)}</span></summary><p>${formatted(phase.text,phase.textStyle)}</p></details>`).join('');
 values.FURNITURE_URL=preview?'/voorbeeld/meubels':'/meubels';
 let page=template;
 if(!c.homeTitleVisible)page=page.replace('<div class="hero-copy">','<div class="hero-copy" hidden>');
 if(furniture){
  const home=preview?'/voorbeeld':'/';
  page=page.replace('<title>Boes Architecten — Design for change</title>','<title>Meubels | Boes Architecten</title>')
   .replace('Boes Architecten. Architectuur met ruimte voor verandering. Ontdek onze visie, projecten en werkwijze.','Eigen gemaakte meubels van Boes Architecten.')
   .replace('<body>','<body class="furniture-page">')
   .replace(/<main>[\s\S]*?<\/main>/,`<main id="meubels"><section class="section furniture-heading"><span class="eyebrow">{{furniture_label}}</span><h1>{{furniture_title}}</h1></section>${projects.length?'<section class="project-grid" aria-label="Meubels">{{PROJECT_GRID}}</section>':'<section class="section furniture-empty"><p>{{furniture_empty}}</p></section>'}</main>`)
   .replace(/href="#(home|visie|projecten|werkwijze|bureau|contact)"/g,(_,anchor)=>`href="${home}#${anchor}"`)
   .replace('class="skip" href="'+home+'#visie"','class="skip" href="#meubels"')
   .replace('<a href="{{FURNITURE_URL}}">Meubels</a>','<a href="{{FURNITURE_URL}}" aria-current="page">Meubels</a>');
 }
 return readableHtml(page.replace(/\{\{([A-Za-z0-9_]+)\}\}/g,(_,k)=>values[k]??'').replace('</head>',seo+'</head>'));
}
export function renderMaintenance(c:Content){return `<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Boes Architecten | Website in onderhoud</title><link rel="icon" href="/favicon.svg"><style>*{box-sizing:border-box}body{margin:0;min-height:100svh;background:#f5f6f3;color:#202a23;font:16px/1.6 Arial,sans-serif;display:flex;flex-direction:column}header,footer{padding:30px 6%;display:flex;justify-content:space-between}.brand{font-size:22px;letter-spacing:-1px}main{margin:auto;max-width:900px;padding:60px 6%;width:100%}h1{font-size:clamp(36px,7vw,70px);font-weight:400;line-height:1.1;letter-spacing:-2px}p{max-width:500px;color:#596453}a{color:inherit;text-underline-offset:5px}footer{font-size:14px;border-top:1px solid #d4dacc}a:focus-visible{outline:2px solid #506c45;outline-offset:5px}</style><link rel="stylesheet" href="/cursor.css"><script defer src="/cursor.js"></script></head><body><header><span class="brand"><b>BOES</b> ARCHITECTEN</span></header><main><p>DESIGN FOR CHANGE</p><h1>We werken aan<br>onze website.</h1><p>Binnenkort vind je hier meer over onze projecten en werkwijze. Heb je een vraag? Neem gerust contact op.</p><a href="mailto:${escape(c.texts.contact_email)}">${escape(c.texts.contact_email)}</a></main><footer><span>Boes Architecten</span></footer></body></html>`;}
