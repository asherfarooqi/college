/* Transfer planner. Rules and estimates live in rules.js, shared helpers in ui.js. */
const $ = id => document.getElementById(id)
const form = $('f')

/* ---------- Questions ---------- */
// type: 'number' (max, step), 'choice' (Yes / No / Unknown), or a list of [value, label] pairs.
// for lists the schools that use an answer. Without it, a question applies everywhere.
// spring limits a question to spring entry. Everything in the courses step is business only.
const steps = [
  { id: 'goal', title: 'Your goal', hint: 'When you want to start and how long you’d like it to take.', fields: [
    { id: 'term', label: 'Start term', type: [['Fall', 'Fall'], ['Spring', 'Spring']] },
    { id: 'year', label: 'Start year', type: [['2027', '2027'], ['2028', '2028'], ['2029', '2029']] },
    { id: 'track', label: 'What will you study?', type: [['University only', 'Another major'], ['Business', 'Business']], hint: 'Vela reviews business programs in detail. For other majors it checks university rules only.' },
    { id: 'terms', label: 'Semesters you hope to need after transferring', type: 'number', max: 40, min: 1, step: 1, hint: 'Count fall and spring. Two years is 4.' },
    { id: 'load', label: 'Credits per semester', type: 'number', max: 40, min: 1, step: .01, hint: '15 a semester is 30 a year.' }
  ] },
  { id: 'credits', title: 'Credits and GPA', hint: 'Use semester credits. Leave anything you’re unsure of blank and Vela will flag it.', fields: [
    { id: 'bring', label: 'Total credits you’ll have when you transfer', type: 'number', max: 1000, step: .01, hint: 'Everything: AP, IB, dual enrollment and classes in progress.' },
    { id: 'att', label: 'Credits attempted since high school', type: 'number', max: 1000, step: .01, hint: 'Include classes in progress. Leave out AP, IB and dual enrollment.' },
    { id: 'gpa', label: 'College GPA', type: 'number', max: 4, step: .01, hint: 'All colleges combined, on a 4.0 scale.' },
    { id: 'earned', label: 'Credits completed since high school', type: 'number', max: 1000, step: .01, for: ['gmu', 'vcu', 'odu', 'rutgers'], hint: 'Final grades only. Leave out military credit.' },
    { id: 'uva', label: 'Credits UVA would accept', type: 'number', max: 1000, step: .01, for: ['uva'], hint: 'Taken after high school, finished or in progress.' },
    { id: 'months', label: 'Months from high school graduation to your start date', type: 'number', max: 600, step: 1, for: ['uva'], hint: 'June 2026 to August 2027 is 14.' },
    { id: 'fallCredits', label: 'Credits UVA would accept by the end of fall', type: 'number', max: 1000, step: .01, spring: true, for: ['uva'] },
    { id: 'two', label: 'Community college credits you want Virginia Tech to count', type: 'number', max: 1000, step: .01, for: ['vt'] },
    { id: 'total', label: 'Credits in your Virginia Tech degree', type: 'number', max: 500, min: 1, step: .01, for: ['vt'], hint: 'Listed on your major’s checksheet.' },
    { id: 'umdCredits', label: 'Credits completed at a regionally accredited college', type: 'number', max: 1000, step: .01, for: ['umd'], hint: 'After high school only.' },
    { id: 'ruCredits', label: 'Credits with final grades when you apply', type: 'number', max: 1000, step: .01, for: ['rutgers'], hint: 'After high school only.' },
    { id: 'psuTerms', label: 'Full-time semesters finished before you start', type: 'number', max: 80, step: 1, for: ['psu'] }
  ] },
  { id: 'history', title: 'College record', hint: 'Good standing means no suspension, dismissal or conduct hold.', fields: [
    { id: 'attended', label: 'Have you taken college classes since high school?', type: 'choice' },
    { id: 'degree', label: 'Do you already have a bachelor’s degree?', type: 'choice' },
    { id: 'standing', label: 'Are you in good standing at every college you’ve attended?', type: 'choice', for: ['uva', 'vcu'] },
    { id: 'recent', label: 'Are you in good standing at your latest college?', type: 'choice', for: ['vt'] },
    { id: 'returnable', label: 'Could you go back to your last full-time college if you wanted to?', type: 'choice', for: ['wm'] },
    { id: 'first', label: 'Will you apply during your first semester of college?', type: 'choice', spring: true, for: ['uva', 'vt'] }
  ] },
  { id: 'courses', title: 'Business courses', hint: 'Answer Yes only if the school has confirmed the course counts.', fields: [
    { id: 'writing', label: 'First-year writing', type: 'choice', for: ['uva'] },
    { id: 'micro', label: 'Microeconomics', type: 'choice', for: ['uva'] },
    { id: 'intro', label: 'Introduction to Business', type: 'choice', for: ['uva'] },
    { id: 'calc', label: 'A calculus-based math course', type: 'choice', for: ['vt'] },
    { id: 'econ', label: 'Micro or macroeconomics (ECON 2005 or 2006)', type: 'choice', for: ['vt'] },
    { id: 'acct', label: 'Accounting (ACIS 2115)', type: 'choice', for: ['vt'] },
    { id: 'smithCredits', label: 'Total credits by the end of the semester you apply', type: 'number', max: 1000, step: .01, for: ['umd'] },
    { id: 'smithCourses', label: 'Accounting, statistics and calculus, each at C− or higher', type: 'choice', for: ['umd'] },
    { id: 'ruMath', label: 'Four-credit precalculus', type: 'choice', for: ['rutgers'] },
    { id: 'ruCore', label: 'How many of these will you finish by the end of spring?', type: 'number', max: 4, step: 1, for: ['rutgers'], hint: 'Microeconomics, macroeconomics, calculus I, business statistics.' }
  ] }
]
for (const f of steps.at(-1).fields) f.business = true
const fields = steps.flatMap(s => s.fields)
const field = Object.fromEntries(fields.map(f => [f.id, f]))
const goalFields = ['term', 'year', 'track']
const answered = v => v != null && v !== 'Unknown'

