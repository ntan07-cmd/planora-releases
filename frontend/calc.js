// A small, bounded calculator for numeric, same-sheet formulas. Never execute cell text.
function sheetCalculator(sheet){
 const memo=new Map(),busy=new Set()
 let budget=80000
 function invalid(){throw Error('unsupported')}
 function numeric(address){
  if(memo.has(address))return memo.get(address)
  if(--budget<0||busy.has(address)||busy.size>=80)invalid()
  let raw=sheet.values.get(address)??''
  if(!raw.startsWith('=')){
   if(!/^(?:[-+]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)?$/i.test(raw))invalid()
   return Number(raw)
  }
  busy.add(address)
  try{
   const formula=raw.slice(1).replace(/\$/g,'').toUpperCase(),tok=formula.match(/[A-Z]{1,3}\d+|[A-Z]+|\d*\.?\d+(?:E[+-]?\d+)?|[^ \t\r\n]/g)||[]
   let i=0
   function token(s){if(tok[i]===s){i++;return true}return false}
   function must(s){if(!token(s))invalid()}
   function item(){
    let n
    if(token('-'))return -item()
    if(token('+'))return item()
    if(token('(')){n=expr();must(')')}
    else{
     let t=tok[i++]
     if(/^[A-Z]{1,3}\d+$/.test(t))n=numeric(t)
     else if(/^(SUM|MIN|MAX|COUNT|AVERAGE|ROUND|ABS)$/.test(t)){
      must('(')
      const values=[]
      do{
       if(tok[i+1]===':'){
        const parse=a=>{if(!/^[A-Z]{1,3}\d+$/.test(a))invalid();return [colIndex(a),Number(a.replace(/\D/g,''))]}
        let [x,y]=parse(tok[i++]);must(':');let [r,b]=parse(tok[i++])
        if((r-x+1)*(b-y+1)>30000||x>r||y>b)invalid()
        for(let j=y;j<=b;j++)for(let k=x;k<=r;k++){
         if(--budget<0)invalid()
         const a=colName(k)+j,val=sheet.values.get(a)
         if(val&&(val.startsWith('=')||Number.isFinite(Number(val))))values.push(numeric(a))
        }
       }else values.push(expr())
      }while(token(',')||token(';'))
      must(')')
      const s=values.reduce((x,y)=>x+y,0)
      if(t==='SUM')n=s
      if(t==='AVERAGE')n=s/values.length
      if(t==='COUNT')n=values.length
      if(t==='MIN')n=values.length?Math.min(...values):0
      if(t==='MAX')n=values.length?Math.max(...values):0
      if(t==='ABS')n=Math.abs(values[0])
      if(t==='ROUND'){const mult=10**values[1];n=Math.sign(values[0])*Math.round(Math.abs(values[0])*mult)/mult}
     }else if(Number.isFinite(Number(t)))n=+t
     else invalid()
    }
    return token('%')?n/100:n
   }
   function product(){let n=item();while(i<tok.length){if(token('*'))n*=item();else if(token('/'))n/=item();else break}return n}
   function expr(){let n=product();while(i<tok.length){if(token('+'))n+=product();else if(token('-'))n-=product();else break}return n}
   const result=expr()
   if(i!==tok.length||!Number.isFinite(result))invalid()
   memo.set(address,result);return result
  }finally{busy.delete(address)}
 }
 return address=>{try{return String(+numeric(address).toPrecision(13))}catch{return sheet.values.get(address)}}
}
