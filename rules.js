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
