/* Small helpers shared by every page. Text always goes in as text nodes, never as HTML. */
function h(tag, props, ...children) {
  const el = document.createElement(tag)
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue
    if (k.startsWith('on')) el[k] = v
    else if (k === 'class') el.className = v
    else if (k === 'style') el.style.cssText = v
    else el.setAttribute(k, v === true ? '' : v)
  }
  el.append(...children.flat(9).filter(c => c != null && c !== false))
  return el
}
const plural = (n, one, many = one + 's') => n + ' ' + (n === 1 ? one : many)
const outLink = (label, href) => h('a', { href, target: '_blank', rel: 'noopener' }, label, h('span', { class: 'out', 'aria-hidden': 'true' }, '\u00a0↗'))
function today() { const n = new Date(); return new Date(n - n.getTimezoneOffset() * 60000).toISOString().slice(0, 10) }
function daysUntil(iso) { return Math.round((new Date(iso + 'T12:00:00Z') - new Date(today() + 'T12:00:00Z')) / 864e5) }
function shortDate(iso, year = true) {
  return new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(year ? { year: 'numeric' } : {}) })
}
function countdown(iso) {
  const n = daysUntil(iso)
  return n < 0 ? 'Passed' : n === 0 ? 'Due today' : n === 1 ? 'Due tomorrow' : n <= 120 ? n + ' days left' : 'In ' + Math.round(n / 30.4) + ' months'
}
const crest = s => h('span', { class: 'crest', style: '--ink:' + s.ink, 'aria-hidden': 'true' }, s.abbr)

/* One semester bar. Solid: needed and inside the plan. Striped: needed beyond it.
   Outline: planned semesters the school does not require. */
function semesterBar(needed, planned, columns) {
  const cells = []
  for (let i = 0; i < columns; i++) {
    const inNeed = needed != null && i < needed, inPlan = planned != null && i < planned
    cells.push(h('span', { class: 'cell ' + (inNeed && (inPlan || planned == null) ? 'need' : inNeed ? 'over' : inPlan ? 'spare' : '') }))
  }
  return h('div', { class: 'bar-cells', style: '--n:' + columns, 'aria-hidden': 'true' }, cells)
}
function newId() {
  return globalThis.crypto?.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2, 10)
}
function download(name, type, data) {
  const url = URL.createObjectURL(new Blob([data], { type }))
  const a = h('a', { href: url, download: name })
  document.body.append(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}

/* Calendar file with a reminder two weeks before each date. */
function calendarFile(dates) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z'
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Vela//Transfer Planner//EN',
    ...dates.filter(x => x.iso && x.iso >= today()).flatMap(x => ['BEGIN:VEVENT',
      'UID:' + x.name.replace(/[^A-Za-z]/g, '') + x.iso + '@vela.local', 'DTSTAMP:' + stamp,
      'DTSTART;VALUE=DATE:' + x.iso.replaceAll('-', ''),
      'SUMMARY:' + (x.provisional ? 'Verify date - ' : '') + x.name + ' transfer application - ' + x.cycle,
      'DESCRIPTION:' + (x.detail + ' Confirm the date with the school.').replace(/([,;\\])/g, '\\$1'),
      'URL:' + x.link,
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + x.name + ' transfer application due in two weeks', 'TRIGGER:-P14D', 'END:VALARM',
      'END:VEVENT']), 'END:VCALENDAR']
  return lines.map(l => l.replace(/(.{72})(?=.)/g, '$1\r\n ')).join('\r\n') + '\r\n'
}
