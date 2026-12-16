import { z } from 'zod';
import { backgroundSchema } from './backgrounds';
import initial from './initial-content.json';
import fields from './text-fields.json';
import { typographySchema } from './typography';
export const imageSchema = z.object({src:z.string().regex(/^\/(?:assets\/image\d+\.webp|media\/[0-9a-f-]{36})$/),alt:z.string().max(500)}).strict();
export const projectImageSchema=imageSchema.extend({columnTitle:z.string().max(300).optional(),columnText:z.string().max(15000).optional(),columnStyle:typographySchema.optional()});
export const projectSchema = z.object({id:z.string().regex(/^[a-z0-9-]{1,80}$/),isFurniture:z.boolean().optional(),styles:z.object({title:typographySchema.optional(),category:typographySchema.optional(),description:typographySchema.optional(),disclaimer:typographySchema.optional()}).strict().optional(),title:z.string().trim().max(200),location:z.string().trim().max(200).optional(),projectType:z.string().trim().max(200).optional(),category:z.string().max(200),description:z.string().max(15000),disclaimer:z.string().max(5000).optional(),images:z.array(projectImageSchema).max(40)}).strict();
export const phaseSchema=z.object({id:z.string().regex(/^[a-z0-9-]{1,80}$/),title:z.string().max(15000),text:z.string().max(15000),titleStyle:typographySchema.optional(),textStyle:typographySchema.optional()}).strict();
export type Phase=z.infer<typeof phaseSchema>;
export const brandingSchema=z.object({offsetX:z.number().int().min(-200).max(200).optional(),offsetY:z.number().int().min(-200).max(200).optional(),mode:z.enum(['text','image']),text:z.string().trim().min(1).max(200),style:typographySchema.optional(),image:imageSchema.optional(),width:z.number().int().min(20).max(800),height:z.number().int().min(20).max(400),preserveRatio:z.boolean()}).strict().superRefine((v,ctx)=>{if(v.mode==='image'&&!v.image)ctx.addIssue({code:'custom',message:'Upload eerst een logo of kies Tekst.'})});
export type Branding=z.infer<typeof brandingSchema>;
export const defaultBranding:Branding={mode:'text',text:'BOES ARCHITECTEN',width:240,height:60,preserveRatio:true};
export const contentSchema=z.object({homeTitleVisible:z.boolean().optional(),footerBranding:brandingSchema.optional(),furnitureLogoSize:z.object({width:z.number().int().min(20).max(800),height:z.number().int().min(20).max(400),preserveRatio:z.boolean()}).strict().optional(),furnitureLogoPosition:z.object({x:z.number().int().min(-200).max(200),y:z.number().int().min(-200).max(200)}).strict().optional(),furnitureLogo:imageSchema.optional(),branding:brandingSchema.optional(),favicon:imageSchema.optional(),backgrounds:backgroundSchema.optional(),phases:z.array(phaseSchema).max(50).optional(),texts:z.record(z.string().max(15000)),textStyles:z.record(typographySchema).optional(),projects:z.array(projectSchema).max(150),homeImages:z.array(imageSchema).min(1,'Kies minimaal één startfoto.').max(30),portrait:imageSchema}).strict().superRefine((c,ctx)=>{
 if(c.phases&&new Set(c.phases.map(p=>p.id)).size!==c.phases.length)ctx.addIssue({code:'custom',message:'Fases moeten unieke kenmerken hebben.'});
 const keys=new Set(fields.map(f=>f.key));
 for(const k of Object.keys(c.textStyles??{}))if(!keys.has(k))ctx.addIssue({code:'custom',message:'Onbekende tekstopmaak: '+k});
 for(const k of keys)if(!k.startsWith('contact_form_')&&!['furniture_label','furniture_title','furniture_empty'].includes(k)&&typeof c.texts[k]!=='string')ctx.addIssue({code:'custom',message:'Een tekstveld ontbreekt: '+k});
 for(const k of Object.keys(c.texts))if(!keys.has(k))ctx.addIssue({code:'custom',message:'Onbekend tekstveld: '+k});
 if(!z.string().email().max(254).safeParse(c.texts.contact_email).success)ctx.addIssue({code:'custom',message:'Vul een geldig contact-e-mailadres in.'});
 if(new Set(c.projects.map(p=>p.id)).size!==c.projects.length)ctx.addIssue({code:'custom',message:'Projecten moeten unieke kenmerken hebben.'});
});
export type Content=z.infer<typeof contentSchema>;
export type Photo=z.infer<typeof projectImageSchema>;
export type Project=z.infer<typeof projectSchema>;
export const initialContent:Content=initial;
export const textFields=fields;
export const imageSources=(c:Content)=>[...(c.footerBranding?.image?[c.footerBranding.image]:[]),...(c.furnitureLogo?[c.furnitureLogo]:[]),...(c.branding?.image?[c.branding.image]:[]),...(c.favicon?[c.favicon]:[]),...c.homeImages,c.portrait,...c.projects.flatMap(p=>p.images)].map(i=>i.src);
export function validatePublish(c:Content){if(c.projects.some(p=>!p.images.length))throw new Error('Voeg aan elk project minimaal één foto toe voordat je publiceert.');if(c.homeTitleVisible&&!c.texts.home_title.trim())throw new Error('Vul een titel voor de startpagina in.');}

export function getPhases(c:Content):Phase[]{return c.phases??Array.from({length:7},(_,i)=>({id:'phase-'+(i+1),title:c.texts['step_'+(i+1)+'_title'],text:c.texts['step_'+(i+1)+'_text'],titleStyle:c.textStyles?.['step_'+(i+1)+'_title'],textStyle:c.textStyles?.['step_'+(i+1)+'_text']}));}