function get(id) {
  const f = field[id]
  if (f.type === 'number') return $(id).value === '' ? null : +$(id).value
  if (f.type === 'choice') return form.querySelector('[name=' + id + ']:checked')?.value ?? 'Unknown'
  return $(id).value
}
function set(id, value) {
  const f = field[id]
  if (f.type === 'choice') {
    for (const r of form.querySelectorAll('[name=' + id + ']')) r.checked = r.value === (value || 'Unknown')
  } else if (Array.isArray(f.type)) $(id).value = f.type.some(([v]) => v === String(value)) ? value : f.type[0][0]
  else $(id).value = value ?? ''
}
const values = () => Object.fromEntries(fields.map(f => [f.id, get(f.id)]))

/* Which questions matter for the chosen schools, major and term. */
function relevance(d, picks) {
  return id => {
    const f = field[id]
    return (!f.for || f.for.some(s => picks.includes(s))) && (!f.spring || d.term === 'Spring') && (!f.business || d.track === 'Business')
  }
}

/* ---------- State ---------- */
const originalPicks = ['uva', 'vt', 'wm'] // Plans saved before school selection existed.
let picks = [], step = 0, page = 'details'
let sample = '', savedAs = '', dirty = false
let toggled = new Map() // Sections opened or closed by hand. Otherwise sections with gaps start open.
let assignments = {}, done = new Set(), base = null, model = null

const exampleData = { term: 'Fall', year: '2027', track: 'Business', terms: 4, load: 15, bring: 60, months: 15, att: 32, uva: 30, gpa: 3.35, standing: 'Yes', recent: 'Yes', returnable: 'Yes', attended: 'Yes', degree: 'No', total: 120, two: 30, writing: 'Yes', micro: 'Yes', calc: 'Yes', econ: 'Yes', acct: 'No', code: 'VA-102' }

/* ---------- Build the form ---------- */
function question(f) {
  const hint = f.hint && h('small', { id: f.id + '-hint' }, f.hint)
  const tag = f.for && [' ', h('span', { class: 'for', id: f.id + '-for' })]
  const described = f.hint ? f.id + '-hint' : null
  if (f.type === 'choice') return h('fieldset', { class: 'q choice', id: 'wrap-' + f.id, 'aria-describedby': described },
    h('legend', {}, f.label, tag), hint,
    h('div', { class: 'segments' }, [['Yes', 'Yes'], ['No', 'No'], ['Unknown', 'Not sure']].map(([v, text]) =>
      h('label', {}, h('input', { type: 'radio', name: f.id, value: v, checked: v === 'Unknown' }), h('span', {}, text)))))
  return h('div', { class: 'q', id: 'wrap-' + f.id },
    h('label', { for: f.id }, f.label, tag), hint,
    Array.isArray(f.type)
      ? h('select', { id: f.id, 'aria-describedby': described }, f.type.map(([v, text]) => h('option', { value: v }, text)))
      : h('input', { id: f.id, type: 'number', inputmode: f.step === 1 ? 'numeric' : 'decimal', min: f.min ?? 0, max: f.max, step: f.step, 'aria-describedby': described }))
}
const panels = [
  h('fieldset', { class: 'step', id: 'step-schools' },
    h('legend', {}, 'Which schools are you considering?'), h('p', {}, 'Pick at least one. You can change this any time.'),
    h('div', { class: 'school-picks' }, schools.map(s => h('label', { class: 'pick' },
      h('input', { type: 'checkbox', name: 'school', value: s.id }), crest(s),
      h('span', {}, h('strong', {}, s.full.split(' · ')[0]), h('small', {}, s.program))))),
    h('p', { class: 'actions' }, h('button', { type: 'button', class: 'link', id: 'allSchools' }, 'Select all ten'))),
  ...steps.map(s => h('div', { class: 'step', id: 'step-' + s.id }, h('h2', { tabindex: '-1' }, s.title), h('p', {}, s.hint),
    h('div', { class: 'questions' }, s.fields.filter(f => !f.for).map(question)),
    s.fields.some(f => f.for) && h('div', { class: 'specific' }, s.id === 'courses' ? null : h('h3', {}, 'For specific schools'),
      h('div', { class: 'questions' }, s.fields.filter(f => f.for).map(question)))))
]
const titles = ['Schools', ...steps.map(s => s.title)]
const back = h('button', { type: 'button', onclick: () => go(-1) }, 'Back')
const next = h('button', { type: 'button', class: 'primary', onclick: () => go(1) }, 'Next')
const skip = h('button', { type: 'button', class: 'link', onclick: () => show('results', true) }, 'Skip to results')
$('steps').append(...panels, h('div', { class: 'step-actions' }, back, next, skip))
const stepButtons = titles.map((t, i) => h('button', { type: 'button', onclick: () => openStep(i, true) }, h('span', {}, t), h('small', {})))
$('stepNav').append(...stepButtons.map(b => h('li', {}, b)))

