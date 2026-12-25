// @ts-nocheck
'use client'
import {useEffect,useState,useRef} from 'react'
import {LayoutDashboard,CalendarDays,Users,FileUp,Clock3,CalendarCheck,Bell,Plus,ChevronLeft,ChevronRight,ChevronsUpDown,ClipboardList,CheckCircle2,CircleDashed,AlarmClock,Paperclip,X,Menu,School,BookOpenCheck,Settings2,UserRound,Volume2,Table2} from 'lucide-react'
import {day,stamp,roles,free} from './model'

import {word} from './word'
const fmt=(d,opt={day:'numeric',month:'long'})=>new Date(d.slice(0,10)+'T12:00').toLocaleDateString('ru',opt)
const month=d=>fmt(d,{month:'long',year:'numeric'}).replace(' г.','')
const week=d=>day(d,-(new Date(d).getUTCDay()+6)%7)
const nav=['Циклограмма','Календарь','Сводная таблица','Сотрудники','План ВШК','Личный приём','Мой график']
const icons=[LayoutDashboard,CalendarDays,Table2,Users,FileUp,CalendarCheck,Clock3]
const labels=['Всего задач','В работе','Выполнено','Просрочено']
const short=['Пн','Вт','Ср','Чт','Пт','Сб','Вс']
const status=t=>t.done?2:t.b<stamp()?3:1
const initial=n=>n.split(' ').map(x=>x[0]).slice(0,2).join('')
async function api(q?,file?){
 const f=new FormData();f.set('q',JSON.stringify(q||{}));if(file?.size)f.set('file',file)
 const r=await fetch('/api',q?{method:'POST',headers:{'x-oylab':'1'},body:f}:{cache:'no-store'})
 if(!r.ok)throw Error('Не удалось подключиться к школе')
 const x=await r.json();if(x.error)throw Error(x.error);return x
}
export default function Page(){
 const [s,S]=useState(null),[page,P]=useState(0),[modal,M]=useState(''),[date,D]=useState(''),[filter,F]=useState(0),[who,W]=useState(''),[err,E]=useState(''),[rows,R]=useState([]),[menu,U]=useState(false),[now,N]=useState(''),[alarm,A]=useState(''),[sound,V]=useState(false),[parent,H]=useState(false),[busy,B]=useState(false),[period,L]=useState(0)
 const audio=useRef(null),seen=useRef(new Set())
 const today=now.slice(0,10)
 async function refresh(){
 try{let data=await api();S(data);if(!data.empty&&!data.id)H(true)}catch(e){E(e.message)}
 }
 useEffect(()=>{D(day(stamp()));N(stamp());H(location.hash==='#parents');refresh();let t=setInterval(()=>N(stamp()),10000);return()=>clearInterval(t)},[])
 useEffect(()=>{if(!s||s.empty)return;let i=setInterval(refresh,30000);return()=>clearInterval(i)},[s?.empty,!!s])
 function beep(){let c=audio.current;if(!c)return;let o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.frequency.value=760;g.gain.value=.12;g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.85);o.start();o.stop(c.currentTime+.9)}
 useEffect(()=>{if(!s||parent||s.empty)return
 const due=s.tasks.filter(t=>!t.done&&t.who===s.id&&Date.parse(t.b+'Z')-Date.parse(now+'Z')<=1800000).filter(t=>{let k=t.id+t.b+status(t);if(seen.current.has(k))return false;seen.current.add(k);return true})
 if(due.length){const msg=due.map(t=>(t.b<now?'Срок истёк':'Осталось до 30 минут')+' · '+t.title+' · '+t.b.replace('T',' ')).join('\n');A(msg);beep();try{if(sound&&Notification.permission==='granted')new Notification('OYLAB',{body:msg})}catch{}}
 },[now,s,sound,parent])
 if(!s)return <main>{err||'Загрузка OYLAB…'}</main>
 if(s.empty)return <main className="welcome"><section>
 <strong><i><BookOpenCheck/></i>OYLAB</strong>
 {modal==='Создать школу'?<form onSubmit={e=>{e.preventDefault();H(false);act({op:'start',school:e.currentTarget.school.value.trim(),name:e.currentTarget.elements.namedItem('director').value.trim()})}}>
 <h1>Создать школу</h1><p>Ваш аккаунт станет кабинетом директора.</p>
 <label>Название школы<input autoFocus required name="school" maxLength={180} pattern=".*\S.*"/></label>
 <label>ФИО директора<input required name="director" maxLength={150} pattern=".*\S.*"/></label>
 <button className="primary" disabled={busy}>{busy?'Создаём школу…':'Создать школу'}</button>
 <button type="button" disabled={busy} onClick={()=>open('')}>Назад</button></form>:<>
 <h1>Циклограмма школы</h1><p>Создайте кабинет директора, чтобы добавить сотрудников, распределять задачи и планировать приём родителей.</p>
 <button className="primary" onClick={()=>open('Создать школу')}><Plus/>Создать школу</button></>}
 {err&&<p role="alert">{err}</p>}</section></main>
 const {people,tasks,slots,id}=s,person=i=>people.find(p=>p.id===i),me=person(id),boss=id==='0',send=boss||id===s.manager
 function open(x){E('');M(x);U(false)}
 function go(i){P(i);F(0);W('');open('')}
 async function act(q,file?){
 if(busy)return;B(true);E('')
 try{await api(q,file);await refresh()
 if(q.op==='start')go(0);if(q.op==='tasks'){R([]);go(boss?2:0)}
 open(q.op==='book'?'Запись подтверждена':'')
 }catch(e){E(e.message)}finally{B(false)}
 }
 const on=(t,d)=>t.a.slice(0,10)<=d&&t.b.slice(0,10)>=d
 const list=tasks.filter(t=>(page===2||on(t,date))&&(!who||t.who===who)).sort((x,y)=>x.b.localeCompare(y.b))
 const visible=list.filter(t=>!filter||status(t)===filter)
 const alerts=tasks.filter(t=>!t.done&&Date.parse(t.b+'Z')-Date.parse(now+'Z')<=1800000)
 const options=people.map(p=><option key={p.id} value={p.id}>{p.name} · {p.role}</option>)
 const avatar=p=><span className={'avatar c'+(people.indexOf(p)%4)}>{initial(p.name)}</span>
 function move(n){let d=new Date(date.slice(0,7)+'-01');d.setUTCMonth(d.getUTCMonth()+n);D(day(d.toISOString()))}
 function calendar(big=false){return <section className={'cal '+(big?'big':'')}><header><b>{month(date)}</b><span/><button onClick={()=>move(-1)}><ChevronLeft/></button><button onClick={()=>move(1)}><ChevronRight/></button></header><div className="grid">{short.map(x=><small key={x}>{x}</small>)}{Array.from({length:42},(_,i)=>{let d=day(week(date.slice(0,7)+'-01'),i),ts=tasks.filter(t=>on(t,d));return <button key={d} className={(d===date?'active':d===today?'today':d.slice(0,7)!==date.slice(0,7)?'muted':'')+(ts.length?' dot':'')} onClick={()=>{D(d);F(0);if(big)go(0)}}>{+d.slice(-2)}{big&&ts.length>0&&<small>{ts.length} зад.</small>}</button>})}</div></section>}
 const schedule=people.filter(p=>roles.slice(0,2).includes(p.role)).map(p=><section key={p.id}><header>{avatar(p)}<div><b>{p.name}</b><small>{p.role}</small></div></header>{!slots.some(x=>x.who===p.id&&x.a>now&&!x.name&&free(p,x.a,x.b))&&<p>Нет свободных окон</p>}{slots.filter(x=>x.who===p.id&&x.a>now&&(!parent&&(boss||id===p.id)||!x.name&&free(p,x.a,x.b))).sort((a,b)=>a.a.localeCompare(b.a)).map(x=><p key={x.id}><button disabled={!!x.name||!free(p,x.a,x.b)} className="soft" onClick={()=>open('Запись '+x.id)}>{fmt(x.a)} · {x.a.slice(11)}–{x.b.slice(11)}</button> {x.name} {x.phone}</p>)}</section>)
 const range=<><label>Начало<input type="datetime-local" name="a" required defaultValue={date+'T09:00'}/></label><label>Окончание<input type="datetime-local" name="b" required defaultValue={date+'T17:00'}/></label></>
 const logo=<strong><i><BookOpenCheck/></i>OYLAB</strong>
 function submit(e){
 e.preventDefault();let q=Object.fromEntries(new FormData(e.target)),file=q.file;delete q.file
 if(modal==='Новая задача'){
 const ids=q.who==='all'?people.map(p=>p.id):[q.who]
 act({op:'tasks',rows:ids.map(who=>({...q,who}))},file)
 }else if(modal.startsWith('Запись '))act({...q,op:'book',id:modal.slice(7)})
 else act(q)
 }
 return <>{parent?<main className="parent">{logo}<h1>Запись на личный приём</h1><p>{s.school} · Время Астаны </p>{schedule}{me&&<button onClick={()=>{H(false);location.hash=''}}>Мой кабинет</button>}</main>:<>
 <aside className={menu?'show':''}>{logo}<small>РАБОЧЕЕ ПРОСТРАНСТВО</small>{nav.map((x,i)=>{let Icon=icons[i];return (boss||![2,3].includes(i))&&(send||i!==4)?<button className={page===i?'selected':''} key={x} onClick={()=>go(i)}><Icon/>{x}</button>:null})}<div style={{flex:1}}/><button onClick={()=>{H(true);location.hash='parents'}}><UserRound/>Для родителей</button><button onClick={()=>open('Мой кабинет')}>{avatar(me)}<div>{me.name}<small>{me.role}</small></div><ChevronsUpDown/></button></aside>
 {menu&&<div className="shade" onClick={()=>U(false)}/>}
 <main><header className="top"><button className="mobile" onClick={()=>U(true)}><Menu/></button><School/>{s.school}<span/><button className="bell" onClick={()=>open('Уведомления')}><Bell/>{alerts.length>0&&<i/>}</button></header>
 <article><header><div><h1>{nav[page]}</h1><small>{me.role} · {+today.slice(0,4)-(+today.slice(5,7)<9)}–{+today.slice(0,4)+(+today.slice(5,7)>=9)} учебный год</small></div><span/><button className="primary" onClick={()=>{L(0);open('Новая задача')}}><Plus/>Новая задача</button></header>
 {[0,2].includes(page)&&<>
 <div className="stats">{labels.map((l,i)=>{const Icon=[ClipboardList,CircleDashed,CheckCircle2,AlarmClock][i];return <button key={l} className={'stat c'+i+(filter===i&&i?' picked':'')} onClick={()=>F(i===filter?0:i)}><i><Icon/></i><div><small>{l}</small><b>{i?list.filter(t=>status(t)===i).length:list.length}</b></div></button>})}</div>
 <div className={page===0?'layout':''}><div>{page===0&&<section className="strip"><header><button onClick={()=>D(day(date,-7))}><ChevronLeft/></button><b>{fmt(week(date))} – {fmt(day(week(date),6))}</b><button onClick={()=>D(day(date,7))}><ChevronRight/></button><span/><button className="soft" onClick={()=>D(today)}>Сегодня</button></header><div className="grid">{short.map((x,i)=>{let d=day(week(date),i);return <button key={x} className={date===d?'active':''} onClick={()=>{D(d);F(0)}}>{x}<b>{+d.slice(-2)}</b></button>})}</div></section>}
 <section><header><h2>{page===2?'Все задачи':'Задачи на '+fmt(date)}</h2><span/><select aria-label="Исполнитель" value={who} onChange={e=>W(e.target.value)}><option value="">Все сотрудники</option>{options}</select></header>
 <div className="scroll"><table><thead><tr><th>Задача</th><th>Ответственный</th><th>Срок</th><th>Статус</th></tr></thead><tbody>{visible.map(t=><tr key={t.id} onClick={()=>open('Задача '+t.id)}><td>{t.title} {t.file&&<Paperclip size={14}/>}</td><td><header>{avatar(person(t.who))}{person(t.who).name}</header></td><td>{(page===2||!t.b.startsWith(date))&&<small>{fmt(t.b)}</small>}{t.b.slice(11)}</td><td><em className={'c'+status(t)}>{labels[status(t)]}</em></td></tr>)}</tbody></table></div>{!visible.length&&<p>Задач по выбранным условиям нет</p>}</section></div>
 {page===0&&<div>{calendar()}<section><header><h2>Личный приём</h2><span/><button onClick={()=>go(5)}><ChevronRight/></button></header>{slots.filter(x=>x.a>now&&x.who===id).slice(0,3).map(x=><header className="visit" key={x.id}><i><CalendarCheck/></i><div>{fmt(x.a)}, {x.a.slice(11)}<small>{x.name||'Свободное время'}</small></div></header>)}<button className="soft" onClick={()=>go(5)}>График приёма</button></section></div>}</div></>}
 {page===1&&calendar(true)}
 {page===3&&<section><button className="soft" onClick={()=>open('Добавить сотрудника')}><Plus/>Добавить сотрудника</button><p>Заместителей директора · {people.filter(p=>p.role===roles[1]).length} из 11. Добавьте минимум двух.</p>{people.map(p=><header className="line" key={p.id}>{avatar(p)}<div>{p.name}<small>{p.role} · {p.from}–{p.to}</small>{p.blocks.map(b=><small key={b.id}>{b.a.replace('T',' ')} – {b.b.replace('T',' ')}</small>)}</div><span/>{p.id===s.manager?'Ответственный':roles.slice(2,4).includes(p.role)&&<button className="soft" onClick={()=>act({op:'assign',id:p.id})}>Назначить ответственным</button>}</header>)}</section>}
 {page===4&&<section><h2>Импорт плана ВШК</h2><p>Таблица Word (.docx) с колонками «Мероприятие», «Ответственный», «Срок» (ДД.ММ.ГГГГ). Проверьте распознанные строки и время перед назначением.</p><input type="file" accept=".docx" onChange={async e=>{E('');R([]);try{const r=await word(e.target.files[0],people);if(!r.length)throw Error();R(r)}catch{E('Не удалось прочитать таблицу. Проверьте формат и заголовки.')}}}/>{rows.map((r,i)=><div className="import" key={i}><small>{r.raw}</small>{['title','who','a','b'].map(k=>{const props={value:r[k],onChange:e=>R(rows.map(x=>x===r?{...x,[k]:e.target.value}:x))};return k==='who'?<select key={k} {...props}><option value="">Выберите сотрудника</option>{options}</select>:<input key={k} type={k==='title'?'text':'datetime-local'} {...props}/>})}<button onClick={()=>R(rows.filter(x=>x!==r))}>Убрать</button></div>)}{!!rows.length&&<button className="primary" disabled={rows.some(x=>!x.who||!x.a||!x.b)} onClick={()=>act({op:'tasks',rows})}>Назначить задачи ({rows.length})</button>}</section>}
 {page===5&&<>{roles.slice(0,2).includes(me.role)&&<button className="primary" onClick={()=>open('Открыть время приёма')}>Добавить время приёма</button>}<p>Ссылка для родителей · {location.origin}/#parents</p>{schedule}</>}
 {page===6&&<section><form onSubmit={submit}><h2>Ежедневный график · Астана</h2><input type="hidden" name="op" value="hours"/><input type="time" required name="from" defaultValue={me.from}/><input type="time" required name="to" defaultValue={me.to}/><button className="primary">Сохранить часы</button></form><h2>Недоступность</h2>{me.blocks.map(x=><p key={x.id}>{x.title} · {x.a.replace('T',' ')} – {x.b.replace('T',' ')}<button onClick={()=>act({op:'remove',id:x.id})}><X/></button></p>)}<button className="soft" onClick={()=>open('Период недоступности')}>Добавить период</button><p>Изменения ограничивают новые назначения. Проверьте ранее назначенные задачи и записи.</p></section>}
 </article></main></>}
 {modal&&<div className="shade"><section className="dialog"><header><h2>{modal.startsWith('Задача ')?'Карточка задачи':modal.startsWith('Запись ')&&modal!=='Запись подтверждена'?'Запись на приём':modal}</h2><span/><button onClick={()=>open('')}><X/></button></header>
 {modal==='Мой кабинет'?<><p>{me.name} · {me.role}</p><button onClick={()=>go(6)}>Мой график</button></>:modal==='Уведомления'?<><button className="soft" onClick={async()=>{audio.current=new AudioContext();await audio.current.resume();beep();V(true);if('Notification'in window)await Notification.requestPermission()}}><Volume2/>{sound?'Проверить сигнал':'Включить звук и уведомления'}</button><p>За 30 минут и при просрочке моих задач, пока открыта страница. Поверх окон — с разрешения браузера и ОС.</p>{alerts.map(t=><button key={t.id} onClick={()=>open('Задача '+t.id)}>{t.title} · {fmt(t.b)} {t.b.slice(11)}</button>)}</>:modal.startsWith('Задача ')?tasks.filter(t=>t.id===modal.slice(7)).map(t=><div key={t.id}><h3>{t.title}</h3><p>От кого · {person(t.by).name}</p><p>Исполнитель · {person(t.who).name}</p><p>{t.a.replace('T',' ')} — {t.b.replace('T',' ')}</p>{t.file&&<p><a href={t.file.url||'/api?file='+t.file.key} download={t.file.name}>{t.file.name}</a></p>}{(boss||id===t.who)&&<button className="primary" onClick={()=>act({op:'done',id:t.id})}>{t.done?'Вернуть в работу':'Выполнено'}</button>}</div>):modal==='Запись подтверждена'?<p>Время приёма забронировано.</p>:<form onSubmit={submit}>
 {modal==='Новая задача'?<><label>Задача<textarea name="title" required placeholder="Что нужно сделать?"/></label><label>Исполнитель<select name="who" defaultValue={id}>{send?<><option value="all">Все сотрудники</option>{options}</>:<option value={id}>{me.name}</option>}</select></label><div className="buttons">{['День','Неделя','Учебный год'].map((x,i)=><button type="button" key={x} className={period===i?'soft':''} onClick={()=>L(i)}>{x}</button>)}</div>
 {(()=>{let year=+date.slice(0,4)-(+date.slice(5,7)<9);return <div key={period}><label>Начало<input required name="a" type="datetime-local" defaultValue={(period===2?year+'-09-01':date)+'T09:00'}/></label><label>Срок сдачи<input required name="b" type="datetime-local" defaultValue={(period===2?(year+1)+'-08-31':day(date,period*6))+'T17:00'}/></label></div>})()}<label>Прикрепить файл до 10 МБ<input type="file" name="file"/></label></>:modal==='Добавить сотрудника'?<><input name="op" type="hidden" value="add"/><input name="name" required placeholder="ФИО"/><input type="email" required name="email" placeholder="Почта аккаунта ChatGPT"/><select name="role">{roles.slice(1).map(x=><option key={x}>{x}</option>)}</select></>:modal.startsWith('Запись ')?<>{slots.filter(x=>x.id===modal.slice(7)).map(x=><p key={x.id}>{person(x.who).name} · {fmt(x.a)} {x.a.slice(11)}</p>)}<input name="name" required placeholder="Ваше имя"/><input name="phone" type="tel" required placeholder="Телефон"/></>:<><input name="op" type="hidden" value={modal==='Период недоступности'?'block':'slot'}/>{modal==='Период недоступности'&&<input name="title" placeholder="Причина, например курсы"/>}{range}</>}
 <button className="primary" disabled={busy}>{modal==='Новая задача'?'Создать задачу':modal.startsWith('Запись ')?'Записаться':'Сохранить'}</button></form>}</section></div>}
 {(err||alarm)&&<button className="toast" onClick={()=>{E('');A('')}}>{err||alarm}<X/></button>}</>
}
