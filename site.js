/* Home, Schools and My plans. */
const get = id => document.getElementById(id)

/* ---------- Home: quick estimate ---------- */
if (get('quick')) {
  get('qSchool').append(...schools.map(s => new Option(s.name, s.id)))
  const update = () => {
    const school = schools.find(s => s.id === get('qSchool').value), typed = get('qCredits').value
    const bring = typed !== '' && get('qCredits').validity.valid ? +typed : null
    const d = { term: 'Fall', year: '2027', track: get('qBusiness').checked ? 'Business' : 'University only', bring, load: 15 }
    const e = estimate(school, d), extra = e.credits == null ? 0 : e.semesters - e.credits
    const url = 'planner.html?new&school=' + school.id + '&track=' + encodeURIComponent(d.track) + '&load=15' + (bring == null ? '' : '&bring=' + bring + '&terms=' + e.credits)
    get('qResult').replaceChildren(...bring == null ? [h('p', { class: 'fine' }, 'Enter your credits to see an estimate.')] : [
      semesterBar(e.semesters, e.credits, Math.max(e.semesters, 4)),
      h('p', { class: 'finish' }, 'Earliest finish: ', h('strong', {}, e.finish)),
      h('p', {}, extra > 0
        ? 'Your credits alone would take ' + plural(e.credits, 'semester') + ' from fall 2027. ' + e.why + ', so plan for ' + e.semesters + '.'
        : plural(e.semesters, 'semester') + ' from fall 2027: ' + e.why + '.'),
      h('p', { class: 'line' }, h('span', { class: 'fine' }, 'If every credit counts.'), h('a', { href: url }, 'Build this plan'))])
  }
  get('quick').oninput = update
  get('quick').onsubmit = e => e.preventDefault()
  update()
  get('shortcuts').append(...schools.map(s => h('a', { href: 'schools.html#' + s.id }, crest(s), s.name)))
}