function openSteps() { return panels.map((_, i) => i).filter(i => !stepButtons[i].parentElement.hidden) }
function openStep(i, focus) {
  step = i
  panels.forEach((p, n) => { p.hidden = n !== i })
  stepButtons.forEach((b, n) => n === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'))
  const list = openSteps(), last = list.at(-1) === i
  back.hidden = i === 0
  next.textContent = last ? 'See results' : 'Next: ' + titles[list[list.indexOf(i) + 1]]
  skip.hidden = last || !hasAnswers()
  next.disabled = !picks.length
  if (focus) {
    const heading = panels[i].querySelector('h2, legend')
    heading.tabIndex = -1; heading.focus({ preventScroll: true })
    if (form.getBoundingClientRect().top < 0) form.scrollIntoView()
  }
}
function go(by) {
  const list = openSteps(), to = list[list.indexOf(step) + by]
  if (to == null) show('results', true)
  else openStep(to, true)
}
function hasAnswers() {
  const d = values(), on = relevance(d, picks)
  return picks.length > 0 && fields.some(f => !goalFields.includes(f.id) && on(f.id) && answered(d[f.id]))
}

/* ---------- Tabs ---------- */
const tabs = [...document.querySelectorAll('[data-page]')]
function show(name, top) {
  page = name
  for (const t of tabs) {
    const on = t.dataset.page === name
    t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1
    $(t.dataset.page).hidden = !on
  }
  if (top && $('main').getBoundingClientRect().top < 0) $('main').scrollIntoView()
}
tabs.forEach((t, i) => {
  t.onclick = () => show(t.dataset.page)
  t.onkeydown = e => {
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]
    if (to == null) return
    e.preventDefault()
    const target = tabs[(to + tabs.length) % tabs.length]
    show(target.dataset.page); target.focus()
  }
})

/* ---------- Messages ---------- */
function say(text) { $('notice').textContent = text; $('notice').hidden = !text }
function problem(d, on) {
  const code = $('code').value
  if (code && !/^[\w -]+$/.test(code)) return 'Plan names can use letters, numbers, spaces, hyphens and underscores.'
  for (const f of fields) {
    if (f.type !== 'number' || !on(f.id)) continue
    const bad = !$(f.id).validity.valid
    $(f.id).setAttribute('aria-invalid', bad)
    if (bad) return f.label + ': enter ' + (f.step === 1 ? 'a whole number' : 'a number') + ' from ' + $(f.id).min + ' to ' + $(f.id).max + '.'
  }
  for (const id of ['earned', 'uva', 'umdCredits', 'two', 'fallCredits']) if (on(id) && d.att != null && d[id] > d.att)
    return field[id].label + ' can’t be higher than the ' + d.att + ' credits you’ve attempted.'
  if (d.attended === 'No' && ['att', 'earned', 'uva', 'fallCredits'].some(id => on(id) && d[id] > 0)) return 'You entered college credits but said you haven’t taken classes since high school. Change one of them.'
  if (on('standing') && on('recent') && d.standing === 'Yes' && d.recent === 'No') return 'You said you’re in good standing everywhere, but not at your latest college. Change one of them.'
  return ''
}
function showStatus() {
  $('status').textContent = [activeProfile.id === 'default' ? '' : activeProfile.label, sample === 'Example' ? 'Example plan' : sample, dirty ? 'Unsaved changes' : savedAs ? 'Saved' : ''].filter(Boolean).join(' · ')
}
function touch(message = '') { dirty = true; say(message); showStatus() }

/* ---------- Compute the plan ---------- */
const sections = [['r', 'Getting in'], ['p', 'Business program'], ['g', 'Finishing']]
const tagText = { bad: 'Gap', warn: 'Verify', ok: 'Met', '': 'Info' }
const worst = rows => ['bad', 'warn', 'ok'].find(k => rows.some(([v]) => v === k)) || ''
const planLabel = d => d.term + ' ' + d.year + ' · ' + (d.track === 'Business' ? 'Business' : 'Another major')

