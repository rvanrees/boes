const toggle=document.querySelector('#menu-toggle'),menu=document.querySelector('#menu');
const mobileMenuMedia=window.matchMedia('(max-width:800px)');
const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
let menuDialog=null,menuPosition=null;
let menuAnimation=null,menuLinkAnimation=null,menuAnimationProperty=null,menuClosing=false,menuAfterClose=null;
let menuContrastFrame=0,menuSampleCanvas=null;
// Taps and clicks should not inherit the focus outline from modal autofocus.
document.addEventListener('pointerdown',event=>{
 if(event.target instanceof Element&&event.target.closest('#menu-toggle,.menu-overlay-close'))document.documentElement.classList.add('menu-pointer-input');
},{capture:true,passive:true});
document.addEventListener('keydown',()=>document.documentElement.classList.remove('menu-pointer-input'),true);
function menuLuminance(rgb){
 const linear=rgb.map(value=>{const channel=value/255;return channel<=.04045?channel/12.92:((channel+.055)/1.055)**2.4});
 return linear[0]*.2126+linear[1]*.7152+linear[2]*.0722;
}
function sampleMenuImage(image,x,y){
 if(!image.complete||!image.naturalWidth||!image.naturalHeight)return null;
 const box=image.getBoundingClientRect(),style=getComputedStyle(image);
 if(!box.width||!box.height)return null;
 let sx=box.width/image.naturalWidth,sy=box.height/image.naturalHeight;
 if(style.objectFit!=='fill'){
  const scale=style.objectFit==='cover'?Math.max(sx,sy):style.objectFit==='none'?1:style.objectFit==='scale-down'?Math.min(1,sx,sy):Math.min(sx,sy);
  sx=sy=scale;
 }
 const position=style.objectPosition.split(/\s+/);
 const offset=(value,space)=>value?.endsWith('%')?space*parseFloat(value)/100:value?.endsWith('px')?parseFloat(value):space/2;
 const px=(x-box.left-offset(position[0],box.width-image.naturalWidth*sx))/sx;
 const py=(y-box.top-offset(position[1],box.height-image.naturalHeight*sy))/sy;
 if(px<0||py<0||px>=image.naturalWidth||py>=image.naturalHeight)return null;
 try{
  if(!menuSampleCanvas){menuSampleCanvas=document.createElement('canvas');menuSampleCanvas.width=menuSampleCanvas.height=1}
  const context=menuSampleCanvas.getContext('2d',{willReadFrequently:true});if(!context)return null;
  context.clearRect(0,0,1,1);context.drawImage(image,Math.floor(px),Math.floor(py),1,1,0,0,1,1);
  const pixel=context.getImageData(0,0,1,1).data,alpha=pixel[3]/255;
  return Array.from(pixel).slice(0,3).map(value=>value*alpha+255*(1-alpha));
 }catch{menuSampleCanvas.width=1;return null}
}
function menuBackgroundAt(x,y){
 for(const element of document.elementsFromPoint(x,y)){
  if(element.closest('header')||element.closest('.left-scrollbar'))continue;
  const style=getComputedStyle(element);if(style.visibility==='hidden'||Number(style.opacity)===0)continue;
  if(element.tagName==='IMG'){const pixel=sampleMenuImage(element,x,y);if(pixel)return pixel}
  const color=style.backgroundColor.match(/[\d.]+/g)?.map(Number);
  if(color?.length>=3&&(color[3]??1)>.9)return color.slice(0,3);
 }
 return [255,255,255];
}
function menuColorForBox(box){
 const x=(box.left+box.right)/2,y=(box.top+box.bottom)/2;
 const light=[[-10,-6],[0,0],[10,6]].map(([dx,dy])=>menuLuminance(menuBackgroundAt(x+dx,y+dy))).reduce((sum,value)=>sum+value,0)/3;
 const blue=menuLuminance([0,102,255]),blueContrast=(Math.max(light,blue)+.05)/(Math.min(light,blue)+.05),whiteContrast=1.05/(light+.05);
 return whiteContrast>blueContrast?'#fff':'var(--accent,#0066ff)';
}
function updateMenuContrast(){
 menuContrastFrame=0;
 if(menuDialog?.open){toggle.style.setProperty('--menu-contrast-color','var(--accent,#0066ff)');return}
 toggle.style.setProperty('--menu-contrast-color',menuColorForBox(toggle.getBoundingClientRect()));
}
function scheduleMenuContrast(){if(!menuContrastFrame)menuContrastFrame=requestAnimationFrame(updateMenuContrast)}
window.addEventListener('scroll',scheduleMenuContrast,{passive:true});
window.addEventListener('resize',scheduleMenuContrast);
window.addEventListener('load',scheduleMenuContrast);
document.addEventListener('load',scheduleMenuContrast,true);
mobileMenuMedia.addEventListener('change',scheduleMenuContrast);
scheduleMenuContrast();
function restoreMenuPosition(){
 if(!menuPosition)return;
 const position=menuPosition;menuPosition=null;
 document.body.classList.remove('menu-open');
 document.body.style.removeProperty('--menu-scroll-offset');
 toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','Menu');toggle.setAttribute('aria-controls','menu');
 toggle.focus({preventScroll:true});
 window.scrollTo({left:position.x,top:position.y,behavior:'instant'});
 scheduleMenuContrast();
 scheduleSlide();
}
function cancelMenuTransition(){
 const panel=menuAnimation,links=menuLinkAnimation;
 menuAnimation=null;menuLinkAnimation=null;menuAnimationProperty=null;
 panel?.cancel();links?.cancel();
 menuDialog?.classList.remove('is-menu-moving','is-menu-sliding');
}
function finishMenuClose(){
 const afterClose=menuAfterClose;menuAfterClose=null;menuClosing=false;
 cancelMenuTransition();
 menuDialog?.classList.remove('is-menu-closing','is-menu-expanded');
 if(menuDialog?.open)menuDialog.close();
 restoreMenuPosition();
 alignMenuDropdown();
 afterClose?.();
}
function runMenuTransition(opening,complete){
 const overlay=menuDialog,surface=overlay.querySelector('.menu-overlay-panel'),links=overlay.querySelector('.menu-overlay-links');
 // Move the complete panel on phones; retain the desktop curtain transition.
 const property=menuAnimationProperty||(mobileMenuMedia.matches?'transform':'clipPath');
 const hidden=property==='transform'?'translate3d(0,-100%,0)':'inset(0 0 100% 0)';
 const visible=property==='transform'?'translate3d(0,0,0)':'inset(0 0 0% 0)';
 const from=menuAnimation?getComputedStyle(surface)[property]:opening?hidden:visible;
 const linkStyle=menuLinkAnimation?getComputedStyle(links):null;
 const linkFrom=linkStyle?{opacity:linkStyle.opacity,transform:linkStyle.transform}:{opacity:opening?0:1,transform:opening?'translateY(-24px)':'translateY(0)'};
 cancelMenuTransition();
 if(reducedMotion.matches||document.hidden||!surface.animate){complete?.();return}
 overlay.classList.add('is-menu-moving');
 if(property==='transform')overlay.classList.add('is-menu-sliding');
 const panel=surface.animate([{[property]:from},{[property]:opening?visible:hidden}],{duration:opening?500:360,easing:opening?'cubic-bezier(.22,1,.36,1)':'cubic-bezier(.65,0,.35,1)',fill:'both'});
 menuAnimation=panel;menuAnimationProperty=property;
 if(links.animate){
  menuLinkAnimation=links.animate([linkFrom,{opacity:opening?1:0,transform:opening?'translateY(0)':'translateY(-12px)'}],{duration:opening?420:230,delay:opening?60:0,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'});
  menuLinkAnimation.finished.catch(()=>{});
 }
 panel.finished.then(()=>{if(menuAnimation!==panel)return;cancelMenuTransition();complete?.()},()=>{});
}
function closeOverlayMenu(afterClose){
 if(!menuDialog?.open){restoreMenuPosition();afterClose?.();return}
 if(menuClosing)return;
 menuClosing=true;menuAfterClose=afterClose;
 menuDialog.classList.add('is-menu-closing');
 menuDialog.classList.remove('is-menu-expanded');
 runMenuTransition(false,finishMenuClose);
}
function activateMenuLink(event){
 const link=event.currentTarget;
 if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||(link.target&&link.target!=='_self')||link.hasAttribute('download'))return;
 event.preventDefault();
 closeMenu(()=>window.location.assign(link.href));
}
reducedMotion.addEventListener('change',()=>{if(reducedMotion.matches)menuAnimation?.finish()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)menuAnimation?.finish()});
function positionOverlayControl(){
 const control=menuDialog?.querySelector('.menu-overlay-close');if(!control)return;
 const box=toggle.getBoundingClientRect();
 Object.assign(control.style,{left:`${box.left+box.width/2-22}px`,top:`${box.top+box.height/2-22}px`,right:'auto'});
}
function positionOverlayBrand(){
 positionOverlayControl();
 const original=document.querySelector('#header .brand'),brand=menuDialog?.querySelector('.menu-overlay-brand');
 if(!original||!brand)return;
 const box=original.getBoundingClientRect(),font=getComputedStyle(original);
 const left=box.left+(menuPosition?.x??window.scrollX),top=box.top+(menuPosition?.y??window.scrollY);
 Object.assign(brand.style,{left:`${left}px`,top:`${top}px`,width:`${box.width}px`,height:`${box.height}px`,fontSize:font.fontSize,fontFamily:font.fontFamily,fontWeight:font.fontWeight,lineHeight:font.lineHeight,letterSpacing:font.letterSpacing});
 const originalText=original.querySelector('.header-brand-text'),text=brand.querySelector('.header-brand-text');
 if(originalText&&text){const format=getComputedStyle(originalText);Object.assign(text.style,{fontSize:format.fontSize,fontFamily:format.fontFamily,fontWeight:format.fontWeight,fontStyle:format.fontStyle,lineHeight:format.lineHeight,letterSpacing:format.letterSpacing})}
 const images=original.querySelectorAll('img'),masks=brand.querySelectorAll('.menu-overlay-logo');
 images.forEach((image,index)=>{
  const mask=masks[index];if(!mask)return;
  const imageBox=image.getBoundingClientRect(),style=getComputedStyle(image);
  const source=`url("${image.currentSrc||image.src}")`,size=style.objectFit==='fill'?'100% 100%':style.objectFit==='none'?'auto':'contain';
  Object.assign(mask.style,{width:`${imageBox.width}px`,height:`${imageBox.height}px`,maskImage:source,maskSize:style.objectFit==='cover'?'cover':size,maskPosition:style.objectPosition});
  mask.style.setProperty('-webkit-mask-image',source);mask.style.setProperty('-webkit-mask-size',style.objectFit==='cover'?'cover':size);mask.style.setProperty('-webkit-mask-position',style.objectPosition);
 });
 menuDialog.style.setProperty('--menu-header-space',`${Math.max(80,top+box.height+24)}px`);
}
window.addEventListener('resize',positionOverlayBrand);
window.addEventListener('load',positionOverlayBrand);
function getOverlayMenuDialog(){
 if(menuDialog)return menuDialog;
 const overlay=document.createElement('dialog');overlay.id='menu-overlay';overlay.setAttribute('aria-label','Hoofdnavigatie');
 const closeButton=document.createElement('button');closeButton.type='button';closeButton.className='menu-overlay-close';closeButton.setAttribute('aria-label','Menu sluiten');closeButton.autofocus=true;
 const icon=document.createElement('i');icon.className='menu-icon';icon.setAttribute('aria-hidden','true');closeButton.append(icon);closeButton.addEventListener('click',closeMenu);
 const panel=document.createElement('div');panel.className='menu-overlay-panel';
 const links=menu.cloneNode(true);links.removeAttribute('id');links.removeAttribute('style');links.hidden=false;links.classList.add('menu-overlay-links');
 links.querySelectorAll('a').forEach(link=>link.addEventListener('click',activateMenuLink));
 const originalBrand=document.querySelector('#header .brand');
 let brand;
 if(originalBrand){
  brand=originalBrand.cloneNode(true);brand.removeAttribute('id');brand.removeAttribute('style');brand.classList.add('menu-overlay-brand');brand.addEventListener('click',activateMenuLink);
  brand.querySelectorAll('img').forEach(image=>{const mask=document.createElement('span');mask.className='menu-overlay-logo';mask.setAttribute('aria-hidden','true');image.replaceWith(mask)});
  new ResizeObserver(positionOverlayBrand).observe(originalBrand);
 }
 panel.append(...(brand?[brand]:[]),links);overlay.append(closeButton,panel);document.body.append(overlay);
 overlay.addEventListener('cancel',event=>{event.preventDefault();closeMenu()});
 overlay.addEventListener('close',()=>{if(!overlay.open)finishMenuClose()});
 menuDialog=overlay;return overlay;
}
function openOverlayMenu(){
 const overlay=getOverlayMenuDialog();if(overlay.open)return;
 positionOverlayBrand();
 menu.hidden=true;
 menuPosition={x:window.scrollX,y:window.scrollY};
 document.body.style.setProperty('--menu-scroll-offset',`${-menuPosition.y}px`);
 document.body.classList.add('menu-open');
 toggle.setAttribute('aria-expanded','true');toggle.setAttribute('aria-label','Menu sluiten');toggle.setAttribute('aria-controls','menu-overlay');
 overlay.showModal();scheduleSlide();
 // Establish the two straight strokes before transitioning them into a cross.
 void overlay.offsetWidth;
 overlay.classList.add('is-menu-expanded');
 runMenuTransition(true);
 scheduleMenuContrast();
}
function positionStickyMenu(){
 if(mobileMenuMedia.matches){toggle.style.removeProperty('top');return}
 const header=toggle.closest('header');if(!header)return;
 const box=header.getBoundingClientRect();
 toggle.style.top=`${box.top+window.scrollY+(box.height-toggle.offsetHeight)/2}px`;
}
function alignMenuDropdown(){
 const header=toggle?.closest('header');if(!header||!menu)return;
 positionStickyMenu();
 const buttonBox=toggle.getBoundingClientRect(),headerBox=header.getBoundingClientRect();
 menu.style.left=`${(buttonBox.left+buttonBox.right)/2-(mobileMenuMedia.matches?headerBox.left:0)}px`;
 menu.style.right='auto';
 menu.style.top=`${buttonBox.bottom-(mobileMenuMedia.matches?headerBox.top:0)+16}px`;
 positionOverlayControl();
}
window.addEventListener('resize',alignMenuDropdown);
window.addEventListener('load',alignMenuDropdown);
document.fonts?.ready.then(alignMenuDropdown);
alignMenuDropdown();
function closeMenu(afterClose){closeOverlayMenu(typeof afterClose==='function'?afterClose:null);menu.hidden=true;toggle.setAttribute('aria-expanded','false');alignMenuDropdown()}
toggle.addEventListener('click',()=>{if(menuDialog?.open)closeMenu();else openOverlayMenu()});
menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',closeMenu));
document.addEventListener('click',e=>{if(!e.target.closest('header')&&!e.target.closest('#menu-overlay'))closeMenu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){closeMenu();toggle.focus()}});
const data=JSON.parse(document.querySelector('#site-data').textContent);const slides=data.homeImages;let current=0;
const heroImage=document.querySelector('#hero-image');
const heroPreviews=[];
if(heroImage&&slides.length>1){
 for(const side of ['previous','next']){
  const preview=document.createElement('button');preview.type='button';preview.className=`hero-preview hero-preview-${side}`;preview.setAttribute('aria-label',side==='previous'?'Vorige afbeelding naar voren':'Volgende afbeelding naar voren');
  preview.addEventListener('click',()=>{showSlide(side==='previous'?-1:1);scheduleSlide()});
  const img=document.createElement('img');img.alt='';img.decoding='async';preview.append(img);heroImage.before(preview);heroPreviews.push(img);
 }
}
function updateHeroPreviews(){
 if(!heroPreviews.length)return;
 heroPreviews[0].src=slides[(current-1+slides.length)%slides.length].src;
 heroPreviews[1].src=slides[(current+1)%slides.length].src;
}
updateHeroPreviews();
// Halve the previous menu/image gap and mirror it below the image.
function alignHeroControls(){
 const hero=heroImage?.closest('.hero'),controls=hero?.querySelector('.slide-controls');
 if(!hero||!controls||!toggle)return;
 toggle.style.transform='';
 positionStickyMenu();
 const imageBox=heroImage.getBoundingClientRect(),menuBox=toggle.getBoundingClientRect(),heroBox=hero.getBoundingClientRect();
 hero.style.setProperty('--carousel-step',`${Math.min(108,Math.max(0,imageBox.left-heroBox.left)*.39)+imageBox.width*.05}px`);
 const mobile=window.matchMedia('(max-width:800px)').matches;
 const previousTopSpace=parseFloat(getComputedStyle(hero).paddingTop)*1.5;
 const menuBottomFromHero=menuBox.bottom-(heroBox.top+window.scrollY);
 const gap=mobile?16:Math.max(0,(previousTopSpace-menuBottomFromHero)/2);
 controls.style.top=mobile?'calc(100% - 64px)':`${imageBox.bottom-heroBox.top+gap}px`;
 controls.style.right=`${heroBox.right-menuBox.right}px`;
 const controlsBox=controls.getBoundingClientRect();
 const shiftX=(controlsBox.left+controlsBox.right-menuBox.left-menuBox.right)/2;
 const shiftY=mobile?0:imageBox.top-heroBox.top-menuBottomFromHero-gap;
 toggle.style.transform=`translate(${shiftX}px,${shiftY}px)`;
 alignMenuDropdown();
 scheduleMenuContrast();
}
if(heroImage){
 const heroLayoutObserver=new ResizeObserver(alignHeroControls);
 heroLayoutObserver.observe(heroImage);
 const header=toggle?.closest('header');if(header)heroLayoutObserver.observe(header);
 if(menu)heroLayoutObserver.observe(menu);
 window.addEventListener('resize',alignHeroControls);
 window.addEventListener('load',alignHeroControls);
 document.fonts?.ready.then(alignHeroControls);
 alignHeroControls();
}
let timer;
let slideBusy=false,heroSlideAnimations=[];
function cancelCarouselMovement(){heroSlideAnimations.forEach(animation=>animation.cancel())}
async function showSlide(delta){
 if(!heroImage||slides.length<2||slideBusy)return;
 slideBusy=true;
 const hero=heroImage.closest('.hero'),layers=[];
 try{
  const next=(current+delta+slides.length)%slides.length;
  const incoming=new Image();incoming.src=slides[next].src;await incoming.decode();
  if(window.matchMedia('(max-width:800px)').matches){
   let fading;
   if(!reducedMotion.matches&&!document.hidden&&heroImage.animate){
    const imageBox=heroImage.getBoundingClientRect(),heroBox=hero.getBoundingClientRect();
    fading=document.createElement('div');fading.className='hero-mobile-fade';fading.setAttribute('aria-hidden','true');
    Object.assign(fading.style,{left:`${imageBox.left-heroBox.left}px`,top:`${imageBox.top-heroBox.top}px`,width:`${imageBox.width}px`,height:`${imageBox.height}px`});
    const oldImage=heroImage.cloneNode();oldImage.removeAttribute('id');oldImage.alt='';fading.append(oldImage);hero.append(fading);layers.push(fading);
   }
   current=next;heroImage.src=slides[current].src;heroImage.alt=slides[current].alt;updateHeroPreviews();
   if(fading){
    heroSlideAnimations=[fading.animate([{opacity:1},{opacity:0}],{duration:300,easing:'ease-out',fill:'forwards'})];
    await heroSlideAnimations[0].finished.catch(()=>{});
   }
   return;
  }
  if(!reducedMotion.matches&&!document.hidden&&heroImage.animate){
   const imageBox=heroImage.getBoundingClientRect(),heroBox=hero.getBoundingClientRect();
   const step=parseFloat(getComputedStyle(hero).getPropertyValue('--carousel-step'))||imageBox.width*.15;
   function layer(src){
    const node=document.createElement('div');node.className='hero-carousel-layer';node.setAttribute('aria-hidden','true');
    Object.assign(node.style,{left:`${imageBox.left-heroBox.left}px`,top:`${imageBox.top-heroBox.top}px`,width:`${imageBox.width}px`,height:`${imageBox.height}px`});
    const img=document.createElement('img');img.src=src;img.alt='';img.style.objectPosition=getComputedStyle(heroImage).objectPosition;node.append(img);hero.append(node);layers.push(node);return node;
   }
   const outgoing=layer(heroImage.src),arriving=layer(slides[next].src);
   const direction=delta<0?-1:1;
   const options={duration:900,easing:'cubic-bezier(.4,0,.2,1)',fill:'both'};
   arriving.style.zIndex='6';
   hero.classList.add('is-carousel-moving');
   heroSlideAnimations=[
    outgoing.animate([
     {transform:'translateX(0) scale(1)',opacity:1,filter:'brightness(1)',zIndex:7},
     {zIndex:7,offset:.49},{zIndex:5,offset:.51},
     {transform:`translateX(${-direction*step}px) scale(.9)`,opacity:.5,filter:'brightness(1)',zIndex:5}
    ],options),
    arriving.animate([
     {transform:`translateX(${direction*step}px) scale(.9)`,opacity:.5,filter:'brightness(1)'},
     {transform:'translateX(0) scale(1)',opacity:1,filter:'brightness(1)'}
    ],options)
   ];
   await Promise.all(heroSlideAnimations.map(animation=>animation.finished.catch(()=>{})));
  }
  current=next;heroImage.src=slides[current].src;heroImage.alt=slides[current].alt;updateHeroPreviews();
 }catch{/* Keep the current slide if the next image cannot be loaded. */}
 finally{layers.forEach(node=>node.remove());hero?.classList.remove('is-carousel-moving');heroSlideAnimations=[];slideBusy=false}
}
window.addEventListener('resize',()=>{cancelCarouselMovement();requestAnimationFrame(alignHeroControls)});
reducedMotion.addEventListener('change',cancelCarouselMovement);
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelCarouselMovement()});
function scheduleSlide(){clearInterval(timer);if(heroImage&&slides.length>1&&!reducedMotion.matches&&!document.hidden&&!menuDialog?.open)timer=setInterval(()=>showSlide(1),8000)}
let heroSwipeStart;
heroImage?.addEventListener('pointerdown',event=>{
 if(!window.matchMedia('(max-width:800px)').matches||event.pointerType==='mouse'||!event.isPrimary)return;
 heroSwipeStart={id:event.pointerId,x:event.clientX,y:event.clientY};
 heroImage.setPointerCapture?.(event.pointerId);
});
heroImage?.addEventListener('pointerup',event=>{
 const start=heroSwipeStart;heroSwipeStart=null;
 if(!start||start.id!==event.pointerId||!window.matchMedia('(max-width:800px)').matches)return;
 const dx=event.clientX-start.x,dy=event.clientY-start.y;
 if(Math.abs(dx)>=40&&Math.abs(dx)>Math.abs(dy)*1.3){showSlide(dx<0?1:-1);scheduleSlide()}
});
heroImage?.addEventListener('pointercancel',()=>{heroSwipeStart=null});
document.querySelector('#previous')?.addEventListener('click',()=>{showSlide(-1);scheduleSlide()});
document.querySelector('#next')?.addEventListener('click',()=>{showSlide(1);scheduleSlide()});
document.addEventListener('visibilitychange',scheduleSlide);
reducedMotion.addEventListener('change',scheduleSlide);
scheduleSlide();
const projects=Object.fromEntries(data.projects.map(p=>[p.id,p]));
const dialog=document.querySelector('#project-dialog');document.querySelectorAll('[data-project]').forEach(button=>button.addEventListener('click',()=>{const project=projects[button.dataset.project];document.querySelector('#dialog-title').textContent=project.title;document.querySelector('#dialog-title').hidden=!project.title.trim();if(project.title.trim()){dialog.setAttribute('aria-labelledby','dialog-title');dialog.removeAttribute('aria-label')}else{dialog.removeAttribute('aria-labelledby');dialog.setAttribute('aria-label','Projectfoto’s')}document.querySelector('#dialog-title').style.cssText=project.displayStyles?.title||'';const category=document.querySelector('#dialog-category');category.textContent=project.category;category.hidden=!project.category.trim();category.style.cssText=project.displayStyles?.category||'';document.querySelector('#project-description').textContent=project.description;document.querySelector('#project-description').style.cssText='white-space:pre-line;'+(project.displayStyles?.description||'');const container=document.querySelector('#project-images');container.replaceChildren(...project.images.map((name,i)=>{const img=document.createElement('img');img.src=name.src;img.alt=name.alt;if(!(name.columnTitle??'').trim()&&!(name.columnText??'').trim())return img;const row=document.createElement('div');row.className='project-photo-row';const copy=document.createElement('div');copy.className='project-photo-copy';const heading=document.createElement('h3');heading.textContent=name.columnTitle??'';heading.hidden=!(name.columnTitle??'').trim();const text=document.createElement('p');text.textContent=name.columnText??'';text.style.cssText='white-space:pre-line;'+(name.columnCss||'');text.hidden=!(name.columnText??'').trim();copy.append(heading,text);row.append(img,copy);const size=()=>{if(img.naturalWidth&&img.naturalHeight)row.style.aspectRatio=img.naturalWidth+'/'+img.naturalHeight};img.addEventListener('load',size,{once:true});size();return row}));const disclaimer=document.querySelector('#project-disclaimer');disclaimer.textContent=project.disclaimer??'';disclaimer.hidden=!(project.disclaimer??'').trim();disclaimer.style.cssText='white-space:pre-line;'+(project.displayStyles?.disclaimer||'');dialog.showModal()}));
document.querySelector('#close-dialog').addEventListener('click',()=>dialog.close());dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
const contactForm=document.querySelector('#contact-form');
if(contactForm){
 const button=contactForm.querySelector('button[type="submit"]');
 const label=button.querySelector('.send-label');
 const note=contactForm.querySelector('.form-note');
 const status=document.createElement('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');contactForm.append(status);
 fetch('/api/contact',{cache:'no-store'}).then(r=>r.json()).then(data=>{if(data.active){button.disabled=false;label.textContent=button.dataset.label??'Versturen';note.replaceChildren(contactForm.querySelector('#contact-form-note-active').content.cloneNode(true))}}).catch(()=>{});
 contactForm.addEventListener('submit',async event=>{
  event.preventDefault();if(button.disabled||!contactForm.reportValidity())return;
  const fields=new FormData(contactForm);button.disabled=true;label.textContent='Bezig met versturen…';status.textContent='';
  try{
   const response=await fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:fields.get('name'),email:fields.get('email'),message:fields.get('message'),website:fields.get('website')||''})});
   const data=await response.json();if(!response.ok)throw new Error(data.error||'Versturen is niet gelukt. Probeer het later opnieuw.');
   status.textContent='Bedankt! Je bericht is verstuurd.';contactForm.reset();
  }catch(error){status.textContent=error instanceof Error?error.message:'Versturen is niet gelukt. Je invoer blijft bewaard.'}
  finally{button.disabled=false;label.textContent=button.dataset.label??'Versturen'}
 });
}

