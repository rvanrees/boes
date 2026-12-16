import assert from 'node:assert/strict';
import { readableHtml } from '../lib/readable-html';
import { renderSite } from '../lib/render';
import { initialContent } from '../lib/content';
const sample='<!doctype html><html><head><script>const x="<tag>";\nrun(x);</script></head><body><div><a>BOES <span>ARCHITECTEN</span></a><p>A <b>bold</b> word<br>next</p><textarea>  input\n text </textarea><svg><path d="M0 0"/></svg></div></body></html>';
const formatted=readableHtml(sample);
assert.equal(formatted.replace(/>\s+</g,'><').trim(),sample);
for(const part of ['BOES <span>ARCHITECTEN</span>','<p>A <b>bold</b> word<br>next</p>','<textarea>  input\n text </textarea>','<script>const x="<tag>";\nrun(x);</script>'])assert(formatted.includes(part));
for(const furniture of [false,true]){
 const result=renderSite(initialContent,false,furniture);
 assert(result.split('\n').length>50);
 assert(!result.includes('{{'));
 const data=result.match(/<script id="site-data" type="application\/json">([^]*?)<\/script>/)![1];
 assert(Array.isArray(JSON.parse(data).projects));
 assert(result.includes('  <head>'));
}
console.log('PASS: readable source, preserved inline/raw whitespace, valid project JSON and both public pages.');
