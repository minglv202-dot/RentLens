const { chromium } = require('playwright-core');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const root='https://minglv202-dot.github.io/RentLens/';
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
 try {
 for(const width of [320,375,430,768,1280]){
  const page=await browser.newPage({viewport:{width,height:760},hasTouch:true,locale:'en-US'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  let hits=0;
  await page.route('**/*',route=>{
    const url=route.request().url();
    if(url.startsWith('https://hits.sh/')){
      hits++;
      return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="100" height="20"/>'});
    }
    if(url.startsWith('https://api.github.com/')) return route.fulfill({json:[]});
    if(!url.startsWith(root)) return route.abort();
    const file=url.slice(root.length).split('?')[0]||'index.html';
    if(!/^[a-z0-9.-]+$/.test(file)||!fs.existsSync(file)) return route.abort();
    return route.fulfill({path:file});
  });
  page.setDefaultTimeout(4500);
  await page.goto(root);
  await page.waitForSelector('.card');
  async function check(stage){
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    assert.ok(overflow<=1,width+' '+stage+' overflow '+overflow);
    assert.deepEqual(errors,[]);
  }
  for(const lang of ['en','zh']){
    await check(lang);
    if(width<=680)await page.tap('#toggleFilters');
    await page.selectOption('#provider','KU Leuven');
    await check('filters');
    assert.ok(await page.locator('.card').count()>=2);
    if(width<=680)await page.tap('#toggleFilters');
    await page.locator('[data-action=details]').first().tap();
    await check('details');
    await page.tap('#closeDialog');
    for(let i=0;i<2;i++)await page.locator('[data-action=compare]').nth(i).tap();
    await check('selection');
    await page.tap('#openCompare');
    await page.waitForSelector('table');
    await check('compare');
    await page.tap('#closeDialog');
    await page.tap('#clearCompare');
    await page.tap('#add');
    await check('form');
    await page.tap('#closeDialog');
    await page.tap('#language');
  }
  assert.equal(hits,1);
  console.log('PASS',width,'English + Chinese, 1 PV');
  await page.close();
 }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
