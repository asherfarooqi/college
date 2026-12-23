/* Run with node test.cjs. No dependencies or network access required.
   Exercises the policy engine only. Browser behavior, layout and PDF
   pagination are checked separately. */
'use strict'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const program = fs.readFileSync(path.join(__dirname,'rules.js'),'utf8')
const { schools, audit, date, cap, minimum, answer } =
  vm.runInNewContext(program+'\n;({schools,audit,date,cap,minimum,answer})',{}, {filename:'rules.js'})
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
eq(schools.length,3,'Three universities')
match(date,/^\d{4}-\d\d-\d\d$/,'ISO verification date')
for (const [i,school] of schools.entries()) {
  const host = ['virginia.edu','vt.edu','wm.edu'][i]
  for (const [label,url] of school.sources) {
    const hostname = new URL('https://'+url).hostname
    eq(hostname===host || hostname.endsWith('.'+host),true,school.name+' official domain for '+label)
  }
  eq(audit(school,{}).status,'warn',school.name+' blank profile needs verification')
  eq(audit(school,{...d,term:null}).status,'warn',school.name+' missing term')
  match(audit(school,d).r.flat().join(' '),/March 1\b/,school.name+' fall application deadline')
  match(audit(school,{...d,term:'Spring'}).r.flat().join(' '),/October 1\b/,school.name+' spring application deadline')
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

console.log(checks+' policy checks passed (boundaries, unknowns, program separation and official sources).')
