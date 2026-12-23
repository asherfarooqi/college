const $=id=>document.getElementById(id), form=$('f'), fields={}, yes=['Unknown','Yes','No']
const groups=[
['Entry plan',[['term','Term',['Fall','Spring']],['year','Year',['2027','2028','2029']],['track','Program',['University only','Business']]]],
['College history',[['months','Months from HS graduation to entry',600],['att','Credits attempted, including ongoing',1000],['earned','Completed civilian college credits (exclude ongoing)',1000],['uva','UVA transferable credits, including ongoing',1000],['gpa','Cumulative GPA (4.0 scale)',4],['umdCredits','UMD · Completed regionally accredited credits after high school',1000],['ruCredits','Rutgers · Post-HS credits with final grades by filing dates',1000],['psuTerms','Penn State · Full-time semesters completed by transfer',80],['attended','Attended college after high school?'],['degree','Bachelor’s already earned?'],['first','In first college semester?'],['fallCredits','UVA credits completed by fall end',1000]],'Semester credits after high school only. Exclude AP and dual enrollment. Leave uncertain values blank.'],
['Academic standing',[['standing','Good standing at all colleges?'],['recent','Good standing at latest college?'],['returnable','Good standing and eligible to return at last full-time college?']]],
['Graduation plan',[['terms','Target semesters after transfer',40],['load','Planned credits per semester',40],['total','VT degree credits required',500],['two','Two-year credits to apply at VT',1000]]],
['Business coursework',[['smithCredits','Smith · Cumulative credits by end of application semester',1000],['smithCourses','Smith · Accounting, statistics and calculus gateways confirmed at C− or higher?'],['ruMath','Rutgers · Four-credit precalculus equivalent confirmed?'],['ruCore','Rutgers · Approved foundations by spring end (micro, macro, calculus I, business statistics)',4],['writing','UVA · First Writing'],['micro','UVA · Microeconomics'],['intro','UVA · Introduction to Business'],['calc','VT · Calculus-based course'],['econ','VT · ECON 2005 or 2006'],['acct','VT · ACIS 2115']],'Mark Yes only for a confirmed requirement. Use Unknown for pending equivalency reviews.']]
groups.forEach(([title,items,hint],i)=>{
let content=items.map(([id,label,t=yes])=>{fields[id]=[label,t];return '<label id="wrap'+id+'">'+label+(Array.isArray(t)?'<select id="'+id+'">'+t.map(x=>'<option>'+x+'</option>').join('')+'</select>':'<input type=number id="'+id+'" min="'+(['terms','load','total'].includes(id)?1:0)+'" max="'+t+'" step="'+(['months','terms','psuTerms','ruCore'].includes(id)?1:.01)+'">')+'</label>'}).join('')
if(!i)$('setup').innerHTML='<label>Case code<input id=code maxlength=20 placeholder=VA-102></label>'+content
else form.insertAdjacentHTML('beforeend','<details id="group'+i+'" '+(i===1?'open':'')+'><summary>'+title+'</summary><div class=pad><small>'+(hint||'')+'</small><div class=fields>'+content+'</div></div></details>')
})
const initial=['uva','vt','wm']
let picks=initial.slice()
$('choices').innerHTML=schools.map(s=>'<label><input type=checkbox value="'+s.id+'">'+s.full+'</label>').join('')
const boxes=[...$('choices').querySelectorAll('input')]
function choose(ids){picks=ids;dirty=true;expanded=false;$('expand').textContent='Show all checks';$('cards').replaceChildren();$('notice').textContent='';render()}
boxes.forEach(b=>b.onchange=()=>choose(boxes.filter(x=>x.checked).map(x=>x.value)))
$('allSchools').onclick=()=>choose(schools.map(s=>s.id))
$('finishPick').onclick=()=>{$('picker').open=false}
let assignments={},base=null,current='compare'
const escapeText=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function show(page){current=page;$('edit').textContent=page==='profile'?'Review plan →':'Edit profile';for(const tab of document.querySelectorAll('[data-page]')){const on=tab.dataset.page===page;tab.classList.toggle('active',on);$(tab.dataset.page).hidden=!on}}
document.querySelectorAll('[data-page]').forEach(t=>t.onclick=()=>show(t.dataset.page))
$('edit').onclick=()=>show(current==='profile'?'compare':'profile');$('return').onclick=()=>show('compare')
let sample='',done=new Set(),expanded=false,model,dirty=false
const demoData={track:'Business',term:'Fall',year:'2027',months:16,att:32,uva:24,gpa:3.35,standing:'Yes',recent:'Yes',returnable:'Yes',attended:'Yes',degree:'No',terms:4,load:15,total:120,two:30,writing:'Yes',micro:'Yes',calc:'Yes',econ:'Yes',acct:'No',code:'VA-102'}
function values(){return Object.fromEntries(Object.entries(fields).map(([k,[,t]])=>[k,Array.isArray(t)?$(k).value:$(k).value===''?null:+$(k).value]))}
const names=['University entry','Program','Graduation plan'],tags={bad:'Gap',warn:'Verify',ok:'Met','':'Info'},icons={bad:'!',warn:'?',ok:'✓','':'•'}
function render(){
const d=values(),biz=d.track==='Business',spring=d.term==='Spring',code=$('code').value
$('edit').textContent=current==='profile'?'Review plan →':'Edit profile'
const selected=schools.filter(s=>picks.includes(s.id)),has=(...ids)=>ids.some(id=>picks.includes(id))
boxes.forEach(b=>{b.checked=has(b.value);b.disabled=b.checked&&picks.length===1})
$('pickTitle').textContent='Schools ('+selected.length+')  ·  '+selected.map(s=>s.abbr).join(' / ')+'   ·   Edit'
$('allSchools').disabled=selected.length===schools.length
const visible={umdCredits:has('umd'),ruCredits:has('rutgers'),psuTerms:has('psu'),smithCredits:biz&&has('umd'),smithCourses:biz&&has('umd'),ruMath:biz&&has('rutgers'),ruCore:biz&&has('rutgers'),months:has('uva'),uva:has('uva'),earned:has('gmu','odu','vcu','rutgers'),standing:has('uva','vcu'),recent:has('vt'),returnable:has('wm'),first:spring&&has('uva','vt'),fallCredits:spring&&has('uva'),total:has('vt'),two:has('vt'),writing:biz&&has('uva'),micro:biz&&has('uva'),intro:biz&&has('uva'),econ:biz&&has('vt'),acct:biz&&has('vt'),calc:biz&&has('vt')}
const relevant=k=>visible[k]!==false
for(const [k,v] of Object.entries(visible)){$('wrap'+k).hidden=!v;if(!v)d[k]=null}
$('group4').hidden=!biz||!has('uva','vt','umd','rutgers');$('group2').hidden=!has('uva','vt','wm','vcu')
let err=Object.keys(fields).filter(relevant).find(k=>!$(k).validity.valid)
let msg=err?'Check '+fields[err][0]+' (range '+$(err).min+'–'+$(err).max+').':code&&!/^[a-zA-Z0-9_-]+$/.test(code)?'Use letters, digits, underscores or hyphens in the case code.':d.att!=null&&(d.umdCredits>d.att||d.earned>d.att||d.uva>d.att||d.two>d.att||spring&&d.fallCredits>d.att)?'Completed, UVA and two-year credits cannot exceed attempted hours.':d.attended==='No'&&(d.att>0||d.earned>0||d.uva>0||spring&&d.fallCredits>0)?'Check attendance against attempted credits.':d.standing==='Yes'&&d.recent==='No'?'Check latest standing against all colleges.':''
$('error').textContent=msg
let blank=!Object.keys(fields).slice(3).filter(relevant).some(k=>d[k]!=null&&d[k]!=='Unknown')
$('save').disabled=$('report').disabled=!!msg||blank
$('status').textContent=[activeProfile.label,sample||'Case',code||'Anonymous',dirty?'Unsaved changes':''].filter(Boolean).join('  /  ')
$('demo').hidden=!!sample
if(msg){$('brief').textContent=msg;for(const id of ['cards','tasks','count','scenario','calendar','shown','badge','sources'])$(id).replaceChildren();model=null;return}
const results=selected.map(s=>audit(s,d)),gaps=[],checks=[],open=new Set([...document.querySelectorAll('#cards details[open]')].map(x=>x.id))
const models=selected.map((s,i)=>{
let sections=['r','p','g'].map((k,j)=>{
const rows=results[i][k];if(!j&&['jmu','vcu','odu','umd','rutgers'].includes(s.id)){const event=cutoff(s,d);rows.push(['',(event.provisional?'Projected application date · verify ':'Application date · ')+event.iso+'. Check separate material deadlines.'])}const state=['bad','warn','ok'].find(v=>rows.some(([a])=>a===v))||''
for(const [v,t] of rows)if(v==='bad'||v==='warn')(v==='bad'?gaps:checks).push(s.name+' · '+t)
return {title:names[j],state,raw:rows,rows:rows.map(([v,t])=>tags[v]+' - '+t)}
})
return {name:s.name,campus:s.full,sections,links:s.sources.filter((_,n)=>biz||(n!==2&&!((s.id==='uva'||s.id==='odu')&&n===3))).map(([label,u])=>({label,url:'https://'+u}))}
})
const today=new Date(),localDay=new Date(today-today.getTimezoneOffset()*60000).toISOString().slice(0,10)
const dates=selected.map(s=>cutoff(s,d)).sort((a,b)=>(a.iso||'9999').localeCompare(b.iso||'9999'))
const past=dates.filter(x=>x.iso&&x.iso<localDay).map(x=>x.name).join(', ')
const actions=[...(past?[past+' · Published dates have passed. Ask about availability before applying.']:[]),...gaps,...checks,'Confirm deadlines and major availability for '+d.term+' '+d.year+' with each admissions office.','Request a written transfer evaluation and map remaining courses by semester.']
const fmt=iso=>new Date(iso+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})
$('calendar').innerHTML='<div class=line><h2>Application dates</h2><button id=exportDates>Download calendar ↓</button></div><p>'+(dates[0].provisional?'Projected from current dates. Confirm your cycle before relying on these reminders.':'Check program exceptions and supporting documents separately. Select a school to verify its date.')+'</p>'+dates.map(x=>'<div class=deadline><a target=_blank rel=noopener href="'+x.link+'">'+x.name+' ↗</a><time>'+(x.iso?fmt(x.iso)+(x.iso<localDay?' · Passed':''):'Confirm date')+'</time><small>'+x.detail+'</small></div>').join('')
$('exportDates').onclick=()=>{
const stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z'
const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Vela//Transfer Planner//EN',...dates.filter(x=>x.iso&&x.iso>=localDay).flatMap(x=>['BEGIN:VEVENT','UID:'+x.name.replace(/[^A-Za-z]/g,'')+x.iso+'@vela.local','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+x.iso.replaceAll('-',''),'SUMMARY:'+(x.provisional?'Verify date - ':'')+x.name+' transfer application - '+x.cycle,'URL:'+x.link,'END:VEVENT']),'END:VCALENDAR']
const url=URL.createObjectURL(new Blob([lines.map(l=>l.replace(/(.{72})(?=.)/g,'$1\r\n ')).join('\r\n')+'\r\n'],{type:'text/calendar'})),a=document.createElement('a');a.href=url;a.download='Vela-'+d.term+'-'+d.year+'.ics';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)}
$('exportDates').disabled=dates.every(x=>!x.iso||x.iso<localDay)
const lead=blank?'Build a transfer plan':gaps.length?gaps.length+' planning '+(gaps.length===1?'gap':'gaps')+' to address':checks.length?'Verify the remaining details':'No gaps in these checks'
$('brief').innerHTML='<small>'+d.term+' '+d.year+' &nbsp; / &nbsp; '+d.track+'</small><h1>'+lead+'</h1><p>'+(blank?'Enter the academic history and intended timeline.':past?past+' · Check late application options.':[d.gpa!=null?d.gpa+' GPA':null,d.att!=null?d.att+' attempted credits':null,d.terms?d.terms+' semesters planned':null,checks.length+' to verify'].filter(Boolean).join(' &nbsp;·&nbsp; '))+'</p>'
const schoolHead=(name,i)=>'<div class=school style="--ink:'+selected[i].ink+'"><span aria-hidden=true>'+selected[i].abbr+'</span><div><h3>'+name+'</h3><small>'+(biz?selected[i].program:selected[i].full.split(' · ')[1]||'University review')+'</small></div></div>'
$('sources').innerHTML=models.map(({name,links},i)=>'<article>'+schoolHead(name,i)+'<div class=pad><small>Checked '+date+'</small>'+links.map(l=>'<a rel=noopener target=_blank href="'+l.url+'">'+l.label+' ↗</a>').join('')+'</div></article>').join('')
$('cards').innerHTML=models.map(({name,sections},i)=>{
const all=sections.flatMap(g=>g.raw),issue=all.find(r=>r[0]==='bad')||all.find(r=>r[0]==='warn')
let next=issue?.[1]||'Confirm remaining major and degree requirements.'
if(next.includes('McIntire')&&next.includes('short')&&next.includes('semester'))next='Allow '+(6-d.terms)+' more semester'+(d.terms===5?'':'s')+' for McIntire’s three-year sequence.'
if(next.includes('ACIS 2115')&&issue[0]==='bad')next='Plan ACIS 2115 or confirm an approved accounting equivalent before transfer.'
return '<article>'+schoolHead(name,i)+sections.map(({title,state,raw},j)=>{
const id='sec'+i+j
return '<details id="'+id+'" '+(expanded||open.has(id)?'open':'')+'><summary>'+title+'<b class="'+state+'">'+(j===1&&!biz?'Not assessed':state==='ok'&&j===2?'Minimum met':tags[state])+'</b></summary>'+raw.map(([v,t])=>'<p><i class="'+v+'">'+icons[v]+'</i>'+t+'</p>').join('')+'</details>'}).join('')+'<div class=focus><small>NEXT STEP</small>'+next+'</div></article>'}).join('')
const label=selected.map(s=>s.abbr).join('/')+' · '+d.term+' '+d.year+' · '+d.track+' · '+(d.terms||'?')+' semesters × '+(d.load||'?')+' credits'
const baselineData={label,gaps,checks,capacity:cap(d)}
const delta=base&&cap(d)!=null&&base.capacity!=null?cap(d)-base.capacity:null
const change=base?[...base.gaps.filter(g=>!gaps.includes(g)&&selected.some(s=>g.startsWith(s.name+' · '))).map(g=>'No longer flagged: '+g),...gaps.filter(g=>!base.gaps.includes(g)).map(g=>'New finding: '+g)]:[]
$('scenario').innerHTML=blank?'Complete the profile to compare timelines.':'<div><h3>'+(base?'Compare with pinned plan':'What if the timeline changes?')+'</h3><p>'+(base?'Pinned · '+escapeText(base.label)+' · '+base.gaps.length+(base.gaps.length===1?' gap':' gaps')+'<br>Current · '+label+' · '+gaps.length+(gaps.length===1?' gap':' gaps'):'Pin this plan, then adjust the entry term, coursework or semester load to see which gaps change.')+'</p>'+(delta?'<p><strong>'+Math.abs(delta)+' '+(delta>0?'more':'fewer')+' planned credits after transfer</strong></p>':'')+(base?(change.length?change.map(s=>'<p>'+escapeText(s)+'</p>').join(''):'<small>No change in flagged gaps.</small>'):'')+'</div><button id=pin>'+(base?'Unpin plan':'Pin current plan')+'</button>'+(base?'<button id=adjust>Adjust timeline →</button>':'')
if(!blank)$('pin').onclick=()=>{base=base?null:baselineData;dirty=true;render()}
if(base&&!blank)$('adjust').onclick=()=>{show('profile');$('group3').open=true;$('terms').focus()}
$('tasks').replaceChildren()
function instruction(a){
if(a.includes('McIntire')&&a.includes('semesters')&&a.includes('short'))return 'UVA · Discuss extending the plan to six semesters for Commerce.'
if(a.includes('ACIS 2115')&&a.includes('not met'))return 'Virginia Tech · Confirm a path to ACIS 2115 before transfer, including VCCS ACC 211 if applicable.'
if(a.endsWith(' — confirm.'))return 'Verify with '+a.replace(' · ', ' — ').replace(' — confirm.','.')
return a
}
const token=a=>[d.term,d.year,d.track,a].join('|')
const filter=$('filterSchool'),statusFilter=$('filterStatus'),previous=filter.value
filter.replaceChildren(new Option('All schools',''),...selected.map(s=>new Option(s.name,s.name)))
if(selected.some(s=>s.name===previous))filter.value=previous
function refine(){
let shown=0
Array.from($('tasks').children).forEach((row,i)=>{
const a=actions[i],reviewed=done.has(token(a)),state=statusFilter.value
row.hidden=!!((filter.value&&!a.startsWith(filter.value+' · '))||(state==='Open tasks'&&reviewed)||(state==='Reviewed'&&!reviewed)||(state==='Gaps'&&!gaps.includes(a)))
if(!row.hidden)shown++
})
$('shown').textContent=blank?'':shown?shown+(shown===1?' matching task':' matching tasks'):'No matching tasks. Try another filter.'
}
filter.onchange=statusFilter.onchange=refine
function progress(){refine();const n=actions.filter(a=>done.has(token(a))).length;$('count').textContent=blank?'':n+' of '+actions.length+' reviewed';$('badge').textContent=blank?'':actions.length-n}
if(blank)$('tasks').textContent='Your review items will appear here.'
else actions.forEach((a,i)=>{
const id=token(a),row=document.createElement('div'),l=document.createElement('label'),c=document.createElement('input'),who=document.createElement('select'),when=document.createElement('input')
row.className='task';c.type='checkbox';c.checked=done.has(id)
who.innerHTML='<option>Counselor</option><option>Student</option><option>Family</option>';who.value=assignments[id]?.owner||(/syllabus|coursework|ACIS|writing/i.test(a)?'Student':'Counselor')
when.type='date';when.value=assignments[id]?.due||'';who.setAttribute('aria-label','Owner for task '+(i+1));when.setAttribute('aria-label','Due date for task '+(i+1))
c.onchange=()=>{c.checked?done.add(id):done.delete(id);dirty=true;progress();$('status').textContent='Unsaved changes';$('notice').textContent='Review recorded. The underlying policy check still applies.'}
who.onchange=when.onchange=()=>{assignments[id]={owner:who.value,due:when.value};dirty=true;$('status').textContent='Unsaved changes';$('notice').textContent='Save the case to keep assignments.'}
l.append(c,instruction(a));row.append(l,who,when);$('tasks').append(row)
})
progress()
const ordered=[...actions].sort((a,b)=>{
const priority=a=>gaps.includes(a)||a.includes('Published dates have passed')?0:assignments[token(a)]?.due?1:2
return priority(a)-priority(b)||(assignments[token(a)]?.due||'9999').localeCompare(assignments[token(b)]?.due||'9999')
})
const priorities=ordered.slice(0,4).map(a=>{const item=assignments[token(a)];return [item?.owner||(/syllabus|coursework|ACIS|writing/i.test(a)?'Student':'Counselor'),item?.due,a].filter(Boolean).join(' · ')})
model={dates,brand:$('brand').value,followup:$('followup').value,title:'Transfer strategy',subtitle:['Sources checked '+date,sample,code||'Anonymous',d.term+' '+d.year,d.track,checks.length?'Review pending':''].filter(Boolean).join(' | '),date:new Date().toLocaleDateString('en-US'),profile:Object.entries(fields).slice(3,22).filter(([k])=>relevant(k)).map(([k,[l]])=>l+' — '+(d[k]??'Unknown')),actions:priorities,remaining:Math.max(actions.length-4,0),schools:models,notes:$('notes').value}
}
function loadCase({data,picks:ids,mode='',notes='',reviewed=[],extra={},tasks={},baseline=null}){
form.reset();$('filterStatus').selectedIndex=0;$('filterSchool').selectedIndex=0;picks=ids||initial.slice();$('picker').open=!data.track&&!ids;for(const k of ['private','brand','followup'])$(k).value=extra[k]??(k==='brand'?activeProfile.brand||'':'');assignments=tasks;base=baseline;expanded=false;$('expand').textContent='Show all checks';$('cards').replaceChildren();for(let [k,v] of Object.entries(data))if(k in fields||k==='code')$(k).value=v??''
$('notes').value=notes;sample=mode;done=new Set(reviewed);dirty=false;show(data.track?'compare':'profile');$('notice').textContent='';render()
}
function replaceCase(x){if(!dirty||confirm('Discard unsaved changes?')){loadCase(x);$('modal').close()}}
$('demo').onclick=()=>replaceCase({data:demoData,mode:'Example'})
$('clearAll').onclick=()=>replaceCase({data:{}})
form.oninput=()=>{dirty=true;if(sample)sample='Edited example';$('notice').textContent='';render()}
form.onsubmit=e=>e.preventDefault()
const finish=document.createElement('button');finish.type='button';finish.className='primary end';finish.textContent='See my comparison →';finish.onclick=()=>{show('compare');$('picker').open=false;$('compare').scrollIntoView()};form.append(finish)
for(const id of ['notes','brand','private','followup'])$(id).oninput=()=>{dirty=true;$('notice').textContent='';render()}
$('expand').onclick=()=>{expanded=!expanded;document.querySelectorAll('#cards details').forEach(x=>x.open=expanded);$('expand').textContent=expanded?'Collapse all':'Show all checks'}
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}})
const key=caseKey
function records(){return JSON.parse(localStorage.getItem(key)||'[]')}
$('save').onclick=()=>{let code=$('code').value;if(!code){code='Plan-'+crypto.randomUUID().slice(0,8);$('code').value=code}
try{let all=records();if(all.some(x=>x.data.code===code)&&!confirm('Overwrite saved case '+code+'?'))return
localStorage.setItem(key,JSON.stringify([{picks,data:{...values(),code},notes:$('notes').value,mode:sample,reviewed:[...done],tasks:assignments,baseline:base,extra:{private:$('private').value,brand:$('brand').value,followup:$('followup').value}},...all.filter(x=>x.data.code!==code)]));dirty=false;render();$('notice').textContent='Saved on this browser. Change the code to save a second scenario.'}catch{$('notice').textContent='Browser storage unavailable. Download your PDF instead.'}}
$('library').onclick=()=>{let list=$('list');list.replaceChildren();try{let all=records();if(!all.length)list.textContent='No cases saved yet.'
all.sort((a,b)=>(a.extra?.followup||'9999').localeCompare(b.extra?.followup||'9999')).forEach(x=>{let row=document.createElement('div'),btn=document.createElement('button'),del=document.createElement('button');row.className='case';btn.textContent=[x.mode,x.data.code,x.data.term,x.data.year,x.extra?.followup?'Meet '+x.extra.followup:''].filter(Boolean).join(' · ');btn.onclick=()=>replaceCase(x);del.textContent='Delete';del.onclick=()=>{if(confirm('Delete saved copy of '+x.data.code+'?')){localStorage.setItem(key,JSON.stringify(all.filter(y=>y!==x)));$('library').click()}};row.append(btn,del);list.append(row)})}catch{list.textContent='Browser storage unavailable.'}$('modal').showModal()}
$('closeModal').onclick=()=>$('modal').close()
$('report').onclick=()=>{render();if(!model||$('report').disabled)return;$('downloadNote').textContent='Report content preview. Private notes are excluded.'
if(window.reportURL)URL.revokeObjectURL(window.reportURL);const url=window.reportURL=URL.createObjectURL(new Blob([makePDF(model)],{type:'application/pdf'}))
$('pdfLink').href=url;$('pdfLink').download='Vela-'+($('code').value||'audit')+'.pdf'
const frame=$('previewFrame');frame.replaceChildren()
function line(tag,t,url){const n=document.createElement(tag);n.textContent=t;if(url){n.href=url;n.target='_blank';n.rel='noopener'}frame.append(n)}
line('h2',model.brand||'Transfer strategy');line('small',model.subtitle);if(model.followup)line('p','Next meeting · '+model.followup);line('h3','Meeting priorities');model.actions.forEach((a,i)=>line('p',(i+1)+'. '+a))
if(model.remaining)line('small',model.remaining+' more items in the action plan. All checks appear below.');if(model.notes){line('h3','Advising notes');line('p',model.notes)}
line('h3','Academic profile');model.profile.forEach(a=>line('p',a))
model.schools.forEach(s=>{line('h2',s.campus||s.name);s.sections.forEach(g=>{line('h3',g.title);g.rows.forEach(r=>line('p',r))});s.links.forEach(l=>line('a',l.label+' ↗',l.url))})
frame.scrollTop=0;$('pdfModal').showModal()}
$('dismiss').onclick=()=>$('pdfModal').close()
$('pdfLink').onclick=()=>{$('downloadNote').textContent='Check Downloads for '+$('pdfLink').download+'. If your in-app browser blocks downloads, use Chrome.'}
const query=new URLSearchParams(location.search)
if(query.has('case')){
const saved=localRead(key,[]).find(c=>c.data.code===query.get('case'))
loadCase(saved||{data:{}})
if(!saved)$('notice').textContent='That case is unavailable in this profile. Check My workspace.'
}else if(query.has('new')){const id=query.get('school');loadCase({data:{},picks:schools.some(s=>s.id===id)?[id]:undefined})}
else loadCase({data:demoData,mode:'Example'})
window.addEventListener('pageshow',e=>{if(e.persisted&&selectedProfile().id!==activeProfile.id)location.reload()})