/* ---------- Schools ---------- */
const overviews = {
  uva: ['You need 24 transferable credits and a full year since high school. AP and dual enrollment don’t count toward the 24.', 'McIntire admits transfers in fall only and takes three years, so it can stretch a two-year plan. Spring entry is limited to Arts & Sciences.'],
  vt: ['You need 12 credits attempted after high school. Classes in progress count.', 'Pamplin wants calculus, economics and accounting done first. At least 25% of the degree has to be earned at Virginia Tech.'],
  wm: ['You need college classes after high school, no prior bachelor’s degree, and to be eligible to return to your last full-time college.', 'Mason School of Business has a separate application after at least one semester at W&M. Plan on 60 credits there.'],
  gmu: ['Under 24 earned credits, you also send a high school transcript. Mason lists a 2.5 GPA for competitive applicants.', 'Check the 45 upper-level credits you’ll need and the limits on two-year and exam credit.'],
  jmu: ['Every transfer applicant sends a final high school transcript or GED. A 3.0 GPA is competitive.', 'Direct entry to COB 300 has its own 3.0 GPA and course list. Plan on at least two regular semesters and 30 credits at JMU.'],
  vcu: ['Priority review starts at 24 credits. Below that, send your high school transcript.', 'At least a quarter of the degree has to be earned at VCU. The business core depends on your concentration.'],
  odu: ['Under 24 college credits, send a high school transcript. Military credit doesn’t count toward the 24.', 'Strome requirements vary by major. Accounting, for example, needs at least 25% of its credits through ODU.'],
  umd: ['You need 12 credits completed after high school at a regionally accredited college. Under 30, send your high school transcript.', 'Smith needs a 3.0 GPA, 45 credits by the end of the semester you apply, and three gateway courses.'],
  rutgers: ['You need final grades for at least 12 credits taken after high school. Under 24, send a high school transcript.', 'Rutgers Business takes outside transfers in fall only, with a 3.0 GPA, four-credit precalculus and two foundation courses.'],
  psu: ['Direct transfer to University Park needs four full-time semesters and a 2.5 GPA. Other campuses are different.', 'Some majors don’t take transfers, so check yours first. You’ll need to earn 36 of your last 60 credits at Penn State.']
}
if (get('schoolList')) {
  const when = (s, term) => { const c = cutoff(s, { term, year: '2027' }); return c.iso ? shortDate(c.iso, false) : 'Ask' }
  get('checked').textContent = 'Sources checked ' + shortDate(date)
  get('glanceTable').append(
    h('thead', {}, h('tr', {}, ['School', 'Fall deadline', 'Spring deadline', 'Credits to apply', 'GPA', 'Must finish there', 'Business'].map(t => h('th', { scope: 'col' }, t)))),
    h('tbody', {}, schools.map(s => h('tr', {}, h('th', { scope: 'row' }, h('a', { href: '#' + s.id }, crest(s), s.name)), h('td', { class: 'date' }, when(s, 'Fall')), h('td', { class: 'date' }, when(s, 'Spring')),
      facts[s.id].map(f => h('td', { class: f ? '' : 'none' }, f || 'Not listed'))))))
  get('schoolList').append(...schools.map(s => h('article', { class: 'card', id: s.id },
    h('header', {}, crest(s), h('div', {}, h('h3', {}, s.full), h('small', {}, s.program))),
    h('dl', {}, ['Fall', 'Spring'].map(t => { const c = cutoff(s, { term: t, year: '2027' }); return h('div', {}, h('dt', {}, t + ' 2027'), h('dd', {}, c.iso ? shortDate(c.iso) : 'Ask the school'), h('dd', { class: 'fine' }, c.iso ? countdown(c.iso) : 'Rolling review')) })),
    h('div', { class: 'body' }, overviews[s.id].map(t => h('p', {}, t)), h('p', {}, h('a', { class: 'btn', href: 'planner.html?new&school=' + s.id }, 'Plan for ' + s.name))),
    h('footer', {}, 'Sources: ', s.sources.map(([name, url], i) => [i ? ', ' : '', outLink(name, 'https://' + url)])))))
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
}

