import {checkedWorkspace,roots,monthsBetween,today} from './shared.mjs'
export class Problem extends Error{
 constructor(status,message){super(message);this.status=status}
}
export const check=(condition,msg='Dữ liệu không hợp lệ.',code=422)=>{if(!condition)throw new Problem(code,msg)}
export const MiB=1024*1024,MAX_JSON=16*MiB,MAX_FILE=128*MiB,MAX_TOTAL=512*MiB
export const groups=['events','goals','transactions','bills','debts','notes','docs','folders','habits','sessions','cards','feeds','wallets','cats','courses','moods','moments','gifts']
export const isObj=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
const string=(x,len)=>typeof x==='string'&&x.length<=len
export const isId=id=>typeof id==='string'&&/^[a-f0-9]{24}$/.test(id)
export function revision(actual,want){
 check(Number.isSafeInteger(want)&&actual===want,'Dữ liệu đã thay đổi ở cửa sổ khác. Hãy tải lại trang trước khi lưu.',409)
}
function validateGraph(g){
 const nodes=new Set(),edges=new Set()
 check(g.name==null||string(g.name,2000))
 for(const n of g.nodes){
  check(!nodes.has(n.id)&&[n.x,n.y,n.w,n.h].every(v=>Math.abs(v)<1e7),'Kích thước hoặc mã khối sơ đồ không hợp lệ.')
  nodes.add(n.id)
 }
 for(const e of g.edges){
  check(!edges.has(e.id)&&nodes.has(e.from)&&nodes.has(e.to)&&e.from!==e.to,'Đường nối phải có hai đầu trong cùng sơ đồ.')
  edges.add(e.id)
 }
}
function ledger(d){
 const t=today(),sources=new Map()
 for(const [kind,items] of [['repay',d.debts],['bill',d.bills]])for(const x of items){
  check(x.date<=t&&x.date.endsWith('-01'),'Kỳ đầu không hợp lệ.')
  if(kind==='repay')check(x.min<=x.amount&&x.rate>=0&&x.rate<=999&&!x.repeat,'Kiểm tra số nợ và lãi suất.')
  else check(typeof x.repeat==='boolean')
  sources.set(x.id,{x,kind,paid:0})
 }
 let gross=0
 for(const txn of [...d.transactions].sort((a,b)=>a.date.localeCompare(b.date))){
  check(txn.amount>0&&txn.date<=t,'Giao dịch cần có số tiền dương và ngày đã phát sinh.')
  gross+=txn.amount
  check(Number.isSafeInteger(gross),'Tổng giao dịch vượt giới hạn tính chính xác.')
  if(!['repay','bill'].includes(txn.type)){check(!txn.ref);continue}
  const src=sources.get(txn.ref)
  check(src&&src.kind===txn.type&&txn.date>=src.x.date,'Thiếu nguồn nợ hoặc hóa đơn tương ứng.')
  const cycles=src.x.repeat?monthsBetween(src.x.date,txn.date)+1:1
  src.paid+=txn.amount
  check(src.paid<=cycles*src.x.amount,'Khoản trả vượt số còn phải trả trong kỳ.')
 }
 let obligation=0
 for(const {x} of sources.values())obligation+=x.amount*(x.repeat?1+monthsBetween(x.date,t):1)
 check(Number.isSafeInteger(gross+obligation),'Số tiền vượt giới hạn tính chính xác.')
}
export function validate(d){
 check(isObj(d)&&Object.keys(d).every(k=>[...groups,'budget','start','prefs','look'].includes(k)))
 check(string(d.start,10)&&/^\d{4}-\d\d-\d\d$/.test(d.start))
 try{checkedWorkspace(d)}catch{throw new Problem(422,'Cấu trúc dữ liệu, ngày hoặc trường nhập không hợp lệ.')}
 check(Buffer.byteLength(JSON.stringify(d))<=MAX_JSON,'Dữ liệu văn bản vượt 16 MiB.',413)
 for(const k of groups)for(const x of d[k]){
  check(typeof x.date==='string'||k==='folders')
  check(x.name.length<=8192&&x.name.trim().length,'Tên không hợp lệ.')
  if(x.note!=null)check(string(x.note,5000))
 }
 for(const x of d.events)check(typeof x.done==='boolean'&&['normal','high'].includes(x.priority)&&typeof x.time==='string'&&(x.until==null||typeof x.until==='string'))
 for(const x of d.goals)check(string(x.group,8192))
 for(const n of d.notes){
  const ids=new Set()
  for(const g of n.graphs){check(!ids.has(g.id));ids.add(g.id);validateGraph(g)}
 }
 const folders=new Map(d.folders.map(x=>[x.id,x]))
 for(const [id,name] of roots)check(folders.get(id)?.parent===''&&folders.get(id).name===name,'Không thể đổi hoặc xóa thư mục gốc.')
 const valid=new Set([''])
 for(const o of d.folders){
  const stack=new Set()
  let k=o.id
  while(!valid.has(k)){
   check(folders.has(k)&&!stack.has(k),'Thư mục cha bị thiếu hoặc có vòng lặp.')
   stack.add(k);k=folders.get(k).parent
  }
  for(const id of stack)valid.add(id)
 }
 let total=0
 for(const f of d.docs){
  check(valid.has(f.parent)&&f.type.length<=1024&&!/[\r\n]/.test(f.type),'Sai thư mục hoặc định dạng tệp.')
  total+=f.size
  check(f.size<=MAX_FILE,'Mỗi tệp tối đa 128 MiB.',413)
 }
 check(total<=MAX_TOTAL,'Tổng tệp vượt 512 MiB.',413)
 ledger(d)
 return d
}
export function applyDelta(d,changes,blobs){
 check(isObj(changes)&&Object.keys(changes).every(k=>groups.includes(k)||['budget','prefs','look'].includes(k)))
 const next={...d}
 if(Object.hasOwn(changes,'budget')){check(isObj(changes.budget));next.budget=changes.budget}
 if(Object.hasOwn(changes,'look')){check(isObj(changes.look));next.look=changes.look}
 if(Object.hasOwn(changes,'prefs')){check(isObj(changes.prefs));next.prefs=changes.prefs}
 for(const k of groups){
  if(!Object.hasOwn(changes,k))continue
  const {put,remove,order}=changes[k]||{}
  check([put,remove,order].every(Array.isArray)&&new Set(put.map(x=>x?.id)).size===put.length)
  const rows=new Map(d[k].map(x=>[x.id,x]))
  for(const id of remove)check(rows.delete(id),'Mục cần xóa không tồn tại.')
  for(const x of put){check(isObj(x));rows.set(x.id,x)}
  check(order.length===rows.size&&new Set(order).size===order.length&&order.every(id=>rows.has(id)),'Thứ tự các mục không khớp.')
  next[k]=order.map(id=>rows.get(id))
 }
 validate(next)
 const before=new Map(d.docs.map(f=>[f.id,f.size])),after=new Map(next.docs.map(f=>[f.id,f.size]))
 for(const [id,size] of after)check(blobs.has(id)||before.get(id)===size,'Chưa có nội dung tệp.')
 for(const [id,bytes] of blobs)check(after.get(id)===bytes.length,'Tệp đính kèm sai kích thước hoặc không có mô tả.')
 return next
}
