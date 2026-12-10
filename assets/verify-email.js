const VERIFICATION_APIS = Object.freeze({
  live: 'https://api.reestri.io/contact-verification/',
  test: 'https://reestri-desk-test.soso-pkhakadze-dev.workers.dev/contact-verification/'
});
const ACTIONS = new Set(['confirm', 'resend', 'change', 'status']);

export async function verificationRequest(action, body, environment = 'live') {
  if (!ACTIONS.has(action)) throw new Error('Unknown confirmation action.');
  if (environment !== 'live' && environment !== 'test') throw new Error('Unknown confirmation environment.');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(VERIFICATION_APIS[environment] + action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      signal: controller.signal
    });
    const data = await response.json().catch(() => ({}));
    return { ok: response.ok && data.ok === true, status: response.status, data };
  } finally { clearTimeout(timeout); }
}

function openConfirmationPage() {
  const $ = selector => document.querySelector(selector);
  const fragment = new URLSearchParams(location.hash.slice(1));
  const id = fragment.get('id') || '';
  let token = fragment.get('token') || '';
  const environment = fragment.get('environment') === 'test' ? 'test' : 'live';
  let safeLocation = true;
  try { history.replaceState(null, '', location.pathname); }
  catch { safeLocation = false; }

  const validId = /^[A-Za-z0-9_-]{1,160}$/.test(id);
  const validToken = /^[A-Za-z0-9_-]{1,512}$/.test(token);
  const button = $('#confirm-email');
  const status = $('#verification-status');
  let busy = false;

  if (validId) {
    $('#verification-reference').textContent = 'Reference: ' + id;
    $('#verification-email-help').href = 'mailto:soso@reestri.io?subject=' + encodeURIComponent('Records request ' + id);
    $('#verification-whatsapp-help').href = 'https://wa.me/995591917197?text=' + encodeURIComponent('Records request ' + id + ': please help me confirm my reply address.');
  }

  function unavailable() {
    token = '';
    $('#verification-title').textContent = 'This link is unavailable.';
    $('#verification-intro').textContent = 'It may have expired or already been used. Return to your original request receipt for help.';
    button.hidden = true;
    $('#confirmation-actions').hidden = true;
    $('#verification-recovery').hidden = false;
    status.textContent = '';
    status.hidden = true;
  }

  if (!safeLocation || !validId || !validToken) { unavailable(); return; }
  button.hidden = false;
  button.addEventListener('click', async () => {
    if (busy || !token) return;
    busy = true;
    button.disabled = true;
    button.textContent = 'Confirming...';
    $('#email-confirm-page').setAttribute('aria-busy', 'true');
    status.textContent = '';
    try {
      const result = await verificationRequest('confirm', { id, token }, environment);
      if (result.ok && result.data.state === 'confirmed') {
        token = '';
        $('#verification-title').textContent = 'Email confirmed.';
        $('#verification-intro').textContent = 'This address is confirmed for replies about your request.';
        if (typeof result.data.email === 'string' && result.data.email.length <= 160 && /^[^\s@<>\",;]+@[^\s@<>\",;]+\.[a-z]{2,}$/i.test(result.data.email)) {
          $('#confirmed-email').textContent = result.data.email;
          $('#confirmed-email').hidden = false;
        }
        button.hidden = true;
        $('#confirmation-actions').hidden = true;
        status.textContent = 'You can return to your request receipt.';
        $('#verification-title').focus();
      } else if (result.status === 400 || result.status === 404 || result.status === 409 || result.status === 410) {
        unavailable();
        $('#verification-title').focus();
      } else {
        status.textContent = 'We could not confirm the address just now. Try again, or return to your request receipt for help.';
      }
    } catch {
      status.textContent = 'We could not connect. Try again, or return to your request receipt for help.';
    } finally {
      busy = false;
      button.disabled = false;
      button.textContent = 'Confirm email address';
      $('#email-confirm-page').removeAttribute('aria-busy');
    }
  });
}

if (typeof document !== 'undefined' && document.querySelector('#email-confirm-page')) openConfirmationPage();
