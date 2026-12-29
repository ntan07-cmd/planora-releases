import {join} from 'node:path'
export function channelInfo(channel,version,build=0){
 if(!['dev','beta','stable'].includes(channel))throw Error('Unknown Planora channel')
 if(!/^\d{1,5}\.\d{1,5}\.\d{1,5}$/.test(version)||!Number.isSafeInteger(build)||build<0)throw Error('Invalid build identity')
 const label={stable:'',beta:' Beta',dev:' Dev'}[channel]
 const productName='Planora'+label
 const preview=channel!=='stable'
 return {channel,productName,build,version,
  name:preview?'planora-'+channel:'planora',
  appId:'app.planora.desktop'+(preview?'.'+channel:''),
  assetPrefix:productName.replace(' ','-'),
  versionLabel:version+(preview?'-'+channel+'.'+build:'')}
}
export function paths(info,appData,localData){
 const profile=join(appData,info.productName)
 return {profile,dir:join(localData,info.productName,'Data')}
}
