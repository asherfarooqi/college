const get=id=>document.getElementById(id)
function add(parent,tag,text,style){const el=document.createElement(tag);el.textContent=text;if(style)el.className=style;parent.append(el);return el}
if(get('schoolList')){
const overviews=[
['University of Virginia','Check 24 transferable credits and a full year since high school by entry. AP and dual enrollment do not count toward that minimum.','McIntire admits transfers in fall. Its three-year Commerce sequence can extend a two-year plan.'],
['Virginia Tech','The transfer route uses 12 attempted post-high-school credits, including coursework in progress.','Check the Pamplin roadmap for calculus, economics and accounting. At least 25% of the degree must be earned at Virginia Tech.'],
['William & Mary','Confirm post-high-school college attendance, no prior bachelor’s degree and eligibility to return to the last full-time college.','Mason has a separate application after at least one semester at William & Mary. Plan for 60 credits in residence, including 15 in the concentration.']]
schools.forEach((s,i)=>{const row=add(get('schoolList'),'section','','box split');row.id=['uva','vt','wm'][i];const info=add(row,'div',''),links=add(row,'div','');add(info,'h2',overviews[i][0]);add(info,'p',overviews[i][1]);add(info,'p',overviews[i][2]);add(links,'small','Sources checked '+date);s.sources.forEach(([name,url])=>{const a=add(links,'a',name+' ↗');a.href='https://'+url;a.target='_blank';a.rel='noopener'})})
}
if(get('cases')){
const dialog=get('profiles')
get('welcome').textContent=activeProfile.label
const data=localRead(caseKey,[]).sort((a,b)=>(a.extra?.followup||'9999').localeCompare(b.extra?.followup||'9999'))
const now=new Date(),today=new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,10)
const meetings=data.filter(c=>c.extra?.followup>=today)
for(const [title,n] of [['Saved plans',data.length],['Upcoming meetings',meetings.length],['Next meeting',meetings[0]?.extra.followup||'None set']]){const box=add(get('metrics'),'div','');add(box,'small',title);add(box,'h2',n)}
function draw(){
const list=get('cases');list.replaceChildren()
const rows=data.filter(c=>[c.data.code,c.data.track,c.data.term,c.data.year].join(' ').toLowerCase().includes(get('find').value.trim().toLowerCase()))
if(!rows.length)add(list,'p',data.length?'No matching plans.':'No saved plans yet. Start a new plan and select Save case to return to it here.','empty')
for(const c of rows){const row=add(list,'div','','line saved'),left=add(row,'div','');add(left,'h3',c.data.code+(c.mode?' · '+c.mode:''));add(left,'p',c.data.track+' · '+c.data.term+' '+c.data.year);add(row,'small',c.extra?.followup?'Meeting · '+c.extra.followup:'No meeting set');const a=add(row,'a','Open plan →');a.href='TransferIQ.html?case='+encodeURIComponent(c.data.code)}
}
draw();get('find').oninput=draw
function select(id){try{localStorage.setItem('transferiq.active',JSON.stringify(id));location.reload()}catch{get('feedback').textContent='Storage unavailable. Enable browser storage to use profiles.'}}
for(const p of profiles()){const row=add(get('choices'),'div','','line saved');add(row,'span',p.label+' · '+p.role);const b=add(row,'button',p.id===activeProfile.id?'Current':'Switch');b.disabled=p.id===activeProfile.id;b.onclick=()=>select(p.id)}
get('manage').onclick=()=>dialog.showModal();get('exit').onclick=()=>dialog.close()
get('role').onchange=()=>get('practice').disabled=get('role').value==='Student'
get('create').onsubmit=e=>{e.preventDefault();const label=get('nickname').value.trim();if(!label||profiles().some(p=>p.label.toLowerCase()===label.toLowerCase())){get('feedback').textContent='Choose a unique, nonempty profile label.';return}
try{const item={id:crypto.randomUUID(),label,role:get('role').value,brand:get('practice').disabled?'':get('practice').value.trim()};localStorage.setItem(profileStore,JSON.stringify([...profiles().slice(1),item]));select(item.id)}catch{get('feedback').textContent='This browser could not save a local profile.'}}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
}
