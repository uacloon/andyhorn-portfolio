import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, stat, mkdir } from 'node:fs/promises';
import { join, extname, resolve } from 'node:path';
import { chromium, webkit } from '@playwright/test';
const root=resolve('dist');
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.mp4':'video/mp4','.xml':'application/xml'};
const server=createServer(async(req,res)=>{
 try{
  const p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  let full=resolve(root,'.'+p);if(!full.startsWith(root+'\\')&&!full.startsWith(root+'/')&&full!==root)throw Error('outside');
  if((await stat(full)).isDirectory())full=join(full,'index.html');
  const data=await readFile(full);
  res.writeHead(200,{'Content-Type':types[extname(full)]||'application/octet-stream','Content-Length':data.length});res.end(data);
 }catch{res.writeHead(404);res.end('not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port;
const locales=[['','en'],['ru/','ru'],['me/','cnr'],['uk/','uk'],['de/','de']];
await mkdir('test-results/collaboration',{recursive:true});
try{
 for(const [name,engine] of [['Chromium',chromium],['WebKit',webkit]]){
  const browser=await engine.launch();
  try{for(const [prefix,lang] of locales.filter(([,lang])=>!process.env.COLLAB_TEST_LOCALE||lang===process.env.COLLAB_TEST_LOCALE)){
   for(const width of [320,390,768,1440]){
    const page=await browser.newPage({viewport:{width,height:844},reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
    await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.request().url().startsWith('https://www.youtube-nocookie.com/embed/')?r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><title>Test embed</title>'}):r.abort());
    const path='/'+prefix+'collaboration/';
    assert.equal((await page.goto(url+path)).status(),200);
    assert.equal(await page.locator('html').getAttribute('lang'),lang);
    assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),'https://andyhorn.me'+path);
    assert.equal(await page.locator('link[rel=alternate]').count(),6);
    assert.equal(await page.locator('h1').count(),1);
    assert(await page.locator('h1').isVisible());
    assert.equal(await page.locator('.collab-services article').count(),3);
    assert.equal(await page.locator('.collab-review').count(),4);
    assert.equal(await page.locator('.collab-review-stars').count(),4);
    assert.equal(await page.locator('.collab-proof-strip strong').allTextContents().then(a=>a.join('|')),'10+|73|47|100%');
    assert.equal(await page.locator('.collab-rating strong').textContent(),'4.99 / 5');
    assert.equal(await page.locator('.collab-showreel').count(),0);
    assert.equal(await page.locator('#work .collab-case').count(),2);
    assert.equal(await page.locator('#work .collab-digital').count(),2);
    assert.deepEqual(await page.locator('.collab-demo-links iframe').evaluateAll(els=>els.map(e=>e.getAttribute('src'))),['https://www.youtube-nocookie.com/embed/6zYmD7kdd5s','https://www.youtube-nocookie.com/embed/HdMlgAPcyjs']);
    assert.equal(await page.locator('.collab-demo-links iframe[loading=lazy][allowfullscreen]').count(),2);
    assert(await page.locator('.collab-demo-links iframe').evaluateAll(els=>els.every(e=>Math.abs(e.getBoundingClientRect().width/e.getBoundingClientRect().height-16/9)<.01)));
    assert(await page.locator('.collab-demo-links iframe').evaluateAll(els=>els.every(e=>{const r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect();return r.width<=416.5&&r.left>=Math.max(0,p.left)-1&&r.right<=Math.min(innerWidth,p.right)+1})));
    assert(await page.locator('.collab-demo-links').isVisible());
    assert(await page.locator('#work .collab-case-brand').isVisible());
    assert.equal(await page.locator('.collab-gift, img[src*=essence-gift-certificate]').count(),0);
    assert.equal(await page.locator('.collab-brand-grid figure').count(),4);
    assert.deepEqual(await page.locator('.collab-brand-grid img').evaluateAll(els=>els.map(e=>e.getAttribute('src'))),['/collaboration/media/concept-delina.webp','/collaboration/media/concept-althair.webp','/collaboration/media/concept-apple-brandy.webp','/collaboration/media/composite-oud-wood.webp']);
    assert.equal(await page.locator('.collab-photo-grid figure').count(),4);
    assert.equal(await page.locator('.collab-gallery-heading').count(),2);
    assert.equal(await page.locator('video.collab-film-video[controls][playsinline][preload=none]:not([autoplay])').count(),1);
    assert.equal(await page.locator('.collab-film-video source').getAttribute('src'),'/collaboration/media/aldebaran.mp4');
    assert.equal(await page.locator('.collab-film-video').getAttribute('poster'),'/collaboration/media/aldebaran-poster.webp');
    assert.equal(await page.locator('a[href*="drive.google.com"]').count(),0);
    assert(await page.locator('.collab-film-video').evaluate(e=>Math.abs(e.getBoundingClientRect().width/e.getBoundingClientRect().height-9/16)<.01));
    assert(await page.locator('.collab-film-video').evaluate(e=>{const r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect();return r.width<=216.5&&r.height<=innerHeight*.54+1&&r.left>=p.left-1&&r.right<=Math.min(innerWidth,p.right)+1}));
    assert.deepEqual(await page.locator('.collab-photo-grid img').evaluateAll(els=>els.map(e=>e.getAttribute('src'))),['/collaboration/media/photo-blue-talisman.webp','/collaboration/media/photo-eladaria.webp','/collaboration/media/photo-ganymede.webp','/collaboration/media/photo-molecule-02.webp']);
    for(const img of await page.locator('main img').all()){
      await img.scrollIntoViewIfNeeded();
      await img.evaluate(async e=>{for(let i=0;i<60;i++){if(e.complete&&e.naturalWidth>0)return;await new Promise(r=>setTimeout(r,50));}throw Error("Image not loaded: "+e.src);});
      assert(await img.evaluate(e=>e.naturalWidth>0&&e.naturalHeight>0));
    }
    const mosaic=await page.locator('.collab-mosaic').evaluate(e=>{const [left,top,bottom]=e.querySelectorAll('figure');const rect=x=>x.getBoundingClientRect();const l=rect(left),t=rect(top),b=rect(bottom),m=rect(e);return{left:l.width,right:t.width,gapX:t.left-l.right,gapY:b.top-t.bottom,ratio:m.width/m.height,topRatio:t.width/t.height,bottomRatio:b.width/b.height,topNative:top.querySelector('img').naturalWidth/top.querySelector('img').naturalHeight,bottomNative:bottom.querySelector('img').naturalWidth/bottom.querySelector('img').naturalHeight,leftBottom:Math.abs(l.bottom-b.bottom)}});
    assert(mosaic.right>mosaic.left&&mosaic.gapX<=6&&mosaic.gapY<=6&&Math.abs(mosaic.gapX-mosaic.gapY)<=1&&Math.abs(mosaic.topRatio-mosaic.topNative)<.02&&Math.abs(mosaic.bottomRatio-mosaic.bottomNative)<.02&&mosaic.leftBottom<=1&&mosaic.ratio>=1&&mosaic.ratio<=1.35,JSON.stringify({name,lang,width,mosaic}));
    const actogramArt=await page.locator('.collab-digital-art--actogram img').evaluate(e=>({w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height,parentW:e.parentElement.getBoundingClientRect().width,parentH:e.parentElement.getBoundingClientRect().height,natural:e.naturalWidth/e.naturalHeight}));
    assert(Math.abs(actogramArt.w-actogramArt.parentW)<=1&&Math.abs(actogramArt.h-actogramArt.parentH)<=1&&Math.abs(actogramArt.w/actogramArt.h-actogramArt.natural)<.01,JSON.stringify({name,lang,width,actogramArt}));
    await page.evaluate(()=>window.scrollTo(0,0));
    const overflow=await page.evaluate(()=>({wide:document.documentElement.scrollWidth-innerWidth,els:[...document.querySelectorAll('main *,header *,footer *')].filter(e=>e.getBoundingClientRect().right>innerWidth+1||e.getBoundingClientRect().left<-1).filter(e=>getComputedStyle(e).position!=='absolute').slice(0,6).map(e=>e.className||e.tagName)}));
    assert(overflow.wide<=1,JSON.stringify({name,lang,width,overflow}));
    assert.equal(await page.locator('.site-language a').count(),5);
    await page.locator('.site-language summary').click();assert(await page.locator('.site-language ul').isVisible());await page.locator('.site-language summary').click();
    const email=await page.locator('.collab-email').getAttribute('href');assert(email.startsWith('mailto:andyhorn.me@gmail.com?subject='));
    assert(!email.includes('Automation%20project'));
    const contact=page.locator('.collab-contact-card .collab-button');
    assert.equal(await contact.getAttribute('href'),email);
    await contact.scrollIntoViewIfNeeded();
    const dims=await contact.evaluate(e=>({w:e.getBoundingClientRect().width,h:e.getBoundingClientRect().height,container:e.parentElement.getBoundingClientRect().width,bg:getComputedStyle(e).backgroundColor,radius:parseFloat(getComputedStyle(e).borderRadius)}));
    assert(dims.h>=44&&dims.w<=dims.container&&dims.bg==='rgba(0, 0, 0, 0)'&&dims.radius>=20,JSON.stringify({name,lang,width,dims}));
    assert.equal(await page.locator('.collab-footer-inner').count(),1);
    assert(await page.locator('.collab-footer-identity .brand').isVisible());
    assert(await page.locator('.collab-footer-home').isVisible());
    assert.equal(await page.locator('.collab-footer-home').getAttribute('href'),'/'+prefix);
    if(lang==='ru'&&(width===390||width===1440)&&name==='Chromium'){
      await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
      await page.screenshot({path:'test-results/collaboration/footer-'+width+'.png'});
    }
    await page.evaluate(()=>window.scrollTo(0,0));
    assert.equal(errors.length,0,errors.join('\n'));
    if(lang==='ru'&&(width===390||width===1440)&&name==='Chromium'){
     await page.screenshot({path:'test-results/collaboration/hero-'+width+'.png'});
     await page.screenshot({path:'test-results/collaboration/full-'+width+'.png',fullPage:true});
    }
    await page.goto(url+'/'+prefix);assert(await page.locator('header nav a[href$="collaboration/"]').isVisible());
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),JSON.stringify({home:lang,width,name}));
    await page.close();console.log(name,lang,width,'PASS');
   }
  }}finally{await browser.close()}
 }
}finally{await new Promise(r=>server.close(r))}
