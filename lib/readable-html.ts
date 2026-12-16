// Indent structural HTML while preserving whitespace inside text and raw content.
// In particular, brand spans, form controls, SVGs and scripts stay byte-for-byte intact.
export function readableHtml(html:string):string {
 const tokens=html.match(/<!--[^]*?-->|<(script|style|pre|textarea)\b[^>]*>[^]*?<\/\1\s*>|<![^>]*>|<\/?[a-z][^>]*>|[^<]+|</gi)??[];
 const inline=new Set(['a','button','p','h1','h2','h3','h4','h5','h6','summary','span','label','address','svg','title','code']);
 const voids=new Set(['area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr']);
 const stack:string[]=[];const lines:string[]=[];let held='';let protectedTag='';let protectedDepth=0;
 const line=(value:string)=>lines.push('  '.repeat(stack.length)+value);
 for(const token of tokens){
  const match=token.match(/^<(\/)?([a-z][\w:-]*)\b/i);const tag=match?.[2].toLowerCase();const closing=!!match?.[1];
  if(protectedTag){held+=token;if(tag===protectedTag){if(closing)protectedDepth--;else if(!voids.has(tag!))protectedDepth++;}if(protectedDepth===0){line(held);held='';protectedTag='';}continue;}
  if(!tag){if(token.trim())line(token);continue;}
  if(closing){if(stack.at(-1)===tag)stack.pop();line(token);continue;}
  if(inline.has(tag)){protectedTag=tag;protectedDepth=1;held=token;continue;}
  line(token);
  if(!voids.has(tag)&&!/^<(script|style|pre|textarea)\b/i.test(token)&&!token.endsWith('/>'))stack.push(tag);
 }
 if(held)line(held);
 return lines.join('\n')+'\n';
}
