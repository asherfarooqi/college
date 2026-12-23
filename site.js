const get=id=>document.getElementById(id)
function add(parent,tag,text,style){const el=document.createElement(tag);el.textContent=text;if(style)el.className=style;parent.append(el);return el}
if(get('shortcuts')){add(get('shortcuts'),'span','Explore a school');for(const s of schools)add(get('shortcuts'),'a',s.name).href='schools.html#'+s.id}
if(get('schoolList')){
const overviews=[
['University of Virginia','Check 24 transferable credits and a full year since high school by entry. AP and dual enrollment do not count toward that minimum.','McIntire admits transfers in fall. Its three-year Commerce sequence can extend a two-year plan.'],
['Virginia Tech','The transfer route uses 12 attempted post-high-school credits, including coursework in progress.','Check the Pamplin roadmap for calculus, economics and accounting. At least 25% of the degree must be earned at Virginia Tech.'],
['William & Mary','Confirm post-high-school college attendance, no prior bachelor’s degree and eligibility to return to the last full-time college.','Mason has a separate application after at least one semester at William & Mary. Plan for 60 credits in residence, including 15 in the concentration.']]
overviews.push(
['George Mason University','Below 24 earned credits, include a high school transcript. Mason lists a 2.5 GPA among competitive criteria.','Check the 45 upper-level hours and limits on two-year and exam credit.'],
['James Madison University','All transfer applicants need a final high school transcript or GED. A 3.0 GPA is competitive guidance.','Direct COB 300 consideration has its own 3.0 GPA and course requirements. Plan at least two regular semesters and 30 credits at JMU.'],
['Virginia Commonwealth University','Priority review starts at 24 semester credits. Below that, submit your high school transcript.','At least one quarter of the degree must be earned at VCU. Check the shared business curriculum for your concentration.'],
['Old Dominion University','Below 24 college credits, send a high school transcript. Military credits do not count toward this threshold.','Strome degree requirements vary. For example, Accounting BSBA requires at least 25% of degree credits through ODU.'])
overviews.push(
[schools[7].full,'Complete 12 semester credits after high school at a regionally accredited college. Below 30 credits, send your high school transcript.','Smith requires 45 credits by the end of the application semester and three gateway subjects. Confirm all course matches.'],
[schools[8].full,'Have final grades for at least 12 post-high-school credits by the required dates. Below 24 completed credits, submit a high school transcript.','Rutgers Business School accepts external transfers in fall only. Check four-credit precalculus and two approved foundation courses.'],
[schools[9].full,'Direct transfer to University Park requires four full-time semesters and a minimum 2.5 GPA. Other campuses have different criteria.','Verify availability for your intended Smeal major before applying. Check how 36 of the final 60 credits will be earned at Penn State.'])
schools.forEach((s,i)=>{const row=add(get('schoolList'),'section','','box split');row.id=s.id;const info=add(row,'div',''),links=add(row,'div','');add(info,'h2',overviews[i][0]);add(info,'p',overviews[i][1]);add(info,'p',overviews[i][2]);add(links,'small','Sources checked '+date);s.sources.forEach(([name,url])=>{const a=add(links,'a',name+' ↗');a.href='https://'+url;a.target='_blank';a.rel='noopener'});add(info,'a','Start a plan for '+s.name+' →','primary').href='TransferIQ.html?new&school='+s.id})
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
for(const c of rows){const row=add(list,'div','','line saved'),left=add(row,'div','');add(left,'h3',c.data.code+(c.mode?' · '+c.mode:''));add(left,'p',c.data.track+' · '+c.data.term+' '+c.data.year+' · '+schools.filter(s=>(c.picks||['uva','vt','wm']).includes(s.id)).map(s=>s.abbr).join(', '));add(row,'small',c.extra?.followup?'Meeting · '+c.extra.followup:'No meeting set');const a=add(row,'a','Open plan →');a.href='TransferIQ.html?case='+encodeURIComponent(c.data.code)}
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