function compute() {
  const d = values(), on = relevance(d, picks), biz = d.track === 'Business'
  const issue = problem(d, on)
  for (const f of fields) if (!on(f.id)) d[f.id] = null
  const chosen = schools.filter(s => picks.includes(s.id))
  const plans = chosen.map(s => {
    const audited = audit(s, d)
    return { school: s, ...estimate(s, d), deadline: cutoff(s, d),
      groups: sections.map(([k, title]) => ({ key: k, title, rows: audited[k], state: k === 'p' && !biz ? '' : worst(audited[k]) })),
      links: s.sources.filter((_, n) => biz || (n !== 2 && !((s.id === 'uva' || s.id === 'odu') && n === 3))).map(([label, u]) => ({ label, url: 'https://' + u })) }
  })
  const gaps = [], checks = []
  for (const p of plans) for (const g of p.groups) for (const [v, t] of g.rows) {
    if (v === 'bad') gaps.push({ school: p.school.name, text: t, state: 'bad' })
    if (v === 'warn') checks.push({ school: p.school.name, text: t, state: t.startsWith('Enter ') ? 'fill' : 'warn' })
  }
  const dates = plans.map(p => p.deadline).sort((a, b) => (a.iso || '9999').localeCompare(b.iso || '9999'))
  const passed = dates.filter(x => x.iso && x.iso < today())
  return { d, on, biz, issue, plans, gaps, checks, dates, passed, blank: !hasAnswers() }
}

const schoolNames = f => schools.filter(s => f.for.includes(s.id) && picks.includes(s.id)).map(s => s.name).join(', ')

/* rules.js writes "16 / 12 months since high school". Show that as a sentence.
   The original text stays the key for saved to-do items. */
function phrase(t) {
  const m = t.match(/^([\d.]+) \/ ([\d.]+) (.+?)(?: \([\d.]+ short\))?\.$/)
  if (!m) return t
  return m[3].includes('allowed') ? m[1] + ' of the ' + m[2] + ' ' + m[3] + '.' : m[3][0].toUpperCase() + m[3].slice(1) + ': ' + m[1] + ' (need ' + m[2] + ').'
}
/* Plain wording for the to-do list. */
function instruction(a) {
  if (a.text.includes('McIntire') && a.text.includes('semesters') && a.text.includes('short')) return 'Plan six semesters for McIntire, or look at another major.'
  if (a.text.includes('ACIS 2115') && a.text.includes('not met')) return 'Find a way to take ACIS 2115 before you transfer. ACC 211 is the VCCS match.'
  if (a.text.endsWith(' — confirm.')) return 'Confirm: ' + a.text.replace(' — confirm.', '.')
  if (a.text.endsWith(' — not met.')) return 'Not met: ' + a.text.replace(' — not met.', '.')
  return phrase(a.text)
}

/* ---------- Results ---------- */
function headline({ d, plans, gaps }) {
  const n = plans.length, over = plans.filter(p => p.semesters != null && d.terms && p.semesters > d.terms)
  const one = plans[0]?.school.name, span = plural(d.terms, 'semester')
  if (!d.terms) return n === 1 && one ? 'How long would ' + one + ' take you?' : 'How long would each school take you?'
  if (n === 1) return over.length
    ? one + ' needs at least ' + (over[0].semesters - d.terms) + ' more ' + (over[0].semesters - d.terms === 1 ? 'semester' : 'semesters') + ' than you planned'
    : plans[0].partial ? 'Add your credits to test this plan' : one + ' could fit your ' + d.terms + '-semester plan'
  if (over.length === n) return (n === 2 ? 'Neither school fits a ' : 'None of these schools fit a ') + d.terms + '-semester plan'
  if (plans.some(p => p.partial)) return 'Add your credits to test a ' + d.terms + '-semester plan'
  return over.length ? n - over.length + ' of ' + n + ' schools could fit your ' + d.terms + '-semester plan' : (n === 2 ? 'Both schools' : 'All ' + n + ' schools') + ' could fit your ' + d.terms + '-semester plan'
}
function timeline({ d, plans }) {
  const columns = Math.min(12, Math.max(4, d.terms || 0, ...plans.map(p => p.semesters || 0)))
  const labels = Array.from({ length: columns }, (_, i) => termAfter(d, i + 1).replace(/^(\w)\w+ 20/, '$1'))
  return h('div', { class: 'timeline' },
    h('div', { class: 'tl-row tl-head', 'aria-hidden': 'true' }, h('span', {}, 'School'), h('div', { class: 'bar-cells', style: '--n:' + columns }, labels.map(l => h('span', {}, l))), h('span', {}, 'Earliest finish')),
    h('ul', {}, plans.map(p => {
      const extra = p.semesters != null && d.terms ? p.semesters - d.terms : null
      return h('li', { class: 'tl-row' },
        h('div', { class: 'tl-name' }, crest(p.school), h('div', {}, h('strong', {}, p.school.name), h('small', {}, p.why || 'Add the credits you’ll bring'))),
        semesterBar(p.semesters, d.terms, columns),
        h('div', { class: 'tl-end' }, h('strong', {}, p.finish || 'Unknown'),
          p.partial && !(extra > 0) ? h('small', {}, 'Add your credits')
            : extra == null ? h('small', {}, plural(p.semesters, 'semester'))
              : extra > 0 ? h('small', { class: 'late' }, extra + ' more than planned')
                : h('small', { class: 'fits' }, extra ? -extra + ' to spare' : 'Fits your plan')))
    })),
    h('div', { class: 'legend' }, d.terms ? [h('span', {}, h('i', { class: 'cell need' }), 'Needed'), h('span', {}, h('i', { class: 'cell over' }), 'Needed beyond your plan'), h('span', {}, h('i', { class: 'cell spare' }), 'Spare')] : null))
}
/* Quick controls edit the same answers as the form. */
function controls() {
  const stepper = (id, label) => {
    const input = h('input', { type: 'number', id: 'x-' + id, inputmode: 'numeric', min: field[id].min ?? 0, max: field[id].max, step: 'any', placeholder: '–' })
    const push = v => { $(id).value = v; changed(true) }
    const nudge = by => { input.value = Math.min(field[id].max, Math.max(field[id].min ?? 0, (+input.value || 0) + by)); push(input.value) }
    input.oninput = () => push(input.value)
    return h('div', { class: 'stepper' }, h('label', { for: 'x-' + id }, label), h('div', {},
      h('button', { type: 'button', 'aria-label': label + ': one less', onclick: () => nudge(-1) }, '−'), input,
      h('button', { type: 'button', 'aria-label': label + ': one more', onclick: () => nudge(1) }, '+')))
  }
  const start = h('select', { id: 'x-start', onchange: e => { const [t, y] = e.target.value.split(' '); set('term', t); set('year', y); changed(true) } },
    field.year.type.flatMap(([y]) => [['Spring', y], ['Fall', y]]).map(([t, y]) => h('option', { value: t + ' ' + y }, t + ' ' + y)))
  return h('div', { class: 'controls', role: 'group', 'aria-label': 'Try a change' },
    h('div', {}, h('label', { for: 'x-start' }, 'Start'), start), stepper('terms', 'Semesters planned'), stepper('load', 'Credits a semester'), stepper('bring', 'Credits you bring'))
}
const resultParts = { answer: h('div', {}), controls: controls(), chart: h('div', {}), pinned: h('div', { class: 'pinned' }), cards: h('div', { class: 'cards' }), dates: h('section', { class: 'box' }) }
$('results').append(
  h('div', { class: 'answer' }, resultParts.answer, resultParts.controls, resultParts.chart, resultParts.pinned),
  h('h2', { class: 'gap-top' }, 'What each school needs'), resultParts.cards, resultParts.dates)

