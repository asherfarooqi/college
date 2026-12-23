// Standard transfer admission. Program and degree constraints never alter the entry check.
// Source order: general policies, program, additional general references.
const date = '2026-12-22'
function knownCredit(n) { return Number.isFinite(n) && n >= 0 }
function amount(n) { return Number(n.toFixed(4)) }
function cap(d) {
  return knownCredit(d.terms) && knownCredit(d.load) && d.terms > 0 && d.load > 0
    ? amount(d.terms * d.load) : null
}
function minimum(n, m, label) {
  if (!knownCredit(m)) return ['warn', 'Enter degree credits to calculate ' + label + '.']
  if (!knownCredit(n)) return ['warn', 'Confirm at least ' + amount(m) + ' ' + label + '.']
  return [n < m ? 'bad' : 'ok', amount(n) + ' / ' + amount(m) + ' ' + label +
    (n < m ? ' (' + amount(m - n) + ' short).' : '.')]
}
function answer(v, label, target = 'Yes') {
  if (v !== 'Yes' && v !== 'No') return ['warn', label + ' — confirm.']
  return v === target ? ['ok', label + '.'] : ['bad', label + ' — not met.']
}
function vtLimit(d) {
  if (!knownCredit(d.total) || !d.total) return ['warn','Enter degree credits for the 50% two-year college cap.']
  const limit = amount(d.total / 2)
  if (!knownCredit(d.two)) return ['warn','Check two-year college credits against the 50% cap of ' + limit + '.']
  return [d.two > limit ? 'bad' : 'ok', d.two + ' / ' + limit + ' two-year credits allowed (50%)' +
    (d.two > limit ? '. Replace ' + amount(d.two - limit) + ' excess credits.' : '.')]
}
// Course applicability is deliberately unknown. Attempted hours are never
// deducted as if they were approved transfer, exam or dual-enrollment credit.
function degreeBalance(d, total) {
  const planned = cap(d)
  if (planned == null || !knownCredit(total) || !total) return []
  const need = amount(total - planned)
  if (need <= 0) return [['', 'The plan covers ' + total + ' credits by volume. Verify required courses and sequencing.']]
  return [['warn', 'Plan covers ' + planned + ' of ' + total + ' credits. Confirm ' + need + ' applicable prior credits or add coursework.']]
}
const schools = [
  {
    name:'UVA', color:'#da7337',
    sources:[
      ['Transfer FAQ','admission.virginia.edu/transfer/transfer-faq'],
      ['Entry & residence','admission.virginia.edu/transfer/about-transfer'],
      ['McIntire Commerce','www.commerce.virginia.edu/bs-commerce/admissions/prospective-transfer-students'],
      ['Commerce degree credits','www.commerce.virginia.edu/bs-commerce/admissions/first-years']
    ],
    rules:d=>[
      minimum(d.months,12,'months since high school at entry'),
      minimum(d.uva,24,'transferable credits, including ongoing courses'),
      answer(d.standing,'Academic and social good standing at every college'),
      d.degree === 'Yes' && d.track !== 'Business' && d.term !== 'Spring'
        ? ['warn','Second degrees are restricted to rare Engineering exceptions. Ask UVA to confirm.']
        : answer(d.degree,'No prior bachelor’s degree','No'),
      ...(d.term === 'Spring' ? [
        ['warn','Limited spring entry in Arts & Sciences only. Apply by October 1 of the prior year.'],
        answer(d.first,'Beyond the first college semester at application','No'),
        minimum(d.fallCredits,24,'credits completed by the end of fall')
      ] : d.term === 'Fall' ? [['','Apply by March 1 for fall entry.']] : [['warn','Confirm entry term and school availability.']])
    ],
    business:d=>[
      [d.term === 'Spring' ? 'bad' : d.term === 'Fall' ? 'ok' : 'warn','McIntire admits transfers in fall only.'],
      answer(d.writing,'First Writing Requirement (3–6 credits)'),
      answer(d.micro,'Microeconomics (3 credits)'),
      answer(d.intro,'Introduction to Business (3 credits)')
    ],
    grad:d=>d.track === 'Business' ? [
      minimum(d.terms,6,'semesters for McIntire’s three-year sequence'),
      minimum(cap(d),60,'credits in residence at UVA'),
      ...degreeBalance(d,120)
    ] : [
      minimum(d.terms,4,'full-time semesters in residence'),
      ['','Confirm the target school’s minimum credits and remaining required courses.']
    ]
  },
  {
    name:'Virginia Tech', color:'#8d3454',
    sources:[
      ['Transfer requirements','www.vt.edu/admissions/transfer/requirements.html'],
      ['Graduation policies','www.registrar.vt.edu/graduation-multi-brief/graduation-policies.html'],
      ['Pamplin roadmap (PDF)','www.vt.edu/content/dam/vt_edu/admissions/pr/2026-2027/pamplin-college-of-business/PCOB%20-%20All%20Majors.pdf'],
      ['Dates & deadlines','www.vt.edu/admissions/undergraduate/apply/dates-and-deadlines.html']
    ],
    rules:d=>[
      minimum(d.att,12,'attempted credits after high school'),
      answer(d.recent,'Good standing at the current or latest college'),
      ...(d.degree === 'Yes' ? [['warn','Confirm second-degree requirements with Virginia Tech.']] : []),
      ['',(knownCredit(d.gpa) ? d.gpa + ' GPA. ' : '') + 'No GPA minimum. Most competitive applicants report 3.0 or above.'],
      ...(d.term === 'Spring' ? [
        ['','Apply by October 1 of the prior year. Materials are due October 9.'],
        ...(d.first === 'Yes' ? [['warn','First-semester applicants can apply but usually lack enough graded coursework.']] : [])
      ] : d.term === 'Fall' ? [['','Apply by March 1. Materials are due March 12.']] : [['warn','Confirm the intended entry term.']])
    ],
    business:d=>[
      answer(d.calc,'Calculus-based course, even if nontransferable (VCCS MTH 261, 262 or 263)'),
      answer(d.econ,'ECON 2005 or 2006 (VCCS ECO 202 or 201)'),
      answer(d.acct,'ACIS 2115 accounting (VCCS ACC 211)'),
      ['','Required before transfer with rare exceptions. The other ECON and ACIS 2116 are strongly recommended.'],
      ['warn','Confirm the 2026–27 Pamplin roadmap matches the intended entry term.']
    ],
    grad:d=>[
      minimum(cap(d),knownCredit(d.total) && d.total > 0 ? d.total / 4 : null,'credits at VT (25% of degree)'),
      vtLimit(d),
      ...degreeBalance(d,d.total)
    ]
  },
  {
    name:'William & Mary',color:'#27755f',
    sources:[
      ['Transfer applicants','www.wm.edu/admission/undergraduateadmission/how-to-apply/transfers/'],
      ['Residence & credits','www.wm.edu/admission/undergraduateadmission/how-to-apply/transfers/enrollingtransfers/'],
      ['Mason admissions','mason.wm.edu/undergraduate/admissions/'],
      ['Dates & deadlines','www.wm.edu/admission/undergraduateadmission/how-to-apply/datesdeadlines/'],
      ['Graduation requirements','www.wm.edu/offices/advising/forstudents/academicpolicies/contfulltime/']
    ],
    rules:d=>[
      answer(d.attended,'College attendance after high school'),
      answer(d.degree,'No prior bachelor’s degree','No'),
      answer(d.returnable,'Good standing and eligible to return at the last full-time college'),
      d.term === 'Spring' ? ['','Apply by October 1 of the prior year. Send transcripts by October 15.']
        : d.term === 'Fall' ? ['','Apply by March 1. Send transcripts by March 15.'] : ['warn','Confirm the intended entry term.']
    ],
    business:d=>[
      ['warn','Apply separately after one W&M semester. Verify 39 total credits including accepted transfer, AP and dual credits.'],
      ['','Check BUAD 203, ECON 101 and MATH 108, 111 or 131. Take BUAD 200 and BUAD 231/L on campus.'],
      ['warn','Check the entry catalog. The 2026–27 statistics exception covers select VCCS or Richard Bland courses.']
    ],
    grad:d=>[
      minimum(cap(d),60,'credits in residence at W&M'),
      ['warn','Check that at least 15 residence credits count toward the concentration.'],
      ...degreeBalance(d,120)
    ]
  }
]
function audit(s,d={}) {
  const r=s.rules(d), p=d.track==='Business' ? s.business(d) : [['','Major requirements are outside this screen.']], g=s.grad(d)
  const status=['bad','warn','ok'].find(k=>r.some(row=>row[0]===k)) || 'warn'
  return {r,p,g,status}
}

