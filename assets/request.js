import { inquiryPayload, replyAddressReview, nextSteps, COUNTRIES, COUNTRY_NAMES } from './request-model.js?v=20261223a';
import { chosen, inWords } from './finder-answers.js?v=20261224b';
import { count, visit } from './count.js?v=20261223a';
import { verificationRequest } from './verify-email.js?v=20261209b';
const $ = q => document.querySelector(q);
const form = $('#simple-request-form');
const params = new URLSearchParams(location.search);
const live = /^(www\.)?reestri\.io$/.test(location.hostname);
const local = ['localhost', '127.0.0.1'].includes(location.hostname) && params.get('test') === '1';
const api = local ? '/__dev/order' : live ? 'https://api.reestri.io/order' : 'https://reestri-desk-test.soso-pkhakadze-dev.workers.dev/order';
const sitekey = live ? '0x4AAAAAAGKS3j4B0BufS7J-' : '1x00000000000000000000AA';
const mode = params.get('mode') === 'note' ? 'note' : 'inquiry';
// The finder (finder.js) leaves its five answers on the form. Then the record, price and mode come from them.
const fromFinder = () => { try { const f = JSON.parse(form.dataset.finder || 'null'); return f && chosen(f.answers, f.level) && { ...chosen(f.answers, f.level), raw: form.dataset.finder }; } catch { return null; } };
let sending = false, widget = null;
// A receipt's management capability stays in this module's memory only.
let receiptVerification = null, receiptBusy = false, cooldownTimer = null, changeBlockedUntil = 0;
const el = name => form.elements.namedItem(name);
if (mode === 'note') document.querySelectorAll('[data-paid-only]').forEach(label => { label.hidden = true; });
if (COUNTRIES.includes(params.get('country')) && !(mode === 'note' && !['AM', 'GE'].includes(params.get('country')))) el('country').value = params.get('country');
if (params.get('watch') === '1') {
  el('notes').value = 'Company watch, 3 months (USD 249): please watch these companies for changes in owners, directors and status.';
}
el('companyList').value = (params.get('company') || '').slice(0, 3400);
// Preserve deep links while older cached HTML still contains the disclosure.
const brief = $('#needs-details');
if (brief?.tagName === 'DETAILS' && (params.get('describe') === '1' || params.get('watch') === '1')) brief.open = true;
if (mode === 'note') {
  $('#request-title').textContent = 'Ask for a free first note.';
  $('#request-intro').textContent = 'One company, for a firm new to Reestri. Soso reviews what the public registers show.';
  $('#company-hint').textContent = 'One company only. Paid official documents are quoted separately.';
  $('#send-request').textContent = 'Ask for the free note';
  $('#deadline-field').hidden = true;
  const needLabel = $('#request-need-label'), needHint = $('#request-need-hint');
  if (needLabel) needLabel.textContent = 'Anything you want us to check?';
  el('notes').placeholder = 'Tell me what you want to find out from the public registers';
 $('#request-need-mark').textContent = '(optional)';
  if (needHint) needHint.textContent = 'You can leave this blank. Paid official documents are quoted separately.';
}
const prices = $('#request-prices');
const priceSidebar = prices.parentElement;
const requestTitle = $('.request-title-block');
const priceLayout = matchMedia('(min-width: 901px)');
function setPriceLayout() {
  const focused = prices.contains(document.activeElement) ? document.activeElement : null;
  if (priceLayout.matches) { if (prices.parentElement !== priceSidebar) priceSidebar.prepend(prices); }
  else if (prices.parentElement !== requestTitle.parentElement) requestTitle.after(prices);
  prices.open = priceLayout.matches || location.hash === '#request-prices';
  focused?.focus();
}
setPriceLayout();
priceLayout.addEventListener('change', setPriceLayout);
const PRICE_PREVIEW = { AM: 'Armenia extracts from USD 249, all costs included', GE: 'Georgia extract: USD 79, state fee included', TR: 'Turkey packs from USD 290, local costs included', UZ: 'Uzbekistan extract: USD 175', KZ: 'Kazakhstan from USD 150, fixed quote first', KG: 'Kyrgyzstan: quoted per case, fixed quote first' };
function showCountryPrices() {
  const country = el('country').value;
  document.querySelectorAll('[data-request-price-country]').forEach(block => { block.hidden = block.dataset.requestPriceCountry !== country; });
  $('#price-preview').textContent = mode === 'note' ? 'Free first note: USD 0. Paid records are separate.' : PRICE_PREVIEW[country];
  $('#price-details-link').href = '/pricing/?country=' + country;
  $('#free-note-price').hidden = mode !== 'note';
}
showCountryPrices();
document.querySelectorAll('input[name=country]').forEach(input => input.addEventListener('change', showCountryPrices));
const errorBox = $('#form-error');
function showError(message, target) {
  errorBox.textContent = message; errorBox.hidden = false;
  if (target) { const disclosure = target.closest('details'); if (disclosure) disclosure.open = true; target.setAttribute('aria-invalid', 'true'); target.focus(); }
  else errorBox.focus();
  errorBox.scrollIntoView({ block: 'nearest' });
}
form.addEventListener('input', e => { e.target.removeAttribute('aria-invalid'); errorBox.hidden = true; });
function updateReplyAddress() {
  const review = replyAddressReview(el('email').value);
  $('#reply-email-value').textContent = review.email;
  $('#reply-email-review').hidden = !review.email;
  $('#reply-email-suggestion').hidden = !review.suggestion;
  $('#use-email-suggestion').textContent = review.suggestion;
  return review;
}
el('email').addEventListener('input', updateReplyAddress);
el('email').addEventListener('change', updateReplyAddress);
$('#use-email-suggestion').addEventListener('click', () => {
  const { suggestion } = replyAddressReview(el('email').value);
  if (!suggestion) return;
  el('email').value = suggestion;
  el('email').dispatchEvent(new Event('input', { bubbles: true }));
  el('email').focus();
});
updateReplyAddress();
// Count a started request once per page view, marked when the visit came from a tagged ad (no form content is sent).
form.addEventListener('input', () => {
  count('request', fromFinder()?.answers.country || el('country').value);
  if (!live || !visit()) return;
  let ad = ''; try { ad = sessionStorage.getItem('reestri_src') ? 'ad-visit' : ''; } catch {}
  try { navigator.sendBeacon('https://api.reestri.io/hit', JSON.stringify({ p: '/records/start/' + mode, r: ad })); } catch {}
}, { once: true });
if (local) {
  const banner = document.createElement('p'); banner.className = 'local-test-banner'; banner.textContent = 'Local preview. No request, email or attachment leaves this computer.';
  $('#request-layout').before(banner);
} else {
  window.onSimpleTurnstile = () => {
    widget = window.turnstile.render('#turnstile', { sitekey, theme: 'light', size: 'flexible', appearance: 'interaction-only',
      'error-callback': () => { errorBox.textContent = 'The security check could not finish. Try again or email soso@reestri.io.'; errorBox.hidden = false; },
      'expired-callback': () => window.turnstile.reset(widget) });
  };
  const script = document.createElement('script'); script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=onSimpleTurnstile&render=explicit'; script.async = true; script.defer = true;
  script.onerror = () => { blocked = true; errorBox.textContent = 'The security check could not load. You can email your request to soso@reestri.io.'; errorBox.hidden = false; };
  document.head.append(script);
}
// The security check can take a while. Someone who sends early waits here instead of getting an error, and is told when a click is needed.
let blocked = false; // a company network can block the check completely
async function securityCheck() {
  let told = false;
  for (const end = Date.now() + 60000; Date.now() < end; await new Promise(r => setTimeout(r, 300))) {
    if (blocked || !form.offsetParent) return ''; // went back meanwhile: nothing is sent
    const token = widget !== null ? window.turnstile?.getResponse(widget) : '';
    if (token) { if (told) errorBox.hidden = true; return token; }
    if (!told && $('#turnstile').getBoundingClientRect().height > 20) { told = true; errorBox.textContent = 'Tick the box above the button. Your request is sent right after.'; errorBox.hidden = false; $('#turnstile').scrollIntoView({ block: 'center' }); }
  }
  return '';
}
form.addEventListener('submit', async e => {
  e.preventDefault(); if (sending) return;
  errorBox.hidden = true;
  const finder = fromFinder(), asked = finder?.answers;
  const values = { mode: finder ? finder.mode : mode, country: finder ? (COUNTRIES.includes(asked.country) ? asked.country : 'other') : el('country').value, consent: el('consent').checked };
  if (finder) { values.finder = finder.raw; values.needNotes = finder.person && finder.needsWords; }
  values.visit = JSON.stringify(visit() || '');
  for (const name of ['companyList','email','notes','contact','firm','deadline','website']) values[name] = name === 'email' ? el(name).value : el(name).value.trim();
  // Only what this visitor could see is sent: the finder shows the company, the email and sometimes the question.
  if (finder) { values.contact = values.firm = values.deadline = ''; if (!finder.person) values.notes = ''; }
  updateReplyAddress();
  try { values.source = sessionStorage.getItem('reestri_src') || ''; values.gclid = sessionStorage.getItem('reestri_gclid') || ''; } catch { values.source = ''; values.gclid = ''; }
  const file = finder ? undefined : el('nda').files[0];
  const payload = inquiryPayload(values, local ? 'local-preview' : widget !== null ? window.turnstile?.getResponse(widget) || '' : '', file);
  if (payload.error) {
    const target = /what you need/.test(payload.error) ? el('notes') : /email/.test(payload.error) ? el('email') : /company|companies|characters/.test(payload.error) ? el('companyList') : /agree/.test(payload.error) ? el('consent') : null;
    showError(payload.error, target); return;
  }
  if (file && (file.size > 5*1024*1024 || !/\.(pdf|docx?)$/i.test(file.name))) { showError('Use a PDF or Word attachment up to 5 MB.', el('nda')); return; }
  sending = true; form.setAttribute('aria-busy', 'true');
  const button = $('#send-request'), original = button.textContent;
  button.disabled = true; button.textContent = 'Sending request…';
  if (!payload.fd.get('turnstile')) {
    const token = await securityCheck();
    if (!token) { sending = false; form.removeAttribute('aria-busy'); button.disabled = false; button.textContent = original; showError(blocked ? 'The security check could not load. Please email your request to soso@reestri.io.' : 'The security check has not finished. Send again, or email your request to soso@reestri.io.'); return; }
    payload.fd.set('turnstile', token);
  }
  try {
    const response = await fetch(api, { method: 'POST', body: payload.fd });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.ok || !result.id) throw new Error(result.message || 'The request could not be saved.');
    $('#request-layout').hidden = true; $('#request-done').hidden = false;
    const priceAction = $('.header-action');
    if (priceAction) { priceAction.textContent = 'View prices'; priceAction.href = '/pricing/?country=' + values.country; }
    $('#done-reference').textContent = 'Reference: ' + result.id;
    $('#done-reply-email').textContent = payload.email;
    $('#done-confirmation').textContent = local ? 'Local preview only. No request or email was sent.' : result.confirmationStatus === 'unavailable' ? 'Your request is saved. Soso will reply to ' + payload.email + '. An automatic confirmation is unavailable, so please keep this reference.' : 'Reestri will email a confirmation to ' + payload.email + ' from orders@reestri.io.';
    const link = result.verification?.state === 'pending' ? 'link' : local || result.confirmationStatus === 'unavailable' ? 'none' : 'sent';
    for (const [when, what] of nextSteps({ mode: values.mode, person: finder?.person, email: link })) {
      const li = document.createElement('li'), b = document.createElement('b'), span = document.createElement('span'); b.textContent = when; span.textContent = what; li.append(b, span); $('#done-steps').append(li);
    }
    if (values.mode === 'note') { $('#done-title').textContent = 'Free-note request received.'; }
    const summary = $('#done-summary');
    for (const [index, text] of [finder ? [inWords(asked, 'country') || 'Country not sure', inWords(asked, 'need'), finder.person ? '' : finder.record + ', ' + finder.price].filter(Boolean).join('\n') : COUNTRY_NAMES[values.country], payload.companies.map(c => c.name).join('\n'), payload.email, values.notes, values.deadline ? 'Requested deadline: ' + values.deadline : '', file ? 'Attachment: ' + file.name : ''].entries()) {
      if (!text) continue; const p = document.createElement('p'); p.textContent = text; if (index === 2) p.id = 'done-summary-email'; summary.append(p);
    }
    $('#receipt-email').href = 'mailto:soso@reestri.io?subject=' + encodeURIComponent('Records request ' + result.id);
    $('#receipt-whatsapp').href = 'https://wa.me/995591917197?text=' + encodeURIComponent('Records request ' + result.id + ': please check my reply address.');
    if (result.verification && typeof result.verification === 'object' && !Array.isArray(result.verification)) {
      setupReceiptVerification(result.id, payload.email, result.verification);
    }
    document.dispatchEvent(new CustomEvent('reestri:sent'));
    $('#request-done').focus(); $('#request-done').scrollIntoView({ block: 'start' });
    if (live && visit()) try { navigator.sendBeacon('https://api.reestri.io/hit', JSON.stringify({p:'/records/sent/'+values.mode,r:''})); } catch {}
  } catch (err) {
    showError((err.message === 'Failed to fetch' ? 'We could not confirm receipt. Check your connection and your inbox before resending.' : err.message) + ' Your details are still here. You can also email soso@reestri.io.');
    if (!local && widget !== null) window.turnstile?.reset(widget);
  } finally { sending = false; form.removeAttribute('aria-busy'); button.disabled = false; button.textContent = original; }
});