function renderResults(plan) {
  const { d, plans, gaps, checks, dates, passed, blank, biz } = plan
  const nextDate = dates.find(x => x.iso && x.iso >= today())
  const where = [...new Set(gaps.map(g => g.school))]
  const facts = [plural(gaps.length, 'gap') + ' to fix' + (where.length && where.length <= 3 && plans.length > 1 ? ' (' + where.join(', ') + ')' : ''), plural(checks.length, 'detail') + ' to confirm']
  resultParts.answer.replaceChildren(
    h('p', { class: 'context' }, (sample === 'Example' ? 'Example student · ' : '') + planLabel(d)),
    h('h1', {}, blank ? 'Start with the credits you’ll bring' : headline(plan)),
    h('p', {}, blank ? 'Fill in the numbers below, or answer the full set of questions under Your details.' : facts.join(', ') + '.' + (nextDate ? ' Next deadline: ' + nextDate.name + ', ' + shortDate(nextDate.iso) + ' (' + countdown(nextDate.iso).toLowerCase() + ').' : '')),
    passed.length && !blank ? h('p', { class: 'warnline' }, 'The published deadline has passed for ' + passed.map(x => x.name).join(', ') + '. Ask whether they still take applications.') : '')
  $('x-start').value = d.term + ' ' + d.year
  for (const id of ['terms', 'load', 'bring']) if (document.activeElement !== $('x-' + id)) $('x-' + id).value = $(id).value
  resultParts.chart.replaceChildren(timeline(plan), h('p', { class: 'fine' }, 'Best case: it assumes every credit you bring counts' + (d.load ? '' : ' and you take 15 credits a semester') + '. Schools often accept fewer.'))

  const summary = { label: picks.map(id => schools.find(s => s.id === id).abbr).join('/') + ' · ' + planLabel(d) + ' · ' + (d.terms || '?') + ' semesters × ' + (d.load || '?') + ' credits', gaps: gaps.map(g => g.school + ' · ' + g.text), checks: checks.map(g => g.school + ' · ' + g.text), capacity: cap(d) }
  const list = (title, rows) => rows.length ? h('div', {}, h('h3', {}, title), h('ul', {}, rows.map(r => h('li', {}, r)))) : ''
  const names = plans.map(p => p.school.name)
  resultParts.pinned.replaceChildren(...(blank ? [] : base ? [
    h('div', { class: 'line' }, h('p', {}, h('strong', {}, 'Compared with: '), base.label), h('button', { type: 'button', onclick: () => { base = null; touch(); render() } }, 'Stop comparing')),
    list('Fixed', base.gaps.filter(g => !summary.gaps.includes(g) && names.some(n => g.startsWith(n + ' · ')))),
    list('New gaps', summary.gaps.filter(g => !base.gaps.includes(g))),
    summary.gaps.length === base.gaps.length && summary.gaps.every(g => base.gaps.includes(g)) ? h('p', { class: 'fine' }, 'Same gaps so far. Change a number above.') : ''
  ] : [h('button', { type: 'button', class: 'link', onclick: () => { base = summary; touch('Remembered this version. Change a number to see which gaps open or close.'); render() } }, 'Remember this version and compare changes')]).filter(Boolean))

  resultParts.cards.replaceChildren(...plans.map(p => h('article', { class: 'card' },
    h('header', {}, crest(p.school), h('div', {}, h('h3', {}, p.school.name), h('small', {}, biz ? p.school.program : p.school.full.split(' · ')[1] || 'University rules'))),
    p.groups.map(g => {
      if (g.key === 'p' && !biz) return h('p', { class: 'skipped' }, 'Program rules aren’t checked for this major.')
      const id = 'sec-' + p.school.id + '-' + g.key
      return h('details', { id, open: toggled.get(id) ?? g.state === 'bad' },
        h('summary', { onclick: e => toggled.set(id, !e.currentTarget.parentElement.open) }, h('span', {}, g.title), h('b', { class: 'tag ' + g.state }, tagText[g.state])),
        h('ul', { class: 'checks' }, g.rows.map(([v, t]) => h('li', { class: v || 'info' }, h('span', { class: 'sr' }, tagText[v] + ': '), phrase(t)))))
    }),
    h('footer', {}, h('span', {}, 'Sources: '), p.links.map((l, i) => [i ? ', ' : '', outLink(l.label, l.url)])))))

  resultParts.dates.replaceChildren(...dates.length ? [
    h('div', { class: 'line' }, h('h2', {}, 'Application deadlines'), h('button', { type: 'button', disabled: !nextDate, onclick: () => download('Vela-' + d.term + '-' + d.year + '.ics', 'text/calendar', calendarFile(dates)) }, 'Add to calendar')),
    h('p', { class: 'fine' }, dates[0].provisional ? 'These are projected from the 2027 dates. Schools haven’t confirmed ' + d.year + ' yet.' : 'The calendar file includes a reminder two weeks before each date.'),
    h('ul', { class: 'deadlines' }, dates.map(x => h('li', {}, h('div', {}, h('strong', {}, x.name), h('small', {}, x.detail)),
      h('div', { class: 'when' }, h('strong', {}, x.iso ? shortDate(x.iso) : 'Ask the school'), x.iso ? h('small', { class: daysUntil(x.iso) < 0 ? 'late' : daysUntil(x.iso) <= 30 ? 'soon' : '' }, countdown(x.iso)) : ''),
      outLink('Check', x.link))))] : [])
}