// Credit thresholds for documentation or priority review are not admission cutoffs.
function transcript(d,priority=false){
  if(!knownCredit(d.earned))return ['warn','Enter completed civilian college credits to check the high school transcript rule.']
  return d.earned<24?['warn','Under 24 completed credits. Include the high school transcript.'+(priority?' Priority review begins at 24.':'')]:['ok',priority?'At least 24 completed credits for priority review.':'At least 24 completed credits for the transcript threshold.']
}
function guidance(d,floor){
  return [!knownCredit(d.gpa)||d.gpa<floor?'warn':'','Competitive GPA guidance is '+floor.toFixed(1)+'. This is not an automatic admission decision.']
}
function termCheck(d){return ['Fall','Spring'].includes(d.term)?['','Confirm '+d.term.toLowerCase()+' dates and major availability with admissions.']:['warn','Confirm intended entry term.']}
const attended=d=>answer(d.attended,'College attendance after high school')
schools.push(
{name:'George Mason',sources:[
['Transfer requirements','www.gmu.edu/transfer/requirements'],['Credit limits','www.gmu.edu/transfer/credits/criteria'],['Business BS','catalog.gmu.edu/colleges-schools/business/business-bs/']],
rules:d=>[d.degree==='Yes'?['warn','Confirm the second-degree application route.']:attended(d),transcript(d),guidance(d,2.5),['warn','Check ENGH 101 equivalency, college math and English proficiency.'],d.term?['','Apply by '+(d.term==='Fall'?'March 1':'October 1')+'. Later review depends on space.']:termCheck(d)],
business:()=>[['warn','Map the 120-credit minimum, Mason Core and concentration with Costello advising.']],
grad:d=>[...degreeBalance(d,120),['warn','Plan 45 upper-level hours. Check the combined 75-credit limit for two-year and exam credit.']]},
{name:'James Madison',sources:[
['Transfer application','www.jmu.edu/admissions/apply/transfer/index.shtml'],['Graduation requirements','www.jmu.edu/advising/acadreq/gradreq.shtml'],['BBA transfer policy','www.jmu.edu/cob/asc/advising/transfer-credit.shtml']],
rules:d=>[attended(d),guidance(d,3),['','Send a final high school transcript or GED and all college transcripts, including dual enrollment.'],termCheck(d)],
business:d=>[minimum(d.gpa,3,'previous college GPA for direct COB 300 consideration'),['warn','Confirm lower-level BBA core and calculus equivalents. B− or higher is needed except for COB 242 and calculus.']],
grad:d=>[minimum(d.terms,2,'regular semesters at JMU'),minimum(cap(d),30,'credits at JMU'),['warn','At least half the credits must be from four-year schools. Attend JMU in the final semester.'],...degreeBalance(d,120)]},
{name:'VCU',sources:[
['Transfer requirements','admissions.vcu.edu/apply-to-vcu/undergraduate/transfer/transfer-requirements/'],['Undergraduate degree rules','bulletin.vcu.edu/academic-regs/ugrad/ugrad-degree-reqs/ugrad-degree-reqs.pdf'],['Shared business courses','bulletin.vcu.edu/undergraduate/business/undergraduate-information/shared-curriculum/shared-curriculum.pdf']],
rules:d=>[attended(d),answer(d.standing,'Good standing at prior institutions'),transcript(d,true),guidance(d,2.5),termCheck(d)],
business:()=>[['warn','Confirm the shared curriculum for your concentration, including ACCT 203 and 204 and the BUSN 499 exam.']],
grad:d=>[minimum(cap(d),30,'VCU credits for a 120-credit degree'),['warn','Earn at least 25% of the actual degree at VCU. Check the major total if above 120.'],...degreeBalance(d,120)]},
{name:'Old Dominion',sources:[
['Transfer checklist','www.odu.edu/admission/undergraduate'],['Academic policies','catalog.odu.edu/undergraduate/policies/academic-policies/'],['Strome College','catalog.odu.edu/undergraduate/business/'],['Accounting BSBA example','catalog.odu.edu/undergraduate/business/accounting/accounting-bsba/']],
rules:d=>[attended(d),transcript(d),['','Submit all prior college transcripts. Military credit does not count toward the 24-credit threshold.'],termCheck(d)],
business:()=>[['warn','Confirm Strome requirements for your major. Accounting BSBA requires at least 25% of degree credits through ODU.']],
grad:d=>[['warn','Confirm the degree total and residence requirements for your major.'],['',cap(d)==null?'Enter a semester plan to calculate capacity.':'Your plan allows '+cap(d)+' credits at ODU before sequencing constraints.']]}
)
const identities=[
['uva','University of Virginia','VA','McIntire · Commerce','#a34d28'],
['vt','Virginia Tech','VT','Pamplin · Business','#812a48'],
['wm','William & Mary','W&M','Mason · Business','#246456'],
['gmu','George Mason University','GMU','Costello · Business','#216557'],
['jmu','James Madison University','JMU','College of Business','#553581'],
['vcu','Virginia Commonwealth University','VCU','School of Business','#886208'],
['odu','Old Dominion University','ODU','Strome · Business','#265074']]
schools.forEach((s,i)=>{const [id,full,abbr,program,ink]=identities[i];Object.assign(s,{id,full,abbr,program,ink})})

