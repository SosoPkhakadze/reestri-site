export const COUNTRIES = ['AM', 'GE', 'TR', 'UZ', 'KZ', 'KG'];
export const COUNTRY_NAMES = { AM: 'Armenia', GE: 'Georgia', TR: 'Turkey', UZ: 'Uzbekistan', KZ: 'Kazakhstan', KG: 'Kyrgyzstan' };

const EMAIL_PATTERN = /^[^\s@<>",;]+@[^\s@<>",;]+\.[a-z]{2,}$/i;
const DOMAIN_TYPOS = Object.freeze({
  'gmial.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gmai.com': 'gmail.com',
  'gmail.con': 'gmail.com', 'gnail.com': 'gmail.com',
  'hotmial.com': 'hotmail.com', 'hotmai.com': 'hotmail.com',
  'outlok.com': 'outlook.com', 'outlook.con': 'outlook.com',
  'yaho.com': 'yahoo.com', 'yahoo.con': 'yahoo.com'
});

// Suggestions are advisory. Only a buyer's explicit button click changes the field.
export function replyAddressReview(value) {
  const raw = String(value || '');
  if (/[\u0000-\u001f\u007f]/.test(raw)) return { email: '', suggestion: '' };
  const email = raw.trim().toLowerCase();
  if (raw.length > 160 || !EMAIL_PATTERN.test(email)) return { email: '', suggestion: '' };
  const split = email.lastIndexOf('@');
  const domain = DOMAIN_TYPOS[email.slice(split + 1)];
  const suggestion = domain ? email.slice(0, split + 1) + domain : '';
  return { email, suggestion: suggestion.length <= 160 ? suggestion : '' };
}

export function readCompanies(value, mode = 'inquiry') {
  const names = String(value || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  if (!names.length) return { error: 'Add a company name or registration number.' };
  if (names.length > (mode === 'note' ? 1 : 20)) return { error: mode === 'note' ? 'The free first note covers one company. Please leave one company on this request.' : 'Use up to 20 companies per request, one per line. Email Soso for a larger list.' };
  if (names.some(s => s.length < 2 || s.length > 160)) return { error: 'Use 2 to 160 characters per company. Put extra details in the description.' };
  return { companies: names.map(name => ({ name, number: '' })) };
}

export function inquiryPayload(values, token, file) {
  const mode = values.mode === 'note' ? 'note' : 'inquiry';
  const parsed = readCompanies(values.companyList, mode);
  if (parsed.error) return parsed;
  // From the finder the country can also be "another" or "not sure". Then a person looks first.
  if (!COUNTRIES.includes(values.country) && !(values.finder && values.country === 'other')) return { error: 'Choose a country.' };
  if (values.needNotes ?? mode === 'inquiry') if (String(values.notes || '').trim().length < 3) return { error: 'Tell Soso what you need. One line is enough, for example: who owns it today.' };
  if (mode === 'note' && !['AM', 'GE'].includes(values.country)) return { error: 'The free first note covers Armenia and Georgia. For other countries, send a normal request.' };
  const { email } = replyAddressReview(values.email);
  if (!email) return { error: 'Enter a valid email address of up to 160 characters so Soso can reply.' };
  if (!values.consent) return { error: 'Please agree to the use of your details to handle this request.' };
  const fd = new FormData();
  for (const [key, value] of Object.entries({ finder: values.finder || '', visit: values.visit || '', mode, country: values.country, companies: JSON.stringify(parsed.companies), email, consent: 'yes', turnstile: token, firm: values.firm || '', contact: values.contact || '', notes: values.notes || '', deadline: mode === 'note' ? '' : values.deadline || '', website: values.website || '', source: String(values.source || '').slice(0, 300), gclid: /^[A-Za-z0-9_-]{10,255}$/.test(values.gclid || '') ? values.gclid : '' })) fd.set(key, value);
  if (file?.size) fd.set('nda', file);
  return { fd, companies: parsed.companies, email, mode };
}

// What happens next, and when. Used on the receipt. first: the state of the confirmation email.
export function nextSteps({ mode, person = false, email = 'sent' }) {
  const now = ['Now', email === 'link' ? 'Open the link we just emailed you. It confirms your address, so Soso can reply.' : email === 'none' ? 'Your request is saved. Keep the reference above.' : 'A confirmation goes to your email.'];
  if (mode === 'note') return [now, ['Usually the same working day', 'Soso sends the free note: the status, and what is on file.'], ['If you need the official record', 'You get the price first. Nothing is ordered without your yes.']];
  return [now, ['Within one working day', person ? 'Soso writes with what is possible and the price, or tells you no.' : 'Soso writes with what is on file, the final price and the date.'], ['After your yes', 'You pay the invoice. Then we order the record.'], ['At delivery', 'You get the record and the English summary by email.']];
}