/* ---------- To-do ---------- */
const filters = { school: h('select', { 'aria-label': 'Filter by school' }), hide: h('input', { type: 'checkbox', id: 'hideDone' }) }
const ownerFor = text => activeProfile.role !== 'Counselor' || /syllabus|coursework|ACIS|writing/i.test(text) ? 'Student' : 'Counselor'
function renderTodo(plan, tasks) {
  const { d, blank, plans } = plan, chosen = filters.school.value
  filters.school.replaceChildren(new Option('All schools', ''), ...plans.map(p => new Option(p.school.name, p.school.name)))
  if (plans.some(p => p.school.name === chosen)) filters.school.value = chosen
  if (blank) return $('todo').replaceChildren(h('div', { class: 'empty' }, h('h2', {}, 'Your to-do list starts with your details'), h('p', {}, 'Answer a few questions and Vela lists what to fix and what to confirm with each school.'), h('p', { class: 'actions' }, h('button', { type: 'button', class: 'primary', onclick: () => show('details', true) }, 'Add your details'))))
  const progress = h('p', { class: 'fine', role: 'status' }), meter = h('progress', { max: tasks.length, 'aria-label': 'Tasks done' })
  const groups = [['bad', 'Fix first', 'These conflict with a published requirement or your timeline.'], ['warn', 'Confirm with the school', 'Vela can’t settle these. Ask, and get the answer in writing.'], ['fill', 'Missing from your details', 'Fill these in so Vela can finish checking.'], ['do', 'Before you apply', '']].map(([state, title, note]) => {
    const rows = tasks.filter(t => t.state === state).map(t => {
      const box = h('input', { type: 'checkbox', checked: done.has(t.id) }), who = h('select', { 'aria-label': 'Who does this' }, ['Student', 'Counselor', 'Family'].map(o => h('option', {}, o))), when = h('input', { type: 'date', 'aria-label': 'Due date' })
      who.value = assignments[t.id]?.owner || ownerFor(t.text); when.value = assignments[t.id]?.due || ''
      box.onchange = () => { box.checked ? done.add(t.id) : done.delete(t.id); touch(); refine(); buildModel(plan, tasks) }
      who.onchange = when.onchange = () => { assignments[t.id] = { owner: who.value, due: when.value }; touch(); buildModel(plan, tasks) }
      const row = h('li', { class: 'task' }, h('label', {}, box, h('span', {}, t.school ? h('strong', {}, t.school) : null, instruction(t))), who, when)
      row.task = t
      return row
    })
    return h('section', { class: 'box' }, h('h2', {}, title), note && h('p', { class: 'fine' }, note), h('ul', { class: 'tasks' }, rows))
  })
  const none = h('p', { class: 'empty', hidden: true }, 'Nothing left here. Clear the filters to see everything.')
  function refine() {
    let any = false
    for (const g of groups) {
      let shown = 0
      for (const row of g.querySelectorAll('.task')) {
        row.hidden = !!(filters.school.value && row.task.school !== filters.school.value) || filters.hide.checked && done.has(row.task.id)
        row.classList.toggle('done', done.has(row.task.id)); if (!row.hidden) shown++
      }
      g.hidden = !shown; any ||= shown > 0
    }
    none.hidden = any
    const n = tasks.filter(t => done.has(t.id)).length
    progress.textContent = n + ' of ' + tasks.length + ' done'; meter.value = n
    $('badge').textContent = tasks.length - n; $('badge').hidden = tasks.length === n
  }
  filters.school.onchange = filters.hide.onchange = refine
  $('todo').replaceChildren(h('div', { class: 'todo-head' }, h('div', {}, progress, meter), h('div', { class: 'filters' }, filters.school, h('label', { class: 'check' }, filters.hide, ' ', h('span', {}, 'Hide finished')))), ...groups, none)
  refine()
}

