// The record finder on /records/: five questions, the record that answers them, then the existing request form
// with two fields left. Design approved by Soso on 23 December 2026 (research/funnel-2026-12-23/drawings).
// Answers stay in this tab (sessionStorage), so Back keeps them and a reload resumes. Typed text is never stored.
import { COUNTRIES, NEEDS, USES, HAVE, SOON, STEPS, FREE_REGISTER, answer, chosen, inWords, readAnswers } from './finder-answers.js?v=20261225a';
import { count } from './count.js?v=20261223a';

const root = document.documentElement, box = document.getElementById('finder'), form = document.getElementById('simple-request-form');
const params = new URLSearchParams(location.search);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SETS = { country: COUNTRIES, need: NEEDS, use: USES, have: HAVE, soon: SOON };
const LABEL = { country: 'Country', need: 'Question', use: 'Used for', have: 'You have', soon: 'Needed' };
const Q = {
  country: ['Which country is the company in?', 'Five short questions, then the record, its limits and the price.'],
  need: ['What are you trying to find out?', 'Choose the closest one.'],
  use: ['What will you use it for?', 'A court may need a different document than a file note.'],
  have: ['What do you already have?', 'Choose the most exact thing. You type it later.'],
  soon: ['How soon do you need it?', 'If your date isn\'t realistic, we say so.'],
};
const NEED_LINE = { own: 'who owns it', sign: 'who can sign', active: 'whether it is active', property: 'what property it has', court: 'court cases', other: 'something else' };
// A sample page stands beside the price only for a level it really shows. Otherwise it stays a small, named link.
const SAMPLE_PICTURE = ['GE', 'AM', 'TR'], SAMPLE_SHOWS = { GE: /^Extract/, AM: /charter|filed changes/, TR: /pack$/ };
const KEY = 'reestri_finder';
// The company typed on the home page. It is only read from the address and shown again, never counted.
const given = params.get('from') === 'home' ? (params.get('company') || '').trim().slice(0, 160) : '';
// With a company in hand, "What do you already have?" is answered. A property needs its address, so there we still ask.
const skipHave = () => !!given && a.need !== 'property';
let a = {}, level = null, screen = 'country', drawnAt = 0, fromLink = false, started = false;

const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ a, level })); } catch {} };
const word = k => inWords(a, k);
function formLink() {
  const p = new URLSearchParams({ form: '1' });
  if (COUNTRIES[a.country] && a.country !== 'other') p.set('country', a.country);
  if (given) p.set('company', given);
  if (params.get('test') === '1') p.set('test', '1');
  return esc('/records/?' + p);
}
const lines = extra => STEPS.map(k => `<div><dt>${LABEL[k]}</dt><dd>${word(k) ? esc(word(k)) : '<span class="blank"></span>'}</dd></div>`).join('') + (extra || '');
const file = extra => `<div class="sheet"><h2>${extra ? 'Your request' : 'Your answers'}</h2><dl>${lines(extra)}</dl></div>`;
const FIRST = `<div class="sheet"><h2>What you get at the end</h2><p>The record that answers your question.</p><p>What it shows, and what it can't show.</p><p>The price and the usual delivery time.</p><p>You see all of it before we ask for an email.</p><p class="calm">Reestri is a private service, not a government registry.</p></div>`;
const aside = html => `<aside class="file" aria-label="Your answers so far">${html}</aside>`;