function setReceiptEmail(email, preserveEdit = false) {
  const input = $('#receipt-new-email');
  const hasUnsentEdit = input.value !== receiptVerification.email;
  receiptVerification.email = email;
  receiptVerification.emailUncertain = false;
  $('#done-reply-email').textContent = email;
  $('#done-reply-label').textContent = 'Reply address: ';
  if (!preserveEdit || !hasUnsentEdit) input.value = email;
  const summaryEmail = $('#done-summary-email');
  if (summaryEmail) summaryEmail.textContent = email;
}

function updateReceiptControls() {
  const state = receiptVerification;
  if (!state) return;
  const manageable = !!state.manageToken && state.state !== 'confirmed';
  $('#receipt-verification-actions').hidden = !manageable;
  $('#receipt-edit-email').hidden = !manageable;
  const remaining = Math.max(0, Math.ceil((state.canResendAt - Date.now()) / 1000));
  $('#receipt-resend').disabled = receiptBusy || remaining > 0;
  $('#receipt-check-status').disabled = receiptBusy;
  $('#receipt-change-email').disabled = receiptBusy || Date.now() < changeBlockedUntil;
  $('#receipt-new-email').disabled = receiptBusy;
  $('#receipt-cooldown').textContent = manageable && remaining > 0 ? 'You can send another link in ' + remaining + ' seconds.' : '';
  if (receiptBusy) $('#receipt-verification').setAttribute('aria-busy', 'true');
  else $('#receipt-verification').removeAttribute('aria-busy');
  if ((remaining > 0 || Date.now() < changeBlockedUntil) && manageable) {
    if (!cooldownTimer) cooldownTimer = setInterval(updateReceiptControls, 1000);
  } else if (cooldownTimer) { clearInterval(cooldownTimer); cooldownTimer = null; }
}

