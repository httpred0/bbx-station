// Draws what a shared link shows in WhatsApp and the like: an image for every Bey in the library
// (<part>.<part>.<part>.jpg), and one for every blade colour (<blade>.jpg: seen from above, with no build written on it)
// for the combinations people make themselves. The site itself draws them, with its working controls put away.
//
// Run it after adding Beys or changing how the stage looks, with the built site open at an address of this computer:
//   PLAYWRIGHT=<folder of playwright-core> node ui/share/draw.cjs http://localhost:4173/ [all]
// Only the missing images are drawn, unless "all" is asked for. Never published (build-web.mjs copies the images only).
const fs=require('fs'),path=require('path')
const {chromium}=require(process.env.PLAYWRIGHT||'playwright-core')
const SITE=process.argv[2]||'http://localhost:4173/',ALL=process.argv[3]==='all',W=4
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
 const bad=[];let done=0;const t0=Date.now()
 await Promise.all(Array.from({length:W},async(_,w)=>{const c=await b.newContext({viewport:{width:1600,height:840},reducedMotion:'reduce'}),p=await c.newPage()
  p.on('pageerror',e=>bad.push(String(e).slice(0,100)))
  await p.addInitScript(()=>{localStorage.setItem('bbx.coach','1');localStorage.setItem('bbxTheme-box','light')})
  await p.goto(SITE);await p.waitForFunction(()=>document.getElementById('model')?.dataset.combo&&(document.querySelector('.lid.ready')||!document.getElementById('intro')),null,{timeout:12000});await p.waitForTimeout(300)
  await p.evaluate(()=>document.querySelector('.openCarton,#skipIntro,.lid button')?.click());await p.waitForTimeout(200);await p.keyboard.press('Enter');await p.waitForTimeout(3500)
  await p.evaluate(()=>document.body.classList.add('expanded'))
  await p.addStyleTag({content:'.controls,.viewerActions,#loadout,header .panelSwitch,#note,#toast,#blader,#coach,#beyCharm,.charmRule,.box .hole{display:none!important}header .logo{transform:scale(1.75);transform-origin:0 0;margin-top:10px;margin-left:14px}.caption{transform:scale(1.12);transform-origin:50% 0}body.plain .caption,body.plain .bandIn{visibility:hidden}'})
  await p.mouse.move(1500,20);await p.waitForTimeout(700)
  const jobs=await p.evaluate(()=>{const key=a=>a.find(k=>/^(BD|MB|MtB)_/.test(k)),full=sets.map(s=>({parts:s[2],name:s[2].join('.')}))
   const blades=[...retail.entries.keys()].filter(k=>/^(BD|MB|MtB)_/.test(k)).map(k=>{const s=sets.find(s=>key(s[2])===k);let parts=s?.[2]
    if(!parts){const like=sets.find(s=>base(key(s[2]))===base(k))||sets.find(s=>type(key(s[2]))===type(k));parts=like[2].map(x=>x===key(like[2])?k:x)}return {parts,name:k,top:1}})
   return [full,blades]})
  const all=jobs.flat().filter(j=>ALL||!fs.existsSync(path.join(__dirname,j.name+'.jpg'))),press=await c.newPage()
  for(let i=w;i<all.length;i+=W){const j=all[i]
   const ok=await p.evaluate(async j=>{document.body.classList.toggle('plain',!!j.top)
    initial=sets.find(s=>s[2].join()===j.parts.join())||sets.find(s=>s[2][0]===j.parts[0])||initial;combo=j.parts.slice();editing=null;isolated=false;reset();if(j.top)x=-1.22;show();menu();draw()
    const m=document.getElementById('model'),t=performance.now();while(performance.now()-t<6000){await new Promise(r=>setTimeout(r,40));if(m.dataset.combo===id)break}
    await new Promise(r=>setTimeout(r,300));return m.dataset.combo===id},j).catch(e=>String(e).slice(0,120))
   if(ok!==true){bad.push(j.name+' '+ok);continue}
   const png=(await p.screenshot()).toString('base64')
   const jpg=await press.evaluate(async png=>{const im=await createImageBitmap(await (await fetch('data:image/png;base64,'+png)).blob(),{resizeWidth:1000,resizeHeight:525,resizeQuality:'high'}),c=document.createElement('canvas');c.width=1000;c.height=525;c.getContext('2d').drawImage(im,0,0);return c.toDataURL('image/jpeg',.74).split(',')[1]},png)
   fs.writeFileSync(path.join(__dirname,j.name+'.jpg'),Buffer.from(jpg,'base64'));done++}
 }))
 console.log('done',done,'in',Math.round((Date.now()-t0)/1000)+'s','bad',bad.slice(0,8),bad.length);await b.close()})()
