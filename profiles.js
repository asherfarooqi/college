/* Workspaces group plans on one browser. They are labels, not accounts.
   Storage keys keep the original "transferiq" prefix so earlier saved plans still open. */
const profileStore = 'transferiq.profiles.v1'
function localRead(k, fallback) { try { return JSON.parse(localStorage.getItem(k)) ?? fallback } catch { return fallback } }
function profiles() { return [{ id: 'default', label: 'Personal workspace', role: 'Local' }, ...localRead(profileStore, [])] }
function selectedProfile() { const all = profiles(); return all.find(p => p.id === localRead('transferiq.active', null)) || all[0] }
const activeProfile = selectedProfile()
const caseKey = 'transferiq.cases.v1' + (activeProfile.id === 'default' ? '' : '.' + activeProfile.id)