/* ---------- Report ---------- */
function buildModel(plan, tasks) {
  const { d, on, plans, checks, dates } = plan
  const text = t => (t.school ? t.school + ' · ' : '') + phrase(t.text)
  const rank = t => t.state === 'bad' || t.id.includes('Published dates have passed') ? 0 : assignments[t.id]?.due ? 1 : 2
  const left = tasks.filter(t => !done.has(t.id)).sort((a, b) => rank(a) - rank(b) || (assignments[a.id]?.due || '9999').localeCompare(assignments[b.id]?.due || '9999'))
  model = {
    dates, brand: $('brand').value, followup: $('followup').value, title: 'Transfer plan', headline: headline(plan),
    subtitle: [sample, $('code').value || 'Untitled plan', planLabel(d), 'Sources checked ' + shortDate(date)].filter(Boolean).join(' | '),
    date: new Date().toLocaleDateString('en-US'),
    profile: fields.filter(f => !goalFields.includes(f.id) && on(f.id)).map(f => (f.for ? schoolNames(f) + ' · ' : '') + f.label.replace(/\?$/, '') + ' — ' + (answered(d[f.id]) ? d[f.id] : 'Unknown')),
    actions: left.slice(0, 4).map(t => [assignments[t.id]?.owner || ownerFor(t.text), assignments[t.id]?.due, text(t)].filter(Boolean).join(' · ')),
    remaining: Math.max(left.length - 4, 0), notes: $('notes').value,
    schools: plans.map(p => ({ name: p.school.name, campus: p.school.full, links: p.links, finish: p.finish, partial: p.partial, late: p.semesters != null && d.terms ? p.semesters - d.terms : null,
      why: p.semesters == null ? '' : plural(p.semesters, 'semester') + ' at the earliest. ' + p.why + '.',
      sections: p.groups.map(g => ({ title: g.title, state: g.state, raw: g.rows.map(([v, t]) => [v, phrase(t)]), rows: g.rows.map(([v, t]) => tagText[v] + ' - ' + phrase(t)) })) }))
  }
  renderPreview()
}
function renderPreview() {
  $('pdf').disabled = !model
  $('downloadNote').textContent = ''
  if (!model) return $('preview').replaceChildren(h('p', { class: 'empty' }, 'Your report appears here once you’ve added your details.'))
  const m = model
  $('preview').replaceChildren(...[
    m.brand && h('p', { class: 'brand' }, m.brand), h('h2', {}, m.headline), h('p', { class: 'fine' }, m.subtitle), m.followup && h('p', {}, 'Next meeting: ' + shortDate(m.followup)),
    h('table', {}, h('thead', {}, h('tr', {}, ['School', 'Getting in', 'Program', 'Finishing', 'Earliest finish'].map(t => h('th', { scope: 'col' }, t)))),
      h('tbody', {}, m.schools.map(s => h('tr', {}, h('th', { scope: 'row' }, s.name), s.sections.map(g => h('td', {}, g.state ? h('b', { class: 'tag ' + g.state }, tagText[g.state]) : '–')), h('td', {}, s.partial ? 'Credits needed' : s.finish))))),
    h('h3', {}, 'Next steps'), m.actions.length ? h('ol', {}, m.actions.map(a => h('li', {}, a))) : h('p', {}, 'Everything on the list is done.'), m.remaining ? h('p', { class: 'fine' }, 'Plus ' + m.remaining + ' more in the to-do list.') : null,
    m.notes && [h('h3', {}, 'Notes'), h('p', {}, m.notes)],
    m.schools.map(s => [h('h3', {}, s.campus), s.why && h('p', { class: 'fine' }, s.why), h('ul', { class: 'checks' }, s.sections.flatMap(g => g.raw).map(([v, t]) => h('li', { class: v || 'info' }, h('span', { class: 'sr' }, tagText[v] + ': '), t)))])
  ].flat(9).filter(Boolean))
}
$('pdf').onclick = () => {
  if (!model) return
  const name = 'Vela-' + ($('code').value.trim().replace(/\s+/g, '-') || 'plan') + '.pdf'
  download(name, 'application/pdf', makePDF(model))
  $('downloadNote').textContent = 'Saved as ' + name + ' in your downloads.'
}