schools[4].sources.push(['Transfer dates','www.jmu.edu/admissions/apply/dates-and-deadlines.shtml'])
schools[5].sources.push(['Transfer dates','admissions.vcu.edu/apply-to-vcu/deadlines/'])
const datesBySchool={
 uva:['03-01','10-01','Spring is limited to Arts & Sciences.',0],
 vt:['03-01','10-01','Check separate supporting material deadlines.',3],
 wm:['03-01','10-01','Check separate transcript deadlines.',3],
 gmu:['03-01','10-01','Later applications depend on space.',0],
 jmu:['03-01','10-15','All application materials are due together.',3],
 vcu:['03-15','11-01','For spring 2027, confirm rolling availability after the deadline.',3],
 odu:['08-01','11-01','Later applications receive rolling review.',0]
}
function cutoff(s,d){
 const [fall,spring,detail,index]=datesBySchool[s.id],isSpring=d.term==='Spring'
 const iso=!fall?null:(Number(d.year)-(isSpring?1:0))+'-'+(isSpring?spring:fall)
 return {iso,detail:s.id==='vcu'&&!isSpring?'For fall 2027, complete applications by March 15 receive a decision by May 1.':detail,link:'https://'+s.sources[index][1],name:s.name,cycle:d.term+' '+d.year,provisional:Number(d.year)!==2027}
}

