const owner='ntan07-cmd',repo='planora-releases'
export function newer(next,current){
 if(!/^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(next))return false
 const a=next.split('.').map(Number),b=current.split('.').map(Number)
 for(let i=0;i<3;i++)if(a[i]!==b[i])return a[i]>b[i]
 return false
}
export async function release(current,platform,arch,fetcher=fetch){
 const r=await fetcher('https://api.github.com/repos/'+owner+'/'+repo+'/releases/latest',{redirect:'error',signal:AbortSignal.timeout(12000),headers:{'User-Agent':'Planora-desktop','Accept':'application/vnd.github+json'}})
 if(r.status===404)return null
 if(!r.ok)throw Error('GitHub '+r.status)
 const b=await r.json()
 if(b.draft||b.prerelease||typeof b.tag_name!=='string'||!/^v\d+\.\d+\.\d+$/.test(b.tag_name))return null
 const version=b.tag_name.slice(1)
 const mac=platform==='darwin',asset=mac?'Planora-Mac-arm64.dmg':'Planora-Windows-'+arch+'.exe'
 const record=b.assets?.find(a=>a.name===asset)
 // A release can reference a private Mac build without disclosing the app.
 const privateMac=mac&&!record&&b.body?.includes('[planora-mac-private]')
 if(!newer(version,current)||(!record&&!privateMac))return null
 return {version,asset,link:'https://github.com/'+owner+'/'+(privateMac?'planora':repo)+'/releases/tag/v'+version,digest:/^sha256:[a-f0-9]{64}$/i.test(record?.digest)?record.digest:''}
}
