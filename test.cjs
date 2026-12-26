/* Run with node test.cjs. No dependencies or network access required.
   Exercises the policy engine only. Browser behavior, layout and PDF
   pagination are checked separately. */
'use strict'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const program = fs.readFileSync(path.join(__dirname,'rules.js'),'utf8')
const { schools, audit, date, cap, minimum, answer, cutoff, estimate, facts } =
  vm.runInNewContext(program+'\n;({schools,audit,date,cap,minimum,answer,cutoff,estimate,facts})',{}, {filename:'rules.js'})
let checks=0
const [u,v,w] = schools
const d = Object.freeze({recent:'Yes',attended:'Yes',first:'No',fallCredits:24,months:12,uva:24,att:60,standing:'Yes',degree:'No',returnable:'Yes',track:'Business',term:'Fall',terms:4,load:15,total:120,two:60})
function eq(actual, expected, label) {
  assert.equal(actual, expected, label)
  checks++
}
function match(actual, regex, label) {
  assert.match(actual, regex, label)
  checks++
}

for (const [school,patch,expected] of [
  [u,{months:11},'bad'],[u,{months:12},'ok'],[u,{months:null},'warn'],
  [u,{uva:23.99},'bad'],[u,{uva:24},'ok'],[u,{uva:null},'warn'],[u,{uva:0},'bad'],
  [u,{standing:'Unknown'},'warn'],[u,{standing:'No'},'bad'],
  [u,{uva:null,months:11},'bad'],[u,{months:null,standing:'No'},'bad'],
  [v,{att:11.99},'bad'],[v,{att:12},'ok'],[v,{att:0},'bad'],[v,{att:null},'warn'],
  [v,{gpa:2},'ok'],[v,{gpa:null},'ok'],[v,{gpa:3},'ok'],[v,{gpa:4,att:11},'bad'],
  [w,{degree:'Yes'},'bad'],[w,{degree:'Unknown'},'warn'],[w,{returnable:'Unknown'},'warn'],
  [w,{returnable:'No'},'bad'],[w,{degree:'Unknown',returnable:'No'},'bad'],
  [w,{attended:'Yes'},'ok'],[w,{attended:'Unknown'},'warn'],[w,{attended:'No'},'bad'],
  [w,{attended:'Unknown',att:120},'warn'],[w,{attended:'Yes',att:null},'ok'],
  [v,{recent:'Unknown'},'warn'],[v,{recent:'Yes',standing:'No'},'ok'],
  [u,{degree:'Yes',track:'University only'},'warn'],[u,{degree:'Unknown'},'warn'],
  [u,{degree:'Yes'},'bad'],[v,{degree:'Yes'},'warn'],[v,{recent:'No'},'bad'],
  [v,{term:'Spring',first:'Yes'},'warn'],[v,{term:'Spring',first:'No'},'ok'],
  [v,{term:'Fall',first:'Yes'},'ok'],[u,{term:'Fall',first:'Yes',fallCredits:3},'ok']
]) eq(audit(school,{...d,...patch}).status,expected,school.name+' entry '+JSON.stringify(patch))

for (const [school,patch,index,expected] of [
  [u,{},0,'bad'],[u,{terms:5},0,'bad'],[u,{terms:6},0,'ok'],[u,{terms:null},0,'warn'],
  [u,{track:'University only',terms:3},0,'bad'],[u,{track:'University only',terms:4},0,'ok'],
  [v,{},1,'ok'],[v,{two:61},1,'bad'],[v,{two:60.01},1,'bad'],[v,{two:0},1,'ok'],
  [v,{two:null},1,'warn'],[v,{total:null},1,'warn'],[v,{total:null},0,'warn'],
  [v,{terms:2},0,'ok'],[v,{terms:1},0,'bad'],[v,{load:null},0,'warn'],
  [v,{total:124,terms:2,load:15.5},0,'ok'],[v,{total:124,terms:2,load:15.49},0,'bad'],
  [w,{},0,'ok'],[w,{load:14},0,'bad'],[w,{load:14.99},0,'bad'],
  [w,{terms:null},0,'warn'],[w,{load:null},0,'warn']
]) eq(school.grad({...d,...patch})[index][0],expected,school.name+' graduation '+JSON.stringify(patch))