function renderReceiptVerification() {
  const state = receiptVerification;
  if (!state) return;
  $('#receipt-verification').hidden = false;
  if (state.state === 'confirmed') {
    $('#done-title').textContent = 'Email confirmed.';
    $('#done-confirmation').textContent = 'This address is confirmed for replies about your request.';
    $('#done-next').textContent = 'Soso can reply about availability, price and timing. No records are ordered until you approve the quote and payment arrangements.';
    $('#receipt-verification-hint').textContent = 'You can keep this reference for any questions about your request.';
    $('#receipt-contact-intro').textContent = 'To update your request, ';
    const first = $('#done-steps li span'); if (first) first.textContent = 'Your address is confirmed.';
    state.manageToken = null;
  } else {
    $('#done-title').textContent = state.state === 'pending' ? 'Check your email.' : 'Your request is saved.';
    $('#done-confirmation').textContent = state.state === 'pending'
      ? 'Check the reply address below for a confirmation link. Open it and confirm the address.'
      : 'Email confirmation is unavailable. Your request and reference are still saved.';
    $('#done-next').textContent = 'Confirm the reply address so Soso can respond about your request.';
    $('#receipt-verification-hint').textContent = state.manageToken
      ? 'Keep this receipt open. You can check confirmation, send a new link or correct the address here.'
      : 'Confirmation controls are unavailable. Contact Soso below with your reference so he can help.';
  }
  updateReceiptControls();
}