/* ---------- Render ---------- */
function render() {
  const plan = compute(), { d, on, issue, blank, gaps, checks, passed } = plan
  for (const f of fields) {
    $('wrap-' + f.id).hidden = !on(f.id)
    if (f.for) $(f.id + '-for').textContent = schoolNames(f)
  }
  for (const p of panels) for (const g of p.querySelectorAll('.specific')) g.hidden = !g.querySelector('.q:not([hidden])')
  stepButtons.forEach((b, i) => {
    const list = i ? steps[i - 1].fields.filter(f => on(f.id)) : []
    b.parentElement.hidden = i > 0 && !list.length
    const n = list.filter(f => answered(d[f.id])).length
    b.lastChild.textContent = i ? n + ' of ' + list.length : picks.length ? picks.length + ' chosen' : 'Pick at least one'
    b.classList.toggle('complete', i ? n === list.length : picks.length > 0)
  })
  for (const box of form.querySelectorAll('[name=school]')) box.checked = picks.includes(box.value)
  $('allSchools').textContent = picks.length === schools.length ? 'Clear all' : 'Select all ten'
  if (stepButtons[step].parentElement.hidden) step = 0
  openStep(step)

  $('error').textContent = issue; $('error').hidden = !issue
  $('save').disabled = !!issue || blank
  showStatus()
  $('results').classList.toggle('stale', !!issue)
  if (issue) { model = null; $('badge').hidden = true; renderPreview(); return }
  renderResults(plan)

  const scope = d.term + '|' + d.year + '|' + d.track + '|'
  const extra = [passed.length && passed.map(x => x.name).join(', ') + ' · Published dates have passed. Ask about availability before applying.',
    'Confirm deadlines and major availability for ' + d.term + ' ' + d.year + ' with each admissions office.', 'Request a written transfer evaluation and map remaining courses by semester.'].filter(Boolean)
  const tasks = [...gaps, ...checks].map(t => ({ ...t, id: scope + t.school + ' · ' + t.text })).concat(extra.map(t => ({ text: t, state: 'do', id: scope + t })))
  renderTodo(plan, tasks)
  if (blank) { $('badge').hidden = true; model = null; renderPreview() } else buildModel(plan, tasks)
}
function changed(quick) {
  dirty = true
  if (sample === 'Example') sample = 'Edited example'
  say('')
  render()
}

/* ---------- Load, save ---------- */
const storedPlans = () => JSON.parse(localStorage.getItem(caseKey) || '[]')
function loadPlan({ data = {}, picks: ids, mode = '', notes = '', reviewed = [], extra = {}, tasks = {}, baseline = null }, saved) {
  form.reset()
  for (const f of fields) set(f.id, data[f.id])
  $('code').value = data.code ?? ''
  $('notes').value = notes
  for (const k of ['private', 'followup']) $(k).value = extra[k] ?? ''
  $('brand').value = extra.brand ?? activeProfile.brand ?? ''
  picks = (ids || (data.track ? originalPicks : [])).filter(id => schools.some(s => s.id === id))
  sample = mode; savedAs = saved ? data.code : ''; assignments = { ...tasks }; done = new Set(reviewed); base = baseline; dirty = false
  toggled = new Map()
  step = picks.length && !hasAnswers() ? 1 : 0
  say('')
  render()
  show(hasAnswers() ? 'results' : 'details')
}
form.oninput = e => {
  if (e.target.name === 'school') picks = schools.map(s => s.id).filter(id => form.querySelector('[name=school][value=' + id + ']').checked)
  changed()
}
form.onsubmit = e => e.preventDefault()
$('allSchools').onclick = () => { picks = picks.length === schools.length ? [] : schools.map(s => s.id); changed() }
for (const id of ['code', 'notes', 'brand', 'private', 'followup']) $(id).oninput = () => { touch(); render() }
$('save').onclick = () => {
  const code = $('code').value.trim() || 'Plan-' + newId().slice(0, 6)
  try {
    const all = storedPlans()
    if (code !== savedAs && all.some(x => x.data.code === code) && !confirm('You already have a plan called ' + code + '. Replace it?')) return
    const plan = { picks, data: { ...values(), code }, notes: $('notes').value, mode: sample, reviewed: [...done], tasks: assignments, baseline: base, extra: { private: $('private').value, brand: $('brand').value, followup: $('followup').value } }
    localStorage.setItem(caseKey, JSON.stringify([plan, ...all.filter(x => x.data.code !== code)]))
    $('code').value = code; savedAs = code; dirty = false
    render()
    say('Saved as ' + code + ' in this browser. Rename it and save again to keep a second version.')
  } catch { say('This browser won’t let Vela save. Download your report instead.') }
}
window.addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = '' } })
window.addEventListener('pageshow', e => { if (e.persisted && selectedProfile().id !== activeProfile.id) location.reload() })

const query = new URLSearchParams(location.search)
if (query.has('case')) {
  const saved = localRead(caseKey, []).find(c => c.data.code === query.get('case'))
  loadPlan(saved || {}, !!saved)
  if (!saved) say('That plan isn’t in this workspace. Check My plans.')
} else if (query.has('new')) {
  const school = query.get('school'), number = k => query.get(k) && Number.isFinite(+query.get(k)) ? +query.get(k) : null
  loadPlan({ picks: schools.some(s => s.id === school) ? [school] : [], data: { track: query.get('track') === 'Business' ? 'Business' : 'University only', bring: number('bring'), terms: number('terms'), load: number('load') } })
} else loadPlan({ data: exampleData, picks: originalPicks, mode: 'Example' })
