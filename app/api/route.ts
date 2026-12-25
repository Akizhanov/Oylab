// @ts-nocheck
import {env} from 'cloudflare:workers'
import {getChatGPTUser} from '../chatgpt-auth'
import {roles,change} from '../model'
export const dynamic='force-dynamic'
const json=x=>Response.json(x,{headers:{'Cache-Control':'private, no-store'}})
async function run(req){
 const user=await getChatGPTUser()
 const db=env.DB, row=await db.prepare('SELECT * FROM school WHERE id=1').first()
 const post=req.method==='POST'
 if(post&&(!user||req.headers.get('x-oylab')!=='1'))return json({error:'Войдите в аккаунт школы или родителя'})
 const form=post?await req.formData():null,q=post?JSON.parse(form.get('q')):{}
 if(!row){
 if(q.op==='start'&&user&&q.name.trim()&&q.school.trim()){
 await db.prepare('INSERT INTO school VALUES(1,?,0)').bind(JSON.stringify({school:q.school,people:[{name:q.name,role:roles[0],id:'0',key:user.userId,email:user.email.toLowerCase(),blocks:[],from:'08:00',to:'18:00'}],tasks:[],slots:[]})).run()
 return json({ok:true})}
 return json({empty:true})}
 const s=JSON.parse(row.data)
 let me=user&&s.people.find(x=>x.key===user.userId)
 if(user&&!me){
 me=s.people.find(x=>!x.key&&x.email===user.email.toLowerCase())
 if(me){me.key=user.userId;await save()}
 }
 async function save(){
 const result=await db.prepare('UPDATE school SET data=?,rev=rev+1 WHERE id=1 AND rev=?').bind(JSON.stringify(s),row.rev).run()
 if(!result.meta.changes)throw Error('График изменился. Обновите страницу и повторите.')
 row.rev++
 }
 const id=me?.id,boss=id==='0'
 if(post){
 delete q.file
 const f=form.get('file')
 if(f&&me&&q.op==='tasks'){
 if(f.size>10485760)throw Error('Максимальный размер файла 10 МБ')
 q.file={key:crypto.randomUUID(),name:f.name}}
 change(s,id,q)
 if(q.file)await env.BUCKET.put(q.file.key,await f.arrayBuffer())
 await save();return json({ok:true})
 }
 const tasks=me?s.tasks.filter(x=>boss||x.who===id||x.by===id):[]
 const key=new URL(req.url).searchParams.get('file')
 if(key){
 if(!tasks.some(t=>t.file?.key===key))return new Response(null,{status:403})
 const f=await env.BUCKET.get(key)
 return new Response(f.body,{headers:{'Content-Type':'application/octet-stream','Content-Disposition':'attachment','Cache-Control':'no-store'}})}
 return json({id,school:s.school,manager:me?s.manager:null,people:s.people.filter(x=>me||roles.slice(0,2).includes(x.role)).map(({key,email,blocks,...x})=>({...x,blocks:me?blocks:blocks.map(({a,b})=>({a,b}))})),tasks,slots:s.slots.map(x=>boss||x.who===id?x:{id:x.id,who:x.who,a:x.a,b:x.b,name:x.name?'Занято':''})})
}
export const GET=run
export async function POST(req){try{return await run(req)}catch(e){return json({error:e.message})}}
