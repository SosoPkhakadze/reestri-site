// Step counts for the records page. Sends which step was reached and which button was chosen.
// Never sends typed text, a company name or an email. Our own browsers (?own=1, set in site.js), robots and
// forced preview versions are left out.
const params = new URLSearchParams(location.search);
const live = /^(www\.)?reestri\.io$/.test(location.hostname);
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
const url = local ? '/__dev/step' : live ? 'https://api.reestri.io/step' : 'https://reestri-desk-test.soso-pkhakadze-dev.workers.dev/step';
const read = key => { try { return sessionStorage.getItem(key) || ''; } catch { return ''; } };
const ours = () => { if (params.get('own') === '1') return true; try { return localStorage.getItem('reestri_own') === '1'; } catch { return false; } };

// "google / cpc / reestri-test / keyword ..." becomes "google / cpc / reestri-test". Without a tag: the first site they came from.
function source() {
  if (params.get('utm_source') || params.get('gclid')) return [params.get('utm_source') || 'google', params.get('utm_medium'), params.get('utm_campaign')].filter(Boolean).join(' / ').slice(0, 80);
  const tagged = read('reestri_src');
  if (tagged) return tagged.split(' / ').filter(p => !/^(group|keyword|landed) |^\d{4}-/.test(p)).slice(0, 3).join(' / ').slice(0, 80);
  const first = read('reestri_ref');
  if (first) return first;
  try { const host = document.referrer ? new URL(document.referrer).hostname : ''; return host && host !== location.hostname ? host : 'direct'; } catch { return 'direct'; }
}
let id = read('reestri_visit');
if (!/^[a-f0-9]{16}$/.test(id)) {
  id = [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, '0')).join('');
  try { sessionStorage.setItem('reestri_visit', id); } catch {}
}
// Attached to the request too, so quoted, accepted and paid can be counted back to the same visit. Empty for our own visits.
export function visit() {
  if (ours() || navigator.webdriver || document.documentElement.dataset.forced) return null;
  const w = innerWidth;
  return { id, version: document.documentElement.dataset.version || 'finder', path: document.documentElement.dataset.records || 'form', source: source(),
    lang: (navigator.language || '').slice(0, 2).toLowerCase(), width: w < 600 ? 'phone' : w < 900 ? 'tablet' : 'desktop' };
}
export function count(event, country = '', detail = '') {
  const v = visit();
  if (!v) return;
  try { navigator.sendBeacon(url, JSON.stringify({ ...v, event, country, detail })); } catch {}
}
