import {channelInfo} from './channels.mjs'
const isBot=a=>a?.uploader?.login==='github-actions[bot]'&&a.state==='uploaded'
export function provenance(b,a){
 const m=b.assets.find(x=>x.name==='SHA256SUMS.txt')
 return {size:a.size,manifest:m&&{digest:m.digest,size:m.size},
  official:b.author?.login==='github-actions[bot]'&&isBot(a)&&isBot(m)&&!b.prerelease&&!b.draft&&
   b.assets.filter(x=>x.name===a.name).length===1&&b.assets.filter(x=>x.name==='SHA256SUMS.txt').length===1}
}

const repo='ntan07-cmd/planora-releases'
export const devBuilds='https://github.com/'+repo+'/actions/workflows/planora.yml'
const semver=/^\d{1,5}\.\d{1,5}\.\d{1,5}$/
export function newer(next,current){
 if(!semver.test(next)||!semver.test(current))return false
 const a=next.split('.').map(Number),b=current.split('.').map(Number)
 for(let i=0;i<3;i++)if(a[i]!==b[i])return a[i]>b[i]
 return false
}
export async function release(current,platform,arch,fetcher=fetch,channel='stable',build=0){
 const info=channelInfo(channel,current,build)
 if(channel==='dev')return null
 const beta=channel==='beta'
 const r=await fetcher('https://api.github.com/repos/'+repo+'/releases'+(beta?'?per_page=100':'/latest'),{redirect:'error',signal:AbortSignal.timeout(12000),headers:{'User-Agent':'Planora-desktop','Accept':'application/vnd.github+json'}})
 if(r.status===404)return null
 if(!r.ok)throw Error('GitHub '+r.status)
 const json=await r.json()
 const asset=info.assetPrefix+(platform==='darwin'?'-Mac-arm64.dmg':'-Windows-'+arch+'.exe')
 let result=null,best=current,serial=build
 for(const b of beta?json:[json]){
  if(!b||b.draft||!!b.prerelease!==beta||typeof b.tag_name!=='string')continue
  const parts=b.tag_name.match(beta?/^v(\d{1,5}\.\d{1,5}\.\d{1,5})-beta\.(\d{1,12})$/:/^v(\d{1,5}\.\d{1,5}\.\d{1,5})$/)
  if(!parts)continue
  const [,base,n]=parts
  if(!newer(base,best)&&!(beta&&base===best&&Number(n)>serial))continue
  const record=b.assets?.find(a=>a.name===asset)
  if(!record)continue
  best=base;serial=Number(n||0)
  result={...provenance(b,record),version:b.tag_name.slice(1),asset,link:'https://github.com/'+repo+'/releases/tag/'+b.tag_name,digest:/^sha256:[a-f0-9]{64}$/i.test(record.digest)?record.digest:''}
 }
 return result
}
