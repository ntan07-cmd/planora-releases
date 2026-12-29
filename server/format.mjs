import {randomBytes,createCipheriv,createDecipheriv,pbkdf2} from 'node:crypto'
import {promisify} from 'node:util'
import {Problem,check,validate,isObj,MAX_FILE,MAX_JSON,MiB,isId} from './validation.mjs'
const generate=promisify(pbkdf2)
export function derive(password,salt){
 check(typeof password==='string'&&password.length>=8&&Buffer.byteLength(password)<=4096,'Mật khẩu cần từ 8 ký tự và tối đa 4096 byte.')
 return generate(password,salt,600000,32,'sha256')
}
export const buffer=v=>Buffer.from(JSON.stringify(v),'utf8')
export function seal(key,plain,aad){
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv)
 cipher.setAAD(Buffer.from(aad))
 return Buffer.concat([iv,cipher.update(plain),cipher.final(),cipher.getAuthTag()])
}
export function unseal(key,input,aad){
 check(input.length>=28,'Dữ liệu bị hỏng.')
 const b=Buffer.from(input.buffer,input.byteOffset,input.byteLength)
 const cipher=createDecipheriv('aes-256-gcm',key,b.subarray(0,12))
 cipher.setAAD(Buffer.from(aad))
 cipher.setAuthTag(b.subarray(-16))
 return Buffer.concat([cipher.update(b.subarray(12,-16)),cipher.final()])
}
export function json(bytes){
 try{return JSON.parse(Buffer.from(bytes.buffer,bytes.byteOffset,bytes.byteLength).toString('utf8'))}
 catch{throw new Problem(400,'Không đọc được JSON.')}
}
export function unpack(bytes,max=MAX_JSON){
 check(bytes.length>=4,'Thiếu dữ liệu.',400)
 const len=bytes.readUInt32BE()
 check(len>0&&len<=max&&len<=bytes.length-4,'Sai kích thước phần mô tả.',400)
 const meta=json(bytes.subarray(4,4+len))
 check(isObj(meta))
 return [meta,bytes.subarray(4+len)]
}
export function matchFiles(info,body){
 const files=new Map()
 check(Array.isArray(info.files))
 for(const part of info.files){
  const {id,size}=part||{}
  check(isId(id)&&!files.has(id)&&Number.isSafeInteger(size)&&size>=0&&size<=Math.min(MAX_FILE,body.length),'Tệp truyền lên chưa đầy đủ.')
  files.set(id,body.subarray(0,size));body=body.subarray(size)
 }
 check(body.length===0,'Thừa dữ liệu tệp.')
 return files
}
export function vaultParts(key,salt,data,parts){
 const payload=seal(key,buffer(data),'workspace')
 const meta=buffer({format:1,salt:[...salt],sizes:[payload.length,...parts.map(x=>x.length)]})
 const len=Buffer.alloc(4);len.writeUInt32BE(meta.length)
 return [len,meta,payload,...parts]
}
export async function restoreParts(bytes,password){
 const [meta,raw]=unpack(bytes,10*MiB)
 const {format,salt,sizes}=meta
 check(format===1&&Array.isArray(salt)&&salt.length===16&&salt.every(n=>Number.isInteger(n)&&n>=0&&n<=255),'Sai định dạng bản sao.')
 check(Array.isArray(sizes)&&sizes.length>0&&sizes.every((n,i)=>Number.isInteger(n)&&n>=28&&n<=(i?MAX_FILE:MAX_JSON)+28)&&sizes.reduce((a,b)=>a+b,0)===raw.length,'Độ dài bản sao không khớp.')
 const key=await derive(password,Buffer.from(salt))
 try{
  const data=validate(json(unseal(key,raw.subarray(0,sizes[0]),'workspace')))
  check(data.docs.length+1===sizes.length,'Bản sao thiếu tệp.')
  let offset=sizes[0]
  const files=new Map()
  for(const [i,f] of data.docs.entries()){
   const b=raw.subarray(offset,offset+sizes[i+1]);offset+=b.length
   const clear=unseal(key,b,f.id)
   check(clear.length===f.size,'Tệp trong bản sao không khớp.')
   clear.fill(0);files.set(f.id,b)
  }
  return {data,files,salt:Buffer.from(salt),key}
 }catch(e){
  key.fill(0)
  if(e instanceof Problem)throw e
  throw new Problem(422,'Sai mật khẩu hoặc bản sao bị hỏng.')
 }
}
