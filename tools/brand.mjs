import {NtExecutable,NtExecutableResource} from 'pe-library'
import {Data,Resource} from 'resedit'
import fs from 'node:fs'
import {join} from 'node:path'
const [, ,folder,product]=process.argv
const version=JSON.parse(fs.readFileSync('package.json')).version
const exe=NtExecutable.from(fs.readFileSync(join(folder,'electron.exe')),{ignoreCert:true})
const res=NtExecutableResource.from(exe)
const icons=Data.IconFile.from(fs.readFileSync('assets/icon.ico')).icons.map(x=>x.data)
for(const group of Resource.IconGroupEntry.fromEntries(res.entries))Resource.IconGroupEntry.replaceIconsForResource(res.entries,group.id,group.lang,icons)
for(const v of Resource.VersionInfo.fromEntries(res.entries)){
 v.setFileVersion(...version.split('.').map(Number),0,1033)
 v.setProductVersion(...version.split('.').map(Number),0,1033)
 for(const lang of v.getAllLanguagesForStringValues())v.setStringValues(lang,{FileDescription:product,ProductName:product,CompanyName:'Planora',InternalName:product,OriginalFilename:product+'.exe'})
 v.outputToResourceEntries(res.entries)
}
res.outputResource(exe)
fs.writeFileSync(join(folder,product+'.exe'),Buffer.from(exe.generate()))
fs.unlinkSync(join(folder,'electron.exe'))