function setupReceiptVerification(id, email, verification) {
  const state = ['pending', 'unavailable', 'confirmed'].includes(verification.state) ? verification.state : 'unavailable';
  const suppliedTime = Number(verification.canResendAt);
  receiptVerification = {
    id, email, state, emailUncertain: false,
    environment: verification.environment === 'test' ? 'test' : 'live',
    manageToken: typeof verification.manageToken === 'string' && verification.manageToken.length <= 512 ? verification.manageToken : null,
    canResendAt: Number.isFinite(suppliedTime) && suppliedTime >= 0 ? suppliedTime : state === 'pending' ? Date.now() + 60_000 : 0
  };
  setReceiptEmail(email);
  renderReceiptVerification();
}

async function manageReceipt(action, email) {
  const state = receiptVerification;
  if (!state?.manageToken || receiptBusy || state.state === 'confirmed') return;
  receiptBusy = true;
  $('#receipt-verification-status').textContent = action === 'status' ? 'Checking confirmation...' : action === 'change' ? 'Updating the address...' : 'Requesting a new link...';
  updateReceiptControls();
  try {
    const body = { id: state.id, manageToken: state.manageToken };
    if (action === 'change') body.email = email;
    const result = await verificationRequest(action, body, state.environment);
    const data = result.data;
    const canonicalEmail = typeof data.email === 'string' ? replyAddressReview(data.email).email : '';
    const authenticatedResponse = result.ok || [409, 429, 503].includes(result.status);
    if (canonicalEmail && authenticatedResponse) setReceiptEmail(canonicalEmail, action !== 'change' || data.emailChanged !== true);
    else if (action === 'change' && data.emailChanged === true) setReceiptEmail(email);
    if (data.state === 'confirmed' && (result.ok || result.status === 409)) {
      state.state = 'confirmed';
      $('#receipt-verification-status').textContent = 'Email confirmed for replies about this request.';
      $('#receipt-edit-email').open = false;
    } else if (result.status === 400 || result.status === 404 || result.status === 410) {
      state.state = 'unavailable'; state.manageToken = null;
      $('#receipt-verification-status').textContent = 'These confirmation controls are unavailable. Your request is still saved. Contact Soso below with your reference.';
    } else {
      if (['pending', 'unavailable'].includes(data.state)) state.state = data.state;
      const next = Number(data.canResendAt);
      if (Number.isFinite(next) && next >= 0) state.canResendAt = next;
      if (result.ok && state.state === 'pending') {
        $('#receipt-verification-status').textContent = action === 'status'
          ? 'This reply address is still waiting for confirmation.'
          : action === 'change' ? 'The reply address was updated. Check it for a new confirmation link.' : 'Check your email for a new confirmation link. The earlier link can no longer be used.';
        if (action === 'change') $('#receipt-edit-email').open = false;
      } else if (result.status === 429) {
        if (action === 'change') changeBlockedUntil = state.canResendAt;
        $('#receipt-verification-status').textContent = 'Please wait before requesting another link. Your request is still saved.';
      } else if (action === 'change' && data.emailChanged === true) {
        $('#receipt-verification-status').textContent = 'The reply address was updated, but the link could not be sent. Try sending it again, or contact Soso with your reference.';
      } else if (action === 'change' && canonicalEmail && authenticatedResponse) {
        $('#receipt-verification-status').textContent = 'The current reply address is shown above. We could not complete this change. Your edit is still below; try again or contact Soso with your reference.';
      } else if (action === 'change') {
        state.emailUncertain = true;
        $('#done-reply-label').textContent = 'Last acknowledged reply address: ';
        $('#receipt-verification-status').textContent = 'We could not confirm whether the address changed. Your edit is still below. Try again, or contact Soso with your reference.';
      } else {
        $('#receipt-verification-status').textContent = 'The confirmation service is unavailable. Your request is still saved. Try again, or contact Soso with your reference.';
      }
    }
    renderReceiptVerification();
    if (state.state === 'confirmed' || !state.manageToken) $('#request-done').focus();
  } catch {
    if (action === 'change') {
      state.emailUncertain = true;
      $('#done-reply-label').textContent = 'Last acknowledged reply address: ';
    }
    $('#receipt-verification-status').textContent = action === 'change'
      ? 'We could not confirm whether the address changed. Your edit is still below. Try again, or contact Soso with your reference.'
      : 'We could not connect. Your request is still saved. Try again, or contact Soso with your reference.';
  } finally {
    receiptBusy = false;
    updateReceiptControls();
  }
}

$('#receipt-resend').addEventListener('click', () => manageReceipt('resend'));
$('#receipt-check-status').addEventListener('click', () => manageReceipt('status'));
$('#receipt-email-change-form').addEventListener('submit', event => {
  event.preventDefault();
  const input = $('#receipt-new-email');
  const { email } = replyAddressReview(input.value);
  if (!email) {
    $('#receipt-verification-status').textContent = 'Enter a valid reply address of up to 160 characters.';
    input.setAttribute('aria-invalid', 'true'); input.focus(); return;
  }
  input.removeAttribute('aria-invalid');
  manageReceipt('change', email);
});
$('#receipt-new-email').addEventListener('input', event => event.target.removeAttribute('aria-invalid'));
