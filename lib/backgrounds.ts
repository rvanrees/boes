import { z } from 'zod';
import { rgbSchema } from './typography';
export const backgroundSchema=z.object({vision:rgbSchema,projects:rgbSchema,process:rgbSchema,bureau:rgbSchema,contact:rgbSchema,footer:rgbSchema,menu:rgbSchema,projectDialog:rgbSchema,furniture:rgbSchema}).partial().strict();
export type Backgrounds=z.infer<typeof backgroundSchema>;
export const backgroundFields: {key:keyof Backgrounds;label:string;selector:string;original:z.infer<typeof rgbSchema>}[]=[
 {key:'vision',label:'01 · Visie',selector:'.vision',original:{r:250,g:250,b:248}},
 {key:'projects',label:'02 · Projecten — vlak achter de titel',selector:'.projects',original:{r:238,g:239,b:235}},
 {key:'process',label:'03 · Werkwijze',selector:'.process',original:{r:250,g:250,b:248}},
 {key:'bureau',label:'04 · Bureau — tekstvlak',selector:'.bureau',original:{r:233,g:235,b:230}},
 {key:'contact',label:'05 · Contact',selector:'.contact',original:{r:34,g:42,b:36}},
 {key:'footer',label:'Onderste balk',selector:'footer',original:{r:250,g:250,b:248}},
 {key:'projectDialog',label:'Geopend projectvenster',selector:'#project-dialog',original:{r:250,g:250,b:248}},
 {key:'furniture',label:'Meubelpagina',selector:'.furniture-page main',original:{r:250,g:250,b:248}},
];
export function backgroundCss(colors?:Backgrounds){return backgroundFields.map(field=>{const color=colors?.[field.key];return color?`${field.selector}{background-color:rgb(${color.r}, ${color.g}, ${color.b})}`:''}).join('');}
