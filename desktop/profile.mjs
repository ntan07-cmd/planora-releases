// Read bounded plain text only. The application owns the island template.
export function readProfile(source){
 const json=source.slice(0,16384).match(/<script type="application\/json" id="planora-island-v1">([^<]+)<\/script>/i)?.[1]
 if(!json)return null
 try{
  const input=JSON.parse(json),out={}
  for(const [key,limit] of Object.entries({name:64,short:30,headline:250,description:650,school:12,city:60,major:80})){
   const val=input[key]
   if(typeof val!=='string'||!val.trim()||val.length>limit||/[<>\u0000-\u001f]/.test(val))return null
   out[key]=val
  }
  return out
 }catch{return null}
}