eq(u.business({...d,term:'Spring'})[0][0],'bad','Spring Commerce block')
eq(u.business(d)[0][0],'ok','Fall Commerce entry term')
eq(audit(u,d).status,'ok','Commerce duration gap stays separate from university entry')
eq(audit(u,{...d,track:'University only'}).p.some(row=>row[0]==='bad'),false,'General track skips Commerce checks')
for (const [patch,expected] of [
  [{first:'Yes'},'bad'],[{first:'No'},'warn'],[{first:'Unknown'},'warn'],
  [{fallCredits:23.99},'bad'],[{fallCredits:24},'warn'],[{fallCredits:null},'warn']
]) eq(audit(u,{...d,track:'University only',term:'Spring',...patch}).status,expected,'Spring UVA '+JSON.stringify(patch))
for (const [school,courses] of [[u,['writing','micro','intro']],[v,['calc','econ','acct']]]) {
  const complete={...d,...Object.fromEntries(courses.map(key=>[key,'Yes']))}
  const baseline=audit(school,complete)
  for (const course of courses) {
    for (const [value,expected] of [['No','bad'],['Unknown','warn'],[null,'warn']]) {
      const updated=audit(school,{...complete,[course]:value})
      const changed=updated.p.filter(([status],index)=>status!==baseline.p[index][0])
      eq(changed.length,1,course+' changes only its program check')
      eq(changed[0][0],expected,course+' '+value)
      eq(updated.status,baseline.status,course+' does not affect university entry')
    }
  }
}
eq(schools.length,10,'Ten universities')
match(date,/^\d{4}-\d\d-\d\d$/,'ISO verification date')
for (const [i,school] of schools.entries()) {
  const host = ['virginia.edu','vt.edu','wm.edu','gmu.edu','jmu.edu','vcu.edu','odu.edu','umd.edu','rutgers.edu','psu.edu'][i]
  for (const [label,url] of school.sources) {
    const hostname = new URL('https://'+url).hostname
    eq(hostname===host || hostname.endsWith('.'+host),true,school.name+' official domain for '+label)
  }
  eq(audit(school,{}).status,'warn',school.name+' blank profile needs verification')
  eq(audit(school,{...d,term:null}).status,'warn',school.name+' missing term')
  if(i<3)match(audit(school,d).r.flat().join(' '),/March 1\b/,school.name+' fall application deadline')
  if(i<3)match(audit(school,{...d,term:'Spring'}).r.flat().join(' '),/October 1\b/,school.name+' spring application deadline')
  eq(/NaN|undefined|Infinity/.test(JSON.stringify(audit(school,{}))),false,school.name+' no leaked placeholders')
}


for (const [n,m,expected] of [[null,null,'warn'],[null,0,'warn'],[0,null,'warn'],[0,0,'ok'],[0,1,'bad'],[1,1,'ok'],[1.01,1,'ok']]) {
  eq(minimum(n,m,'test')[0],expected,'Threshold '+n+'/'+m)
}
for (const [v,target,expected] of [['Unknown','Yes','warn'],[null,'No','warn'],['No','No','ok'],['Yes','No','bad'],['Yes','Yes','ok'],['No','Yes','bad']]) {
  eq(answer(v,'question',target)[0],expected,'Answer '+v+' vs '+target)
}
eq(cap(d),60,'Total plan capacity')
eq(cap({...d,load:null}),null,'Unknown course load')
eq(cap({...d,terms:null}),null,'Unknown timeline')
eq(cap({...d,terms:0}),null,'Zero-term plan')
eq(cap({...d,load:Infinity}),null,'Non-finite load')
eq(cap({...d,load:14.11,terms:3}),42.33,'Decimal credits are rounded for display')
eq(minimum(NaN,24,'credits')[0],'warn','Invalid number cannot pass')
eq(minimum(-1,24,'credits')[0],'warn','Negative credit input requires verification')
match(minimum(23.99,24,'credits')[1],/0\.01 short/,'Exact credit shortfall')
match(v.grad({...d,two:60.01})[1][1],/0\.01 excess/,'Exact two-year overage')
eq(w.business(d).some(row=>row[0]==='warn'),true,'Mason follow-up remains explicit')
match(w.business(d).flat().join(' '),/39 total credits/,'Mason credit target')

for(const i of [3,5,6]){
  for(const n of [null,23.99,24,25]){
    const result=schools[i].rules({...d,earned:n})
    eq(result[i===5?2:1][0],n>=24?'ok':'warn','Transcript cutoff '+i+' '+n)
  }
}
for(const gpa of [2.99,3,3.01])eq(schools[4].business({...d,gpa})[0][0],gpa<3?'bad':'ok','Direct COB 300 '+gpa)
eq(schools[4].grad({...d,terms:1})[0][0],'bad','JMU regular terms')
eq(schools[5].grad({...d,terms:2})[0][0],'ok','VCU minimum residence')
eq(new Set(schools.map(s=>s.id)).size,10,'Unique shortlist identifiers')
for(const [i,school] of schools.entries()){
 const f=cutoff(school,{term:'Fall',year:'2027'}),sp=cutoff(school,{term:'Spring',year:'2027'})
 eq(f.iso,i===9?null:'2027-'+['03-01','03-01','03-01','03-01','03-01','03-15','08-01','06-01','02-01'][i],'Fall dates')
 eq(sp.iso,i===9?null:'2026-'+['10-01','10-01','10-01','10-01','10-15','11-01','11-01','11-15','10-01'][i],'Prior-year spring date')
 eq(cutoff(school,{term:'Fall',year:'2028'}).provisional,true,'Later cycles')
}
const [maryland,rutgers,penn]=schools.slice(7)
for(const n of [11,12,29,30]){
 eq(maryland.rules({...d,umdCredits:n})[0][0],n<12?'bad':'ok','Maryland completed cutoff')
 eq(rutgers.rules({...d,ruCredits:n})[0][0],n<12?'bad':'ok','Rutgers graded cutoff')
 eq(maryland.rules({...d,umdCredits:n}).some(x=>x[1].includes('transcript')),n<30,'UMD transcript')
}
for(const n of [3,4])eq(penn.rules({...d,psuTerms:n})[2][0],n===3?'bad':'ok','University Park terms')
eq(penn.rules({...d,att:17})[0][0],'bad','Penn State attempted credits')
eq(penn.grad({...d,terms:2,load:18})[0][0],'ok','Penn State residence volume')
eq(rutgers.business({...d,term:'Spring'})[0][0],'bad','Fall only business')
eq(maryland.business({...d,gpa:2.99})[0][0],'bad','Smith GPA floor')
eq(maryland.business({...d,smithCredits:45})[1][0],'ok','Smith credits')