/* ---------- My plans ---------- */
if (get('cases')) {
  const dialog = get('profiles')
  const read = () => localRead(caseKey, [])
  const picksOf = c => schools.filter(s => (c.picks || ['uva', 'vt', 'wm']).includes(s.id))
  const tell = text => { get('message').textContent = text; get('message').hidden = !text }
  if (activeProfile.id !== 'default') get('welcome').textContent = activeProfile.label
  get('where').textContent = 'Saved in this browser only.'
  function draw() {
    const data = read(), now = today()
    data.sort((a, b) => (a.extra?.followup >= now ? a.extra.followup : '9999').localeCompare(b.extra?.followup >= now ? b.extra.followup : '9999'))
    get('empty').hidden = data.length > 0; get('saved').hidden = !data.length; get('export').disabled = !data.length
    const term = get('find').value.trim().toLowerCase()
    const rows = data.filter(c => [c.data.code, c.data.track, c.data.term, c.data.year, ...picksOf(c).map(s => s.name)].join(' ').toLowerCase().includes(term))
    get('cases').replaceChildren(...rows.length ? rows.map(c => {
      const due = picksOf(c).map(s => cutoff(s, c.data)).filter(x => x.iso && x.iso >= now).sort((a, b) => a.iso.localeCompare(b.iso))[0]
      return h('div', { class: 'plan-row' },
        h('div', {}, h('h3', {}, h('a', { href: 'planner.html?case=' + encodeURIComponent(c.data.code) }, c.data.code)), h('p', {}, c.data.term + ' ' + c.data.year + ', ' + (c.data.track === 'Business' ? 'business' : 'another major')), h('p', { class: 'crests' }, picksOf(c).map(crest), h('span', { class: 'sr' }, picksOf(c).map(s => s.name).join(', ')))),
        h('div', {}, h('small', {}, 'Next deadline'), h('p', {}, due ? shortDate(due.iso, false) + ', ' + due.name : 'None ahead')),
        h('div', {}, h('small', {}, 'Next meeting'), h('p', {}, c.extra?.followup ? shortDate(c.extra.followup, false) + (c.extra.followup < now ? ' (passed)' : '') : 'Not set')),
        h('button', { type: 'button', 'aria-label': 'Delete ' + c.data.code, onclick: () => {
          if (!confirm('Delete ' + c.data.code + ' from this browser? This can’t be undone.')) return
          localStorage.setItem(caseKey, JSON.stringify(read().filter(x => x.data.code !== c.data.code))); tell('Deleted ' + c.data.code + '.'); draw()
        } }, 'Delete'))
    }) : [h('p', { class: 'empty' }, 'No plans match that search.')])
  }
  draw(); get('find').oninput = draw

  /* Backup and restore */
  get('export').onclick = () => { download('Vela-backup-' + today() + '.json', 'application/json', JSON.stringify({ app: 'vela', version: 1, saved: today(), workspace: activeProfile.label, plans: read() }, null, 1)); tell('Backup downloaded. It includes private notes, so keep it somewhere safe.') }
  get('import').onclick = () => get('file').click()
  get('file').onchange = async e => {
    const file = e.target.files[0]; e.target.value = ''
    if (!file) return
    try {
      const { app, plans } = JSON.parse(await file.text())
      const good = Array.isArray(plans) ? plans.filter(p => p && typeof p.data?.code === 'string' && /^[\w -]{1,40}$/.test(p.data.code)) : []
      if (app !== 'vela' || !good.length) return tell('That file isn’t a Vela backup, or it has no plans in it.')
      const mine = read(), clash = good.filter(p => mine.some(m => m.data.code === p.data.code))
      if (clash.length && !confirm('This replaces ' + plural(clash.length, 'plan') + ' you already have: ' + clash.map(p => p.data.code).join(', ') + '. Continue?')) return
      const codes = new Set(good.map(p => p.data.code))
      localStorage.setItem(caseKey, JSON.stringify([...good, ...mine.filter(m => !codes.has(m.data.code))]))
      draw(); tell('Restored ' + plural(good.length, 'plan') + '.')
    } catch { tell('Vela couldn’t read that file. Choose a backup downloaded from this page.') }
  }

  /* Workspaces */
  function select(id) { try { localStorage.setItem('transferiq.active', JSON.stringify(id)); location.reload() } catch { get('feedback').textContent = 'This browser is blocking storage, so workspaces can’t be used.' } }
  get('choices').append(...profiles().map(p => h('div', { class: 'line' }, h('span', {}, p.label, p.id === 'default' ? '' : ' (' + p.role + ')'), h('button', { type: 'button', disabled: p.id === activeProfile.id, onclick: () => select(p.id) }, p.id === activeProfile.id ? 'Current' : 'Switch'))))
  get('manage').onclick = () => dialog.showModal(); get('exit').onclick = () => dialog.close()
  dialog.onclick = e => { if (e.target === dialog) dialog.close() }
  get('role').onchange = () => { get('practiceRow').hidden = get('role').value === 'Student' }
  get('create').onsubmit = e => {
    e.preventDefault()
    const label = get('nickname').value.trim(), role = get('role').value
    if (!label || profiles().some(p => p.label.toLowerCase() === label.toLowerCase())) { get('feedback').textContent = 'You already have a workspace with that name.'; return }
    try {
      const item = { id: newId(), label, role, brand: role === 'Student' ? '' : get('practice').value.trim() }
      localStorage.setItem(profileStore, JSON.stringify([...profiles().slice(1), item])); select(item.id)
    } catch { get('feedback').textContent = 'This browser couldn’t save the workspace.' }
  }
  window.addEventListener('pageshow', e => { if (e.persisted) location.reload() })
}