function question(k) {
  const i = STEPS.indexOf(k), set = SETS[k];
  const trail = [given, ...STEPS.slice(0, i).filter(s => !(s === 'have' && skipHave())).map(word)].filter(Boolean).join(', ');
  return `<section class="q"><div class="where">${i ? '<button type="button" class="link" data-back>Back</button>' : '<span>Find the right record</span>'}<span class="step"><progress max="5" value="${i + 1}" aria-hidden="true"></progress>${i + 1} of 5</span></div>
  ${trail ? `<p class="trail">${esc(trail)}</p>` : ''}<h1 tabindex="-1">${Q[k][0]}</h1><p class="help">${Q[k][1]}</p>
  <div class="options ${['use', 'have', 'soon'].includes(k) ? 'one' : ''}">${Object.entries(set).map(([v, t]) => `<button type="button" data-pick="${v}" aria-pressed="${a[k] === v}">${esc(t)}</button>`).join('')}<button type="button" class="unsure ${Object.keys(set).length % 2 ? 'half' : ''}" data-pick="unsure" aria-pressed="${a[k] === 'unsure'}">${k === 'soon' ? 'I don\'t know yet' : 'Not sure'}</button></div>
  ${i === 0 || (k === 'need' && fromLink) ? `<p class="other-ways"><a href="${formLink()}">I know what I need</a><a href="${formLink()}">I have a list of companies</a></p>` : ''}</section>${i ? aside(file()) : aside(FIRST)}`;
}
const known = k => a[k] && a[k] !== 'unsure';
const asked = () => known('country') && known('need') ? `${COUNTRIES[a.country]}: ${NEED_LINE[a.need]}${known('use') && a.use !== 'other' ? `, for ${USES[a.use].toLowerCase().replace('court case', 'a court case')}` : ''}.` : 'You weren\'t sure, and that\'s fine.';
function result() {
  const r = answer(a), head = '<div class="where"><button type="button" class="link" data-back>Back</button><span></span></div>';
  if (r.person) return `<section class="result">${head}<h1 tabindex="-1">${esc(r.title)}</h1><p class="asked">${esc(asked())}</p><ul class="alone">${r.limits.map(x => `<li>${esc(x)}</li>`).join('')}<li>You get a written answer within one working day. If it can't be done, he says so.</li></ul><div class="send"><button type="button" class="btn" data-request>Send the question</button><p class="calm">No account. No payment now.</p></div></section>${aside(file())}`;
  if (level === null || !r.levels[level]) level = r.rec;
  const l = r.levels[level], main = level === r.rec, sample = r.samples[0];
  const cta = text => l.name === FREE_REGISTER ? '<a class="btn" href="https://record.minjust.gov.kg/" target="_blank" rel="noopener">Open the free register</a>' : `<button type="button" class="btn" data-request>${l.price === 'Free' ? 'Ask for the free note' : text}</button>`;
  const price = main ? r.price : l.price, time = main ? r.time : l.time;
  const page = sample && SAMPLE_SHOWS[a.country]?.test(l.name), free = price === 'Free' || l.name === FREE_REGISTER;
  return `<section class="result">${head}<h1 tabindex="-1">${esc(r.title)}</h1><p class="asked">${esc(asked())} <button type="button" class="link" data-change>Change</button></p>
  <div class="proof${page ? '' : ' plain'}">${page ? `<a class="page" href="${esc(sample[1])}" target="_blank" rel="noopener" data-sample><img src="/assets/finder/sample-${a.country}.jpg?v=20261224a" width="496" height="702" alt="First page of the sample, made from public records"><span>Open the sample</span></a>` : ''}
  <div class="terms"><p class="now">${esc(price)}</p><p class="time">${esc(time)}</p>${main ? `<p>${r.rush ? esc(r.rush) + '. ' : ''}${esc(r.cost)}.</p>` : ''}${free ? '' : `<p>If the record can't be obtained, you get its price back, minus any official fee already spent on trying. <a href="/refunds/">Refunds</a></p>`}</div>
  <div class="fit"><div><h2>Shows</h2><ul>${r.shows.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div><h2>Doesn't show</h2><ul>${r.limits.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div></div>
  ${r.ask ? `<p class="ask">${esc(r.ask)}</p>` : ''}
  ${sample && !page ? `<div class="sample">${SAMPLE_PICTURE.includes(a.country) ? `<img src="/assets/finder/sample-${a.country}.jpg?v=20261224a" width="92" height="118" alt="First page of the sample">` : ''}<p><a href="${esc(sample[1])}" target="_blank" rel="noopener" data-sample>${esc(sample[0])}</a><br>Made from public records.</p></div>` : ''}</section>
  <section class="choose" aria-label="Price"><h2>${r.levels.length > 1 ? 'Choose what you need' : 'What you order'}</h2>
  ${r.levels.length > 1 ? `<div class="levels" role="radiogroup" aria-label="Choose what you need">${r.levels.map((x, i) => `<label><input type="radio" name="level" value="${i}" ${i === level ? 'checked' : ''}><b><span>${esc(x.name)}</span><span>${esc(x.price)}</span></b><small>${i === r.rec ? '<em>Recommended for your question.</em> ' : ''}${esc(x.what)}</small></label>`).join('')}</div>` : `<p class="only"><b>${esc(l.name)}</b><br>${esc(l.what)}</p>`}
  <p class="now">${esc(price)}</p><p class="time">${esc(time)}${r.rush && main ? `<br>${esc(r.rush)}` : ''}</p>
  ${cta('Ask for this record')}<p class="calm">${main ? `<span class="cost">${esc(r.cost)}. </span>` : ''}${price === 'Free' ? '' : 'Soso confirms the price in writing before you pay.'}</p>
  ${free ? '' : `<p class="calm refund">If the record can't be obtained, you get its price back, minus any official fee already spent on trying. <a href="/refunds/">Refunds</a></p>`}</section>
  <div class="sticky"><div><strong>${esc(price)}</strong>${esc(time)}</div>${cta('Ask for this')}</div>`;
}
const HAVE_FIELD = {
  number: ['Company registration number', 'You can add the name too.', 'For example 202886010'],
  address: ['Address or cadastral code', 'You can add the company name too.', 'As written in your papers'],
  name: ['Company name', 'If several companies share the name, we ask you before ordering.', 'As written in your papers'],
  document: ['Company name on the document', 'You can send the document later, by email.', 'As written in your papers'],
};
// The existing form does the sending, the security check and the receipt. Here it only gets shorter:
// hidden fields are the ones the five answers already gave.
function request() {
  const c = chosen(a, level), [label, hint, example] = HAVE_FIELD[a.have] || ['Company name or number', 'Or what you know about it.', 'As written in your papers'];
  form.dataset.finder = JSON.stringify({ answers: a, level });
  document.getElementById('request-title').textContent = c.person ? 'What should Soso check?' : 'Which company?';
  document.getElementById('request-intro').textContent = c.needsWords ? 'Three short things and it is sent.' : given ? 'Check the company and add your email.' : 'We have your answers. Two things are missing.';
  document.getElementById('finder-back').innerHTML = `<div class="where"><button type="button" class="link" data-back>Back</button><span></span></div><p class="trail">${esc(c.person ? asked() : `${COUNTRIES[a.country]}, ${c.record}, ${c.price}`)}</p>`;
  document.getElementById('finder-file').innerHTML = file(c.person ? '' : `<div><dt>Record</dt><dd>${esc(c.record)}</dd></div><div><dt>Price</dt><dd>${esc(c.price)}</dd></div>`);
  document.getElementById('company-label').textContent = label;
  document.getElementById('company-hint').textContent = hint;
  form.elements.companyList.placeholder = example;
  form.elements.companyList.rows = 1;
  document.getElementById('needs-details').hidden = !c.person;
  document.getElementById('request-need-label').textContent = 'Your question';
  document.getElementById('request-need-mark').textContent = c.needsWords ? '' : '(optional)';
  document.getElementById('request-need-hint').textContent = c.needsWords ? 'In your own words. One line is enough.' : 'Anything that helps Soso check.';
  form.elements.notes.placeholder = c.needsWords ? 'For example: who owned the company in 2021?' : '';
  document.getElementById('send-request').textContent = c.free ? 'Ask for the free note' : 'Send request';
}
function draw(focus) {
  root.dataset.screen = screen;
  if (screen === 'request') request();
  else { delete form.dataset.finder; box.innerHTML = STEPS.includes(screen) ? question(screen) : result(); box.classList.toggle('has-sticky', !!box.querySelector('.sticky')); }
  drawnAt = focus ? performance.now() : 0;
  if (focus) { scrollTo({ top: 0, behavior: 'instant' }); (screen === 'request' ? document.getElementById('request-title') : box.querySelector('h1'))?.focus({ preventScroll: true }); }
}
function counted() {
  if (screen === 'answer') { const c = chosen(a, null); count('answer', a.country, c.person ? 'person' : c.free ? 'free' : 'record'); }
}
function go(next) { screen = next; save(); history.pushState({ finder: screen }, ''); draw(true); counted(); }
const afterPick = k => {
  const toPerson = ['country', 'need'].includes(k) && ['unsure', 'other'].includes(a[k]);
  if (toPerson || k === 'soon') return 'answer';
  const next = STEPS[STEPS.indexOf(k) + 1];
  return next === 'have' && skipHave() ? 'soon' : next;
};
function back() {
  if (screen === 'request') return go('answer');
  if (screen === 'answer') return go(['country', 'need'].find(k => ['unsure', 'other'].includes(a[k])) || [...STEPS].reverse().find(k => a[k] !== undefined) || 'country');
  const before = STEPS[Math.max(0, STEPS.indexOf(screen) - 1)];
  go(before === 'have' && skipHave() ? 'use' : before);
}
function click(e) {
  const t = e.target.closest('button,a'); if (!t) return;
  if (t.dataset.pick) {
    // A quick second tap must not answer the next question by accident.
    if (performance.now() - drawnAt < 250 && drawnAt) return;
    a[screen] = t.dataset.pick; level = null;
    if (!started) { started = true; count('start', a.country); }
    // "Not sure" leads straight to a person, so later answers from an earlier try no longer count.
    if (afterPick(screen) === 'answer') for (const k of STEPS.slice(STEPS.indexOf(screen) + 1)) delete a[k];
    count(screen, a.country, a[screen]);
    if (screen === 'use' && skipHave()) { a.have = /^[\d\s.-]{6,}$/.test(given) ? 'number' : 'name'; count('have', a.country, a.have); }
    go(afterPick(screen));
  } else if ('request' in t.dataset) go('request');
  else if ('change' in t.dataset) go('need');
  else if ('back' in t.dataset) back();
  else if ('sample' in t.dataset) count('sample', a.country);
}

if (box && form && root.dataset.records === 'finder') {
  const linked = COUNTRIES[params.get('country')] && params.get('country') !== 'other' ? params.get('country') : null;
  fromLink = !!linked;
  const resumed = history.state?.finder;
  try {
    const kept = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    if (resumed && kept) { a = readAnswers(kept.a) || {}; level = Number.isInteger(kept.level) ? kept.level : null; }
  } catch {}
  // Coming from a country guide or price list, the first question is already answered.
  if (linked && !(resumed && a.country)) a = { country: linked };
  const early = () => ['country', 'need'].some(k => ['unsure', 'other'].includes(a[k]));
  const reachable = s => STEPS.includes(s) ? STEPS.slice(0, STEPS.indexOf(s)).every(k => a[k] !== undefined) : ['answer', 'request'].includes(s) && (early() || STEPS.every(k => a[k] !== undefined));
  screen = resumed && reachable(resumed) ? resumed : linked ? 'need' : 'country';
  history.replaceState({ finder: screen }, '');
  draw(false);
  if (!resumed) count('view', a.country);
  box.addEventListener('click', click);
  document.getElementById('finder-back').addEventListener('click', click);
  box.addEventListener('change', e => {
    if (e.target.name !== 'level') return;
    level = +e.target.value; save();
    const y = scrollY; draw(false); scrollTo({ top: y, behavior: 'instant' });
    box.querySelector(`input[value="${level}"]`)?.focus({ preventScroll: true });
  });
  addEventListener('popstate', e => {
    // After sending, or for a step that no longer has its answers, start again from the top.
    if (root.dataset.screen === 'sent') { location.reload(); return; }
    if (!e.state?.finder) return;
    screen = reachable(e.state.finder) ? e.state.finder : 'country'; draw(true);
  });
  document.addEventListener('reestri:sent', () => { root.dataset.screen = 'sent'; a = {}; level = null; try { sessionStorage.removeItem(KEY); } catch {} history.replaceState(null, ''); });
  const know = document.querySelector('.header-action');
  if (know) { know.textContent = 'I know what I need'; know.setAttribute('href', formLink().replace(/&amp;/g, '&')); }
} else if (box) {
  count('view', COUNTRIES[params.get('country')] ? params.get('country') : '');
}