// Discourage casual image saving, including images added to project dialogs.
// Publicly displayed images cannot be made impossible to copy.
document.addEventListener('contextmenu',event=>{
 if(event.target instanceof Element&&event.target.closest('img,.project,.shade,.portrait,#project-images'))event.preventDefault();
});
document.addEventListener('dragstart',event=>{
 if(event.target instanceof Element&&event.target.closest('img'))event.preventDefault();
});

// Keep the first form label level with the contact heading, including custom typography.
(() => {
 const form=document.querySelector('#contact-form');
 const heading=document.querySelector('#contact h2');
 if(!form||!heading)return;
 const align=()=>{
  const gap=window.matchMedia('(min-width:801px)').matches?Math.max(0,heading.getBoundingClientRect().top-form.getBoundingClientRect().top):0;
  form.style.paddingTop=gap+'px';
 };
 align();
 window.addEventListener('resize',align,{passive:true});
 if(document.fonts)document.fonts.ready.then(align);
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(align).observe(heading);
})();

// A slim, draggable scrollbar for the page and opened projects.
(() => {
 const track=document.createElement('div'),thumb=document.createElement('div');
 track.className='left-scrollbar';thumb.className='left-scrollbar-thumb';track.append(thumb);
 track.tabIndex=0;track.setAttribute('role','scrollbar');track.setAttribute('aria-label','Pagina scrollen');track.setAttribute('aria-orientation','vertical');track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');
 let surface,travel=0,max=0,drag=null;
 function update(){
  surface=document.querySelector('dialog[open]')||document.scrollingElement;
  const parent=surface.tagName==='DIALOG'?surface:document.body;
  if(track.parentNode!==parent)parent.append(track);
  const height=window.innerHeight;max=Math.max(0,surface.scrollHeight-surface.clientHeight);
  track.hidden=max<1;
  const size=Math.min(height,Math.max(48,height*surface.clientHeight/surface.scrollHeight));travel=height-size;
  thumb.style.height=size+'px';thumb.style.transform='translateY('+(max?surface.scrollTop/max*travel:0)+'px)';
  track.setAttribute('aria-valuenow',String(Math.round(max?surface.scrollTop/max*100:0)));
 }
 function move(y){if(travel>0)surface.scrollTo({top:Math.max(0,Math.min(max,y/travel*max)),behavior:'instant'});}
 track.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button!==0)return;update();if(max<=0)return;track.classList.add('is-dragging');if(e.target===thumb){drag={y:e.clientY,top:surface.scrollTop/max*travel}}else{const size=thumb.getBoundingClientRect().height;move(e.clientY-size/2);drag={y:e.clientY,top:surface.scrollTop/max*travel}}track.setPointerCapture(e.pointerId);e.preventDefault();});
 track.addEventListener('pointermove',e=>{if(drag){move(drag.top+e.clientY-drag.y);update()}});
 function stopDrag(){drag=null;track.classList.remove('is-dragging')}track.addEventListener('pointerup',stopDrag);track.addEventListener('pointercancel',stopDrag);track.addEventListener('lostpointercapture',stopDrag);
 track.addEventListener('keydown',e=>{let next=surface.scrollTop;const steps={ArrowDown:40,ArrowUp:-40,PageDown:surface.clientHeight*.9,PageUp:-surface.clientHeight*.9};if(e.key in steps)next+=steps[e.key];else if(e.key==='Home')next=0;else if(e.key==='End')next=max;else return;e.preventDefault();surface.scrollTop=next;});
 document.addEventListener('scroll',update,true);window.addEventListener('resize',update);window.addEventListener('load',update);document.addEventListener('load',update,true);document.addEventListener('toggle',update,true);document.addEventListener('close',update,true);
 const dialog=document.querySelector('#project-dialog');if(dialog)new MutationObserver(update).observe(dialog,{attributes:true,attributeFilter:['open']});
 new ResizeObserver(update).observe(document.body);update();
})();
