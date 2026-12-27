// Draws what a shared link shows in WhatsApp and the like: an image for every Bey in the library
// (<part>.<part>.<part>.jpg, with its name), and one for every blade colour (<blade>.jpg, with the site's name) for the
// combinations people make themselves. The Bey comes from the site's own 3D view, up close, over the band and the streaks
// in its own inks: the same picture as looks/box/bbx-share.jpg.
//
// Run it after adding Beys or changing the look, with the built site open at an address of this computer:
//   PLAYWRIGHT=<folder of playwright-core> node ui/share/draw.cjs http://localhost:4173/ [all]
// Only the missing images are drawn, unless "all" is asked for. ONLY=<pattern> keeps to the names that match, OUT=<folder>
// writes elsewhere, to try things. Never published (build-web.mjs copies the images only).
const fs=require('fs'),path=require('path')
const {chromium}=require(process.env.PLAYWRIGHT||'playwright-core')
const SITE=process.argv[2]||'http://localhost:4173/',ALL=process.argv[3]==='all',OUT=process.env.OUT||__dirname,ONLY=process.env.ONLY&&new RegExp(process.env.ONLY),W=3
const CSS=`#sheet{position:fixed;left:0;top:0;width:1200px;height:630px;overflow:hidden;z-index:999999;background:linear-gradient(115deg,#fdfdfe,#e3e7ee);color:#0c0e12}
#sheet>*{position:absolute}
#sheet *{transition:none!important;animation:none!important}
#sheet .box{inset:auto;left:-160px;top:-330px;width:1700px;height:1400px;z-index:0;background:none;transform:scale(1.15)}
#sheet .bar,#sheet .under{left:-80px;width:1400px;rotate:-15deg}
#sheet .bar{top:392px;height:150px;background:linear-gradient(90deg,#fff0 30%,#ffffff2e 52%,#fff0 74%),color-mix(in srgb,var(--beyBand) 88%,#838994)}
#sheet .under{top:542px;height:12px;translate:20px;background:#101216}
#sheet .paper{inset:0;background:url(/ui/box/grain.webp) 0 0/213px}
#sheet .words{left:58px;width:390px;font:italic 900 100px/.86 Archivo,sans-serif;font-stretch:62%;letter-spacing:-.02em;text-transform:uppercase}
#sheet .words span{display:block;width:max-content}
#sheet .words i{display:block;width:max-content;margin-top:.16em;font-size:.62em;color:#9a9fa8}
#sheet .brand{left:58px;font:900 1px/0 Archivo}`
async function compose(plain){
 const m=document.getElementById('model'),k=document.createElement('canvas');k.width=m.width;k.height=m.height
 const g=k.getContext('2d',{willReadFrequently:true});draw();g.drawImage(m,0,0)
 const d=g.getImageData(0,0,k.width,k.height).data;let x0=1e9,y0=1e9,x1=0,y1=0
 for(let y=0;y<k.height;y+=2)for(let x=0;x<k.width;x+=2)if(d[(y*k.width+x)*4+3]>60){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
 if(x1<=x0)return 'no Bey'
 const q=document.createElement('canvas');q.width=x1-x0+4;q.height=y1-y0+4;q.getContext('2d').drawImage(k,2-x0,2-y0)
 // As wide as the space beside the words, its middle always in the same place.
 const w=Math.min(740,690*q.width/q.height),h=w*q.height/q.width,sheet=document.getElementById('sheet')||document.body.appendChild(Object.assign(document.createElement('div'),{id:'sheet'}))
 const [mark,bbx,station]=[...document.querySelectorAll('header .logo svg')].filter(e=>!e.closest('#beyCharm')).map(e=>e.outerHTML)
 const small=`<div class="brand" style="top:46px;display:flex;align-items:center;gap:16px">${mark.replace('<svg','<svg style="width:66px;height:37px"')}<b style="font-size:34px">${bbx}</b><b style="font-size:34px;margin-left:-6px;opacity:.42">${station}</b></div>`
 const large=`<div class="brand" style="top:52px">${mark.replace('<svg','<svg style="display:block;width:150px;height:85px"')}<div style="margin-top:26px;font-size:112px">${bbx}</div><div style="margin-top:20px;font-size:74px;opacity:.42">${station}</div></div>`
 const esc=s=>s.replace(/[&<>]/g,c=>`&#${c.charCodeAt()};`),name=document.getElementById('titleId').textContent.trim(),spec=document.getElementById('specification').textContent.trim()
 // One word a line; short words share one when together they are no longer than the longest.
 const each=name.split(/\s+/),most=Math.max(...each.map(t=>t.length)),lines=each.reduce((a,t)=>{const last=a.at(-1);if(last&&(last+' '+t).length<=most)a[a.length-1]=last+' '+t;else a.push(t);return a},[])
 sheet.innerHTML=`<div class="box">${document.querySelector('body>.box .strokes').outerHTML}</div><i class="bar"></i><i class="under"></i><i class="paper"></i>${plain?large:small+`<div class="words" style="top:124px">${lines.map(t=>`<span>${esc(t)}</span>`).join('')}<i>${esc(spec)}</i></div>`}`
 const words=sheet.querySelector('.words')
 if(words){                                      // as large as the column and the room above the band allow
  await document.fonts.load('italic 900 100px Archivo',name+spec)
  // Measured again at the size it was given, until it holds: the build's code does not shrink all the way with the name.
  for(let n=0,now=100;n<8;n++){
   words.style.fontSize=now+'px';words.lastElementChild.style.fontSize=Math.max(50,now*.62)+'px';await new Promise(f=>setTimeout(f,40))
   const next=Math.min(121,now*376/Math.max(...[...words.children].map(e=>e.offsetWidth)),now*285/words.offsetHeight)
   if(n>1&&Math.abs(next-now)<1)break;now=next
  }
 }
 q.style.cssText=`position:absolute;width:${w}px;left:${822-w/2}px;top:${Math.min(-8,315-h/2)+Math.max(0,(640-h)/2)}px;filter:drop-shadow(0 26px 22px #0a0d1455)`;sheet.append(q)
 return true
}
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
 const bad=[];let done=0;const t0=Date.now()
 await Promise.all(Array.from({length:W},async(_,w)=>{const c=await b.newContext({viewport:{width:1700,height:1400},reducedMotion:'reduce'}),p=await c.newPage()
  p.on('pageerror',e=>bad.push(String(e).slice(0,100)))
  await p.addInitScript(()=>{localStorage.setItem('bbx.coach','1');localStorage.setItem('bbxTheme-box','light')})
  await p.goto(SITE);await p.waitForFunction(()=>document.getElementById('model')?.dataset.combo&&(document.querySelector('.lid.ready')||!document.getElementById('intro')),null,{timeout:20000});await p.waitForTimeout(300)
  await p.evaluate(()=>document.querySelector('.openCarton,#skipIntro,.lid button')?.click());await p.waitForTimeout(200);await p.keyboard.press('Enter');await p.waitForTimeout(3500)
  await p.evaluate(()=>document.body.classList.add('expanded'));await p.addStyleTag({content:CSS});await p.waitForTimeout(700)
  const jobs=await p.evaluate(()=>{const key=a=>a.find(k=>/^(BD|MB|MtB)_/.test(k)),full=sets.map(s=>({parts:s[2],name:s[2].join('.')}))
   const blades=[...retail.entries.keys()].filter(k=>/^(BD|MB|MtB)_/.test(k)).map(k=>{const s=sets.find(s=>key(s[2])===k);let parts=s?.[2]
    if(!parts){const like=sets.find(s=>base(key(s[2]))===base(k))||sets.find(s=>type(key(s[2]))===type(k));parts=like[2].map(x=>x===key(like[2])?k:x)}return {parts,name:k,plain:1}})
   return [full,blades]})
  const all=jobs.flat().filter(j=>(!ONLY||ONLY.test(j.name))&&(ALL||!fs.existsSync(path.join(OUT,j.name+'.jpg')))),press=await c.newPage()
  for(let i=w;i<all.length;i+=W){const j=all[i]
   const ok=await p.evaluate(async j=>{initial=sets.find(s=>s[2].join()===j.parts.join())||sets.find(s=>s[2][0]===j.parts[0])||initial;combo=j.parts.slice();editing=null;isolated=false;reset();camera(-.62,.3,1.25);show();menu();draw()
    const m=document.getElementById('model'),t=performance.now();while(performance.now()-t<6000){await new Promise(r=>setTimeout(r,40));if(m.dataset.combo===id)break}
    await new Promise(r=>setTimeout(r,450));return m.dataset.combo===id},j).catch(e=>String(e).slice(0,120))
   const made=ok===true?await p.evaluate(compose,!!j.plain).catch(e=>String(e).slice(0,160)):ok
   if(made!==true){bad.push(j.name+' '+made);continue}
   const png=(await p.screenshot({clip:{x:0,y:0,width:1200,height:630}})).toString('base64')
   const jpg=await press.evaluate(async png=>{const im=await createImageBitmap(await (await fetch('data:image/png;base64,'+png)).blob(),{resizeWidth:1000,resizeHeight:525,resizeQuality:'high'}),c=document.createElement('canvas');c.width=1000;c.height=525;c.getContext('2d').drawImage(im,0,0);return c.toDataURL('image/jpeg',.74).split(',')[1]},png)
   fs.writeFileSync(path.join(OUT,j.name+'.jpg'),Buffer.from(jpg,'base64'));done++}
 }))
 console.log('done',done,'in',Math.round((Date.now()-t0)/1000)+'s','bad',bad.slice(0,8),bad.length);await b.close()})()
