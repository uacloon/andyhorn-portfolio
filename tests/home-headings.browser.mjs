import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, stat, mkdir } from 'node:fs/promises';
import { join, extname, resolve, sep } from 'node:path';
import { chromium, webkit } from '@playwright/test';
const root=resolve('dist');
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{
  try {
    const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    let full=resolve(root,'.'+path);
    if(full!==root&&!full.startsWith(root+sep))throw Error('outside');
    if((await stat(full)).isDirectory())full=join(full,'index.html');
    const data=await readFile(full);
    res.writeHead(200,{'Content-Type':types[extname(full)]||'application/octet-stream'});res.end(data);
  } catch {res.writeHead(404);res.end('not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port;
await mkdir('test-results/home-headings',{recursive:true});
try{
  for(const [name,engine] of [['Chromium',chromium],['WebKit',webkit]]){
    const browser=await engine.launch();
    try{
      for(const prefix of ['','ru/','me/','uk/','de/']){
        for(const width of [320,390,768,1440,...(prefix==='ru/'?[1498]:[])]){
          const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});
          await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.request().url().startsWith('https://www.youtube-nocookie.com/embed/')?r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>Test embed</title>'}):r.abort());
          assert.equal((await page.goto(url+'/'+prefix)).status(),200);
          const result=await page.evaluate(()=>{
            const heading=document.querySelector('.approach h2');
            const node=heading.firstChild;
            const words=[...node.textContent.matchAll(/\S+/g)].map(m=>{
              const range=document.createRange();range.setStart(node,m.index);range.setEnd(node,m.index+m[0].length);
              return {word:m[0],lines:range.getClientRects().length};
            });
            return {words,hyphens:[...document.querySelectorAll('main h1, main h2, main h3')].map(h=>getComputedStyle(h).hyphens),overflow:document.documentElement.scrollWidth-innerWidth};
          });
          assert(result.hyphens.every(v=>v==='none'),JSON.stringify({name,prefix,width,result}));
          assert(result.words.every(w=>w.lines===1),JSON.stringify({name,prefix,width,result}));
          assert(result.overflow<=1,JSON.stringify({name,prefix,width,result}));
          if(prefix==='ru/'&&[390,1498].includes(width)&&name==='Chromium')await page.locator('.approach').screenshot({path:'test-results/home-headings/ru-'+width+'.png'});
          assert.equal((await page.goto(url+'/'+prefix+'products/actogram/')).status(),200);
          assert.deepEqual(await page.locator('.actogram-video-grid iframe').evaluateAll(els=>els.map(e=>e.getAttribute('src'))),['https://www.youtube-nocookie.com/embed/6zYmD7kdd5s','https://www.youtube-nocookie.com/embed/HdMlgAPcyjs']);
          assert.equal(await page.locator('.actogram-video-grid iframe[loading=lazy][allowfullscreen]').count(),2);
          assert(await page.locator('.actogram-video-grid iframe').evaluateAll(els=>els.every(e=>Math.abs(e.getBoundingClientRect().width/e.getBoundingClientRect().height-16/9)<.01)));
    assert(await page.locator('.actogram-video-grid iframe').evaluateAll(els=>els.every(e=>{const r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect();return r.width<=416.5&&r.left>=Math.max(0,p.left)-1&&r.right<=Math.min(innerWidth,p.right)+1})));
          assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),JSON.stringify({product:prefix,name,width}));
          assert.equal(await page.locator('iframe').count(),2);
          await page.close();console.log(name,prefix||'en',width,'PASS');
        }
      }
    }finally{await browser.close()}
  }
}finally{await new Promise(r=>server.close(r))}