// External transfer routes at specific campuses, not system-wide policies.
schools.push({
 id:'umd',name:'Maryland',full:'University of Maryland · College Park',abbr:'UMD',program:'Smith · College Park',ink:'#a42f35',
 sources:[['Transfer applicants','admissions.umd.edu/apply/transfer-applicants'],['Degree requirements','www.academiccatalog.umd.edu/undergraduate/registration-academic-requirements-regulations/degree-information/'],['Smith external transfers','www.rhsmith.umd.edu/programs/undergraduate/admissions/external-transfer-students'],['Transfer deadlines','admissions.umd.edu/apply/transfer-application-faqs']],
 rules:d=>[minimum(d.umdCredits,12,'completed post-HS credits from a regionally accredited college'),...(!knownCredit(d.umdCredits)||d.umdCredits<30?[['warn','Under 30 post-HS semester credits at application? Submit your final high school transcript.']]:[]),termCheck(d),['','Early action is March 1 for fall and August 1 for spring. Calendar shows regular deadlines.']],
 business:d=>[minimum(d.gpa,3,'overall college GPA for Smith consideration'),minimum(d.smithCredits,45,'cumulative credits by the end of the application semester'),answer(d.smithCourses,'Smith gateways with C− or higher: BMGT220, BMGT230/231 or approved substitute, and MATH120/136/140'),['','After UMD admission and completed gateways, 3.6+ meets the direct GPA threshold. Below 3.6, space limits review.']],
 grad:d=>[['warn','Confirm remaining major and residence credits with College Park. No credit matches assumed.'],...degreeBalance(d,120)]
},{
 id:'rutgers',name:'Rutgers',full:'Rutgers University · New Brunswick',abbr:'RU',program:'RBS · New Brunswick',ink:'#af263d',
 sources:[['Transfer credentials','www.admissions.rutgers.edu/apply/transfer-applicants'],['New Brunswick dates','www.admissions.rutgers.edu/apply/dates-deadlines/new-brunswick'],['RBS external transfers','www.business.rutgers.edu/undergraduate-new-brunswick/transfers-non-rutgers']],
 rules:d=>[minimum(d.ruCredits,12,'post-HS credits with final grades by required dates'),transcript(d),termCheck(d)],
 business:d=>[[d.term==='Spring'?'bad':d.term==='Fall'?'ok':'warn','External business transfers enter in fall only.'],answer(d.ruMath,'Four-credit equivalent of Rutgers 01:640:115 precalculus'),minimum(d.ruCore,2,'approved foundations among microeconomics, macroeconomics, calculus I and business statistics'),[d.year==='2027'?'':'warn','Fall 2027 prerequisites are due by the end of spring 2027. Recheck any later cycle.']],
 grad:d=>[['warn','Verify New Brunswick school-specific residence and major credits. Newark rules do not apply.'],['',cap(d)==null?'Enter planned semesters and course load.':'Planned capacity is '+cap(d)+' credits before prerequisites and sequencing.']]
},{
 id:'psu',name:'Penn State',full:'Penn State · University Park',abbr:'PSU',program:'Smeal · University Park',ink:'#244675',
 sources:[['University Park requirements','www.psu.edu/resources/transfer-students/admission-requirements'],['Degree residence','www.psu.edu/resources/admitted-students/transfer-checklist'],['Major review and Smeal','www.psu.edu/resources/transfer-students/application-review'],['Transfer definitions','www.psu.edu/resources/faq/transfer-students'],['Rolling admission dates','www.psu.edu/resources/transfer-students/deadlines']],
 rules:d=>[minimum(d.att,18,'attempted post-HS credits at an accredited institution'),minimum(d.gpa,2.5,'GPA for University Park'),minimum(d.psuTerms,4,'full-time college semesters by transfer to University Park'),['warn','Confirm the priority filing date and major availability. Rolling review does not ensure space.'],termCheck(d)],
 business:()=>[['warn','Check Smeal eligibility for the intended major before applying. Do not rely on switching into Smeal later.']],
 grad:d=>[minimum(cap(d),36,'Penn State credits within the final 60 for a bachelor’s degree'),['warn','Verify which credits fall within the final 60 and count toward the major.']]
})
datesBySchool.umd=['06-01','11-15','Regular deadline. Early action is March 1 for fall and August 1 for spring.',3]
datesBySchool.rutgers=['02-01','10-01','Later review depends on available programs and space.',1]
datesBySchool.psu=[null,null,'Rolling review. Verify priority dates by major. No calendar event created.',4]
