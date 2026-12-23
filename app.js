const $=id=>document.getElementById(id), form=$('f'), fields={}, yes=['Unknown','Yes','No']
const groups=[
['Entry plan',[['term','Term',['Fall','Spring']],['year','Year',['2027','2028','2029']],['track','Program',['University only','Business']]]],
['College history',[['months','Months from HS graduation to entry',600],['att','Credits attempted, including ongoing',1000],['uva','UVA transferable credits, including ongoing',1000],['gpa','Cumulative GPA (4.0 scale)',4],['attended','Attended college after high school?'],['degree','Bachelor’s already earned?'],['first','In first college semester?'],['fallCredits','UVA credits completed by fall end',1000]],'Semester credits after high school only. Exclude AP and dual enrollment. Leave uncertain values blank.'],
['Academic standing',[['standing','Good standing at all colleges?'],['recent','Good standing at latest college?'],['returnable','Good standing and eligible to return at last full-time college?']]],
['Graduation plan',[['terms','Target semesters after transfer',40],['load','Planned credits per semester',40],['total','VT degree credits required',500],['two','Two-year credits to apply at VT',1000]]],
['Business coursework',[['writing','UVA · First Writing'],['micro','UVA · Microeconomics'],['intro','UVA · Introduction to Business'],['calc','VT · Calculus-based course'],['econ','VT · ECON 2005 or 2006'],['acct','VT · ACIS 2115']],'Mark Yes only for a confirmed requirement. Use Unknown for pending equivalency reviews.']]
groups.forEach(([title,items,hint],i)=>{
let content=items.map(([id,label,t=yes])=>{fields[id]=[label,t];return '<label id="wrap'+id+'">'+label+(Array.isArray(t)?'<select id="'+id+'">'+t.map(x=>'<option>'+x+'</option>').join('')+'</select>':'<input type=number id="'+id+'" min="'+(['terms','load','total'].includes(id)?1:0)+'" max="'+t+'" step="'+(['months','terms'].includes(id)?1:.01)+'">')+'</label>'}).join('')
if(!i)$('setup').innerHTML='<label>Case code<input id=code maxlength=20 placeholder=VA-102></label>'+content
else form.insertAdjacentHTML('beforeend','<details id="group'+i+'" '+(i===1?'open':'')+'><summary>'+title+'</summary><div class=pad><small>'+(hint||'')+'</small><div class=fields>'+content+'</div></div></details>')
})
let assignments={},base=null,current='compare'
const escapeText=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function show(page){current=page;for(const tab of document.querySelectorAll('[data-page]')){const on=tab.dataset.page===page;tab.classList.toggle('active',on);$(tab.dataset.page).hidden=!on}}
document.querySelectorAll('[data-page]').forEach(t=>t.onclick=()=>show(t.dataset.page))
$('edit').onclick=()=>show('profile');$('return').onclick=()=>show('compare')
let sample='',done=new Set(),expanded=false,model,dirty=false
const demoData={track:'Business',term:'Fall',year:'2027',months:16,att:32,uva:24,gpa:3.35,standing:'Yes',recent:'Yes',returnable:'Yes',attended:'Yes',degree:'No',terms:4,load:15,total:120,two:30,writing:'Yes',micro:'Yes',calc:'Yes',econ:'Yes',acct:'No',code:'VA-102'}
function values(){return Object.fromEntries(Object.entries(fields).map(([k,[,t]])=>[k,Array.isArray(t)?$(k).value:$(k).value===''?null:+$(k).value]))}
const names=['University entry','Program','Graduation plan'],tags={bad:'Gap',warn:'Verify',ok:'Met','':'Info'},icons={bad:'!',warn:'?',ok:'✓','':'•'}
function render(){
const d=values(),biz=d.track==='Business',spring=d.term==='Spring',code=$('code').value
$('group4').hidden=!biz;$('wrapfirst').hidden=$('wrapfallCredits').hidden=!spring
const relevant=k=>(spring||!['first','fallCredits'].includes(k))&&(biz||!['writing','micro','intro','calc','econ','acct'].includes(k))
let err=Object.keys(fields).filter(relevant).find(k=>!$(k).validity.valid)
let msg=err?'Check '+fields[err][0]+' (range '+$(err).min+'–'+$(err).max+').':code&&!/^[a-zA-Z0-9_-]+$/.test(code)?'Use letters, digits, underscores or hyphens in the case code.':d.att!=null&&(d.uva>d.att||d.two>d.att||spring&&d.fallCredits>d.att)?'UVA and two-year credits cannot exceed attempted hours.':d.attended==='No'&&(d.att>0||d.uva>0||spring&&d.fallCredits>0)?'Check attendance against attempted credits.':d.standing==='Yes'&&d.recent==='No'?'Check latest standing against all colleges.':''
$('error').textContent=msg
let blank=!Object.keys(fields).slice(3).filter(relevant).some(k=>d[k]!=null&&d[k]!=='Unknown')
$('save').disabled=$('report').disabled=!!msg||blank
$('status').textContent=[activeProfile.label,sample||'Case',code||'Anonymous',dirty?'Unsaved changes':''].filter(Boolean).join('  /  ')
$('demo').hidden=!!sample
if(msg){$('brief').textContent=msg;for(const id of ['cards','tasks','count','scenario','badge','sources'])$(id).replaceChildren();model=null;return}
const results=schools.map(s=>audit(s,d)),gaps=[],checks=[],open=new Set([...document.querySelectorAll('#cards details[open]')].map(x=>x.id))
const models=schools.map((s,i)=>{
let sections=['r','p','g'].map((k,j)=>{
const rows=results[i][k],state=['bad','warn','ok'].find(v=>rows.some(([a])=>a===v))||''
for(const [v,t] of rows)if(v==='bad'||v==='warn')(v==='bad'?gaps:checks).push(s.name+' · '+t)
return {title:names[j],state,raw:rows,rows:rows.map(([v,t])=>tags[v]+' - '+t)}
})
return {name:s.name,sections,links:s.sources.filter((_,n)=>biz||(n!==2&&!(i===0&&n===3))).map(([label,u])=>({label,url:'https://'+u}))}
})
const due=new Date(+d.year-(spring?1:0),spring?9:2,2);const actions=[...(new Date()>=due?['The published application deadline has passed. Choose a later term or contact admissions.']:[]),...gaps,...checks,'Confirm deadlines and major availability for '+d.term+' '+d.year+' with each admissions office.','Request a written transfer evaluation and map remaining courses by semester.']
const past=new Date()>=due
const lead=blank?'Build a transfer plan':gaps.length?gaps.length+' planning '+(gaps.length===1?'gap':'gaps')+' to address':checks.length?'Verify the remaining details':'No gaps in these checks'
$('brief').innerHTML='<small>'+d.term+' '+d.year+' &nbsp; / &nbsp; '+d.track+'</small><h1>'+lead+'</h1><p>'+(blank?'Enter the academic history and intended timeline.':past?'Application deadline passed. Review a later term.':[d.gpa!=null?d.gpa+' GPA':null,d.att!=null?d.att+' attempted credits':null,d.terms?d.terms+' semesters planned':null,checks.length+' to verify'].filter(Boolean).join(' &nbsp;·&nbsp; '))+'</p>'
const schoolHead=(name,i)=>'<div class=school style="--ink:'+['#a34d28','#812a48','#246456'][i]+'"><span aria-hidden=true>'+['VA','VT','W&M'][i]+'</span><div><h3>'+name+'</h3><small>'+(biz?['McIntire · Commerce','Pamplin · Business','Mason · Business'][i]:'University review')+'</small></div></div>'
$('sources').innerHTML=models.map(({name,links},i)=>'<article>'+schoolHead(name,i)+'<div class=pad><small>Checked '+date+'</small>'+links.map(l=>'<a rel=noopener target=_blank href="'+l.url+'">'+l.label+' ↗</a>').join('')+'</div></article>').join('')
$('cards').innerHTML=models.map(({name,sections},i)=>{
const all=sections.flatMap(g=>g.raw),issue=all.find(r=>r[0]==='bad')||all.find(r=>r[0]==='warn')
let next=issue?.[1]||'Confirm remaining major and degree requirements.'
if(next.includes('McIntire')&&next.includes('short')&&next.includes('semester'))next='Allow '+(6-d.terms)+' more semester'+(d.terms===5?'':'s')+' for McIntire’s three-year sequence.'
if(next.includes('ACIS 2115')&&issue[0]==='bad')next='Plan ACIS 2115 or confirm an approved accounting equivalent before transfer.'
return '<article>'+schoolHead(name,i)+sections.map(({title,state,raw},j)=>{
const id='sec'+i+j
return '<details id="'+id+'" '+(expanded||open.has(id)?'open':'')+'><summary>'+title+'<b class="'+state+'">'+(j===1&&!biz?'Not assessed':state==='ok'&&j===2?'Minimum met':tags[state])+'</b></summary>'+raw.map(([v,t])=>'<p><i class="'+v+'">'+icons[v]+'</i>'+t+'</p>').join('')+'</details>'}).join('')+'<div class=focus><small>NEXT STEP</small>'+next+'</div></article>'}).join('')
const label=d.term+' '+d.year+' · '+d.track+' · '+(d.terms||'?')+' semesters × '+(d.load||'?')+' credits'
const baselineData={label,gaps,checks,capacity:cap(d)}
const delta=base&&cap(d)!=null&&base.capacity!=null?cap(d)-base.capacity:null
const change=base?[...base.gaps.filter(g=>!gaps.includes(g)).map(g=>'No longer flagged: '+g),...gaps.filter(g=>!base.gaps.includes(g)).map(g=>'New finding: '+g)]:[]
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
function progress(){const n=actions.filter(a=>done.has(token(a))).length;$('count').textContent=blank?'':n+' of '+actions.length+' reviewed';$('badge').textContent=blank?'':actions.length-n}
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
const priority=a=>gaps.includes(a)||a.includes('deadline has passed')?0:assignments[token(a)]?.due?1:2
return priority(a)-priority(b)||(assignments[token(a)]?.due||'9999').localeCompare(assignments[token(b)]?.due||'9999')
})
const priorities=ordered.slice(0,4).map(a=>{const item=assignments[token(a)];return [item?.owner||(/syllabus|coursework|ACIS|writing/i.test(a)?'Student':'Counselor'),item?.due,a].filter(Boolean).join(' · ')})
model={brand:$('brand').value,followup:$('followup').value,title:'Transfer strategy',subtitle:['Sources checked '+date,sample,code||'Anonymous',d.term+' '+d.year,d.track,checks.length?'Review pending':''].filter(Boolean).join(' | '),date:new Date().toLocaleDateString('en-US'),profile:Object.entries(fields).slice(3,18).filter(([k])=>spring||!['first','fallCredits'].includes(k)).map(([k,[l]])=>l+' — '+(d[k]??'Unknown')),actions:priorities,remaining:Math.max(actions.length-4,0),schools:models,notes:$('notes').value}
}
function loadCase({data,mode='',notes='',reviewed=[],extra={},tasks={},baseline=null}){
form.reset();for(const k of ['private','brand','followup'])$(k).value=extra[k]??(k==='brand'?activeProfile.brand||'':'');assignments=tasks;base=baseline;expanded=false;$('expand').textContent='Show all checks';$('cards').replaceChildren();for(let [k,v] of Object.entries(data))if(k in fields||k==='code')$(k).value=v??''
$('notes').value=notes;sample=mode;done=new Set(reviewed);dirty=false;show(data.track?'compare':'profile');$('notice').textContent='';render()
}
function replaceCase(x){if(!dirty||confirm('Discard unsaved changes?')){loadCase(x);$('modal').close()}}
$('demo').onclick=()=>replaceCase({data:demoData,mode:'Example'})
$('clearAll').onclick=()=>replaceCase({data:{}})
form.oninput=()=>{dirty=true;if(sample)sample='Edited example';$('notice').textContent='';render()}
form.onsubmit=e=>e.preventDefault()
for(const id of ['notes','brand','private','followup'])$(id).oninput=()=>{dirty=true;$('notice').textContent='';render()}
$('expand').onclick=()=>{expanded=!expanded;document.querySelectorAll('#cards details').forEach(x=>x.open=expanded);$('expand').textContent=expanded?'Collapse all':'Show all checks'}
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}})
const key=caseKey
function records(){return JSON.parse(localStorage.getItem(key)||'[]')}
$('save').onclick=()=>{let code=$('code').value;if(!code){$('notice').textContent='Add a case code to save.';show('profile');$('code').focus();return}
try{let all=records();if(all.some(x=>x.data.code===code)&&!confirm('Overwrite saved case '+code+'?'))return
localStorage.setItem(key,JSON.stringify([{data:{...values(),code},notes:$('notes').value,mode:sample,reviewed:[...done],tasks:assignments,baseline:base,extra:{private:$('private').value,brand:$('brand').value,followup:$('followup').value}},...all.filter(x=>x.data.code!==code)]));dirty=false;render();$('notice').textContent='Saved on this browser. Change the code to save a second scenario.'}catch{$('notice').textContent='Browser storage unavailable. Download your PDF instead.'}}
$('library').onclick=()=>{let list=$('list');list.replaceChildren();try{let all=records();if(!all.length)list.textContent='No cases saved yet.'
all.sort((a,b)=>(a.extra?.followup||'9999').localeCompare(b.extra?.followup||'9999')).forEach(x=>{let row=document.createElement('div'),btn=document.createElement('button'),del=document.createElement('button');row.className='case';btn.textContent=[x.mode,x.data.code,x.data.term,x.data.year,x.extra?.followup?'Meet '+x.extra.followup:''].filter(Boolean).join(' · ');btn.onclick=()=>replaceCase(x);del.textContent='Delete';del.onclick=()=>{if(confirm('Delete saved copy of '+x.data.code+'?')){localStorage.setItem(key,JSON.stringify(all.filter(y=>y!==x)));$('library').click()}};row.append(btn,del);list.append(row)})}catch{list.textContent='Browser storage unavailable.'}$('modal').showModal()}
$('closeModal').onclick=()=>$('modal').close()
$('report').onclick=()=>{render();if(!model||$('report').disabled)return;$('downloadNote').textContent='Report content preview. Private notes are excluded.'
if(window.reportURL)URL.revokeObjectURL(window.reportURL);const url=window.reportURL=URL.createObjectURL(new Blob([makePDF(model)],{type:'application/pdf'}))
$('pdfLink').href=url;$('pdfLink').download='TransferIQ-'+($('code').value||'audit')+'.pdf'
const frame=$('previewFrame');frame.replaceChildren()
function line(tag,t,url){const n=document.createElement(tag);n.textContent=t;if(url){n.href=url;n.target='_blank';n.rel='noopener'}frame.append(n)}
line('h2',model.brand||'Transfer strategy');line('small',model.subtitle);if(model.followup)line('p','Next meeting · '+model.followup);line('h3','Meeting priorities');model.actions.forEach((a,i)=>line('p',(i+1)+'. '+a))
if(model.remaining)line('small',model.remaining+' more items in the action plan. All checks appear below.');if(model.notes){line('h3','Advising notes');line('p',model.notes)}
line('h3','Academic profile');model.profile.forEach(a=>line('p',a))
model.schools.forEach(s=>{line('h2',s.name);s.sections.forEach(g=>{line('h3',g.title);g.rows.forEach(r=>line('p',r))});s.links.forEach(l=>line('a',l.label+' ↗',l.url))})
frame.scrollTop=0;$('pdfModal').showModal()}
$('dismiss').onclick=()=>$('pdfModal').close()
$('pdfLink').onclick=()=>{$('downloadNote').textContent='Check Downloads for '+$('pdfLink').download+'. If your in-app browser blocks downloads, use Chrome.'}
const query=new URLSearchParams(location.search)
if(query.has('case')){
const saved=localRead(key,[]).find(c=>c.data.code===query.get('case'))
loadCase(saved||{data:{}})
if(!saved)$('notice').textContent='That case is unavailable in this profile. Check My workspace.'
}else if(query.has('new'))loadCase({data:{}})
else loadCase({data:demoData,mode:'Example'})
window.addEventListener('pageshow',e=>{if(e.persisted&&selectedProfile().id!==activeProfile.id)location.reload()})
