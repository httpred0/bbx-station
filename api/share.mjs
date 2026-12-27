// The preview of a shared link (/bey/… and /deck/…, written by ui/transfer.js). WhatsApp and the like read only a page's
// tags and run none of its scripts, so this answers with the site's own page with the tags of that Bey in place of the
// general ones. The page itself still reads the Bey from the address; nothing is stored here.
// vercel.json sends /bey/* and /deck/* here with ?kind= and ?beys=. Images: ui/share (drawn by ui/share/draw.cjs).
const SITE='https://bbx-station.vercel.app'
const esc=t=>t.replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';')
const text=(t,most)=>(typeof t==='string'?t:'').replace(/[\p{C}\s]+/gu,' ').trim().slice(0,most)
let site
const load=()=>site??=Promise.all([fetch(SITE+'/index.html'),fetch(SITE+'/ui/share/index.json')]).then(async([page,index])=>{
 if(!page.ok||!index.ok)throw Error('The site did not answer')
 return {page:await page.text(),...await index.json()}
}).catch(e=>{site=undefined;throw e})

export function describe({kind,beys,query},{names,shorts,whole}){
 const type=k=>k.split('_')[0],known=k=>Object.hasOwn(names,k)
 const list=beys.split('/').map(b=>b.split('.'))
 if(list.length!==(kind==='deck'?3:1)||!list.every(parts=>parts.length>=2&&parts.length<=6&&parts.every(known)))return null
 // (The same words the site writes: the name of the blade, then the build.)
 const label=parts=>(parts.filter(k=>['BD','LC','MB','MtB'].includes(type(k))).map(k=>names[k]).join(' ')+' '+
  parts.map(k=>type(k)==='RA'?names[k]:['BT','OB','AB'].includes(type(k))?shorts[k]:'').filter(Boolean).join(' ')).replace(/(\d-\d\d) /,'$1').trim()
 const labels=list.map(label),[first]=list,blade=first.find(k=>/^(BD|MB|MtB)_/.test(k))
 // A deck shows its first blade without a name: the picture with the name would read as that Bey alone.
 const image=kind!=='deck'&&whole.includes(first.join('.'))?first.join('.'):blade
 if(!image)return null
 const own=text(query.name,180)
 return kind==='deck'
  ?{title:text(query.deck,44)||'Beyblade X deck',description:labels.join(' · ')+'. Open the three in 3D.',image}
  :{title:own||labels[0],description:(own&&own!==labels[0]?labels[0]+'. ':'')+(query.paint?'Custom paint. ':'')+'Open it in 3D, turn it and save it to your collection.',image}
}

export function dress(page,{title,description,image},url){
 const set={'og:title':title+' · BBX Station','twitter:title':title+' · BBX Station','og:description':description,'twitter:description':description,description,
  'og:url':url,'og:image':SITE+'/ui/share/'+image+'.jpg','twitter:image':SITE+'/ui/share/'+image+'.jpg','og:image:width':'1000','og:image:height':'525','og:image:alt':title+' in the 3D viewer'}
 return page
  .replace(/<title>[^<]*<\/title>/,()=>'<title>'+esc(title)+' · BBX Station</title><meta name="robots" content="noindex">')
  .replace(/<meta (property|name)="([^"]+)" content="[^"]*">/g,(tag,attr,key)=>Object.hasOwn(set,key)?`<meta ${attr}="${key}" content="${esc(set[key])}">`:tag)
}

export default async function handler(req,res){
 // (Taken from the address itself when the route's own parameters did not come along.)
 const url=new URL(req.url,SITE),path=url.pathname.match(/^\/(bey|deck)\/(.*)$/)
 const {kind=path?.[1],beys=path?.[2]||'',...query}={...Object.fromEntries(url.searchParams),...req.query}
 try{
  const {page,...index}=await load(),bey=['bey','deck'].includes(kind)&&beys.length<400?describe({kind,beys,query},index):null
  const asked=new URLSearchParams(query).toString()
  res.setHeader('Content-Type','text/html; charset=utf-8')
  res.setHeader('Cache-Control','public, max-age=0, s-maxage=86400')
  // (A damaged link gets the plain page, which says so.)
  res.end(bey?dress(page,bey,`${SITE}/${kind}/${beys}${asked?'?'+asked:''}`):page)
 }catch(e){
  console.error(e)
  res.statusCode=302;res.setHeader('Cache-Control','no-store');res.setHeader('Location','/');res.end()
 }
}