/* Credits brought in: they can prove a plan is too short, never that it is long enough. */
for(const s of schools){
 const at=bring=>s.grad({...d,bring}).flat().join(' ')
 match(at(32),/28 short of 120/,s.name+' credit shortfall')
 eq(/short of 120/.test(at(60)),false,s.name+' no shortfall at 60 credits')
 eq(/short of 120/.test(at(undefined)),false,s.name+' unknown credits are not a shortfall')
}
match(v.grad({...d,total:null,bring:32}).flat().join(' '),/28 short of 120/,'Virginia Tech shortfall without a degree total')

/* Graduation estimate */
const e=(id,patch)=>estimate(schools.find(s=>s.id===id),{...d,year:'2027',bring:60,...patch})
eq(e('uva').semesters,6,'McIntire takes six semesters whatever transfers')
eq(e('uva').finish,'Spring 2030','Six semesters from fall 2027')
eq(e('uva',{track:'University only'}).semesters,4,'UVA four-semester minimum')
eq(e('vt').finish,'Spring 2029','Four semesters from fall 2027')
eq(e('wm',{bring:110}).semesters,4,'W&M residence floor beats credits')
eq(e('vt',{bring:110}).semesters,2,'Virginia Tech 25% floor')
eq(e('jmu',{bring:119}).semesters,2,'JMU two-semester floor')
eq(e('gmu',{bring:32}).semesters,6,'88 credits at 15 a semester')
eq(e('gmu',{bring:32,load:18}).semesters,5,'88 credits at 18 a semester')
eq(e('gmu',{term:'Spring'}).finish,'Fall 2028','Four semesters from spring 2027')
eq(e('gmu',{bring:200}).semesters,1,'Never fewer than one semester')
eq(e('gmu',{bring:null,att:null}).semesters,null,'No estimate without credits')
eq(e('gmu',{bring:null,att:32}).semesters,6,'Attempted credits stand in for a missing total')
eq(e('uva',{bring:null,att:null}).partial,true,'Estimate marked partial without credits')
for(const s of schools)eq(facts[s.id].length,4,s.name+' comparison facts')

/* Requirements added after the December 2026 source review */
eq(rutgers.business({...d,gpa:2.99})[1][0],'bad','Rutgers Business GPA floor')
eq(rutgers.business({...d,gpa:3})[1][0],'ok','Rutgers Business GPA met')
eq(u.business({...d,uva:48}).at(-1)[0],'','McIntire credit window')
eq(u.business({...d,uva:49}).at(-1)[0],'warn','Above the McIntire credit window')
match(w.business(d).flat().join(' '),/2\.5 GPA/,'Mason GPA')
const language=(term,year)=>/classical language/.test(v.rules({...d,term,year}).flat().join(' '))
eq([language('Fall','2027'),language('Spring','2028'),language('Fall','2028'),language('Spring','2029')].join(),'false,false,true,true','Virginia Tech language rule starts fall 2028')

/* Report file: every cross-reference has to point at the object it names. */
const makePDF=require('./pdf.js')
const report=Buffer.from(makePDF({title:'Transfer plan',headline:'Test',subtitle:'x',date:'1/1/2027',profile:['a — 1'],actions:[],remaining:0,notes:'(parens) \\ slash',schools:schools.map(s=>({name:s.name,campus:s.full,finish:'Spring 2029',late:0,why:'4 semesters.',links:s.sources.map(([label,url])=>({label,url:'https://'+url})),sections:['r','p','g'].map(k=>{const raw=audit(s,d)[k];return {title:k,state:'ok',raw,rows:[]}})}))})).toString('latin1')
eq(report.startsWith('%PDF-1.4'),true,'PDF header')
const start=Number(report.match(/startxref\n(\d+)/)[1])
eq(report.slice(start,start+4),'xref','PDF cross-reference table')
report.slice(start).match(/\d{10} 00000 n/g).forEach((row,i)=>eq(report.slice(+row.slice(0,10)).startsWith((i+1)+' 0 obj'),true,'PDF object '+(i+1)))
console.log(checks+' checks passed (school rules, graduation estimates, official sources and report file).')
