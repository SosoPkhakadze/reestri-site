// Record finder answers: country and need to record, price, time and limits.
// The only copy. The page (finder.js), the worker (worker/records-order.mjs) and the printed table
// (research/funnel-2026-12-23/answers.mjs) all read this file. Prices copied from /pricing/ on 23 December 2026:
// change both together.
export const COUNTRIES = { GE: 'Georgia', AM: 'Armenia', TR: 'Turkey', UZ: 'Uzbekistan', KZ: 'Kazakhstan', KG: 'Kyrgyzstan', other: 'Another country' };
export const NEEDS = { own: 'Who owns it', sign: 'Who can sign', active: 'Is it active', property: 'What property it has', court: 'Court cases', other: 'Something else' };
export const USES = { court: 'Court case', dd: 'Due diligence', onboarding: 'Onboarding', collection: 'Collecting a debt', other: 'Something else' };
export const HAVE = { name: 'Name', number: 'Registration number', address: 'Address', document: 'A document' };
export const SOON = { today: 'Today', week: 'This week', month: 'This month', open: 'No fixed date' };

const S = {
  ge: ['Sample summary (PDF)', '/samples/georgia-extract-english-summary-sample.pdf'],
  geRaw: ['The extract behind it (PDF)', '/samples/georgia-napr-extract-sample-redacted.pdf'],
  am: ['Sample charter comparison (PDF)', '/samples/armenia-charter-comparison-sample.pdf'],
  tr: ['Sample filing summary (PDF)', '/samples/turkey-filing-sample.pdf'],
};
const person = (why, extra = {}) => ({ person: true, title: 'Soso will check this for you', price: 'Written price first', time: 'Reply within one working day', shows: [], limits: [why], levels: [], samples: [], ...extra });
const NOTE = { name: 'Free first note', what: 'Status and what is on file, for one company', price: 'Free', time: 'Usually the same working day' };
const WATCH = { name: 'Company watch, 3 months', what: 'Weekly checks, up to 10 companies. Does not renew itself', price: 'USD 249', time: 'Starts after the record' };

const GE1 = { name: 'Extract with English summary', what: 'The official extract as a PDF, and your question answered in English, with the page behind it', price: 'USD 79', time: 'Normally one working day' };
const GE2 = { name: 'Extract and company watch', what: 'The same, then 3 months of weekly checks', price: 'USD 79 + 249', time: 'Watch starts after the extract' };
const ge = (shows, limits, rec = 0, levels = [GE1, GE2]) => ({ title: 'Georgian registry extract', price: levels[rec].price, time: levels[rec].time, rush: 'Same day: + USD 45', shows, limits, levels, rec, samples: [S.ge, S.geRaw], cost: 'State fee and English summary included' });

const AM1 = { name: 'Extract with English summary', what: 'The official extract, your question answered in English, and the declared beneficial owners if filed. All costs included', price: 'USD 249', time: 'Usually the same or next working day after filing' };
const AM2 = { name: 'The same, with the current charter', what: 'Adds the company\'s rules, including limits on who may sign', price: 'USD 449', time: 'Charter often 1 to 2 working days, up to 7' };
const AM3 = { name: 'Full file with filed changes', what: 'Adds the filed changes you name. State fee at cost', price: 'USD 599 + state fee', time: 'Confirmed in your quote' };
const am = (title, rec, shows, limits) => ({ title, price: [AM1, AM2, AM3][rec].price, time: [AM1, AM2, AM3][rec].time, shows, limits, levels: [AM1, AM2, AM3], rec, samples: [S.am], cost: 'English summary, state fees and the local law firm included' });

const TR1 = { name: 'Basic pack', what: 'Registry summary, up to 4 Gazette notices, English summary', price: 'USD 290', time: '2 to 4 working days' };
const TR2 = { name: 'Full history pack', what: 'All Gazette notices, articles and amendments, English summary', price: 'USD 550', time: '2 to 4 working days' };
const tr = (rec, shows, limits) => ({ title: 'Turkish registry records', price: [TR1, TR2][rec].price, time: 'Usually 2 to 4 working days', shows, limits, levels: [TR1, TR2], rec, samples: [S.tr], cost: 'Local costs and English summary included. Extra notices USD 25 each' });

const UZ1 = { name: 'Extended extract with English summary', what: 'The official extract, and what it says in English', price: 'USD 175', time: 'Usually within one working day' };
const UZ2 = { name: 'The same with an apostille', what: 'For a court, bank or notary abroad that asks for one', price: 'USD 270', time: 'About one week' };
const uz = (shows, limits, use) => { const rec = 0; return { title: 'Uzbek extended extract', price: UZ1.price, time: UZ1.time, shows, limits, levels: [UZ1, UZ2], rec, samples: [], cost: 'English summary included', ask: use === 'court' ? 'Ask the court if it needs an apostille. It adds USD 95 and about one week.' : undefined }; };

const KZ1 = { name: 'Certificate and registration history', what: 'With an English summary', price: 'from USD 150', time: 'Fixed price within one working day' };
const kz = (shows, limits) => ({ title: 'Kazakh registration records', price: KZ1.price, time: 'Fixed price and timing within one working day', shows, limits, levels: [KZ1], rec: 0, samples: [], cost: 'English summary included' });
const KG1 = { name: 'Certified extract or archive copies', what: 'With an English summary', price: 'Quoted per case', time: 'Price and timing within one working day' };
const kg = (shows, limits) => ({ title: 'Kyrgyz certified extract', price: KG1.price, time: KG1.time, shows, limits, levels: [KG1], rec: 0, samples: [], cost: 'You approve the price before anything is ordered' });

const JSC_GE = 'Shareholders of a joint-stock company (JSC). The company keeps that list itself';
const TABLE = {
  GE: {
    own: () => ge(['Partners and the size of each share (LLC)', 'Directors, pledges, court bans and tax liens'], [JSC_GE, 'Owners behind a partner that is itself a company']),
    sign: () => ge(['Directors and registered representatives', 'Whether they sign alone or together, when it is recorded'], ['Powers of attorney the company gave privately']),
    active: () => ge(['Status, and any liquidation or insolvency on file', 'Registration date and legal address'], ['Whether the company really trades, or its accounts'], 0, [NOTE, GE1, GE2]),
    property: ({ have }) => have === 'address'
      ? { title: 'Georgian property extract', price: 'USD 99', time: 'Normally one working day', rush: 'Same day: + USD 45', shows: ['The registered owner of that property', 'Mortgages, seizures and tax liens on it'], limits: ['Other property the same owner has'], levels: [{ name: 'Property extract with English summary', what: 'One property, by address or cadastral code', price: 'USD 99', time: 'Normally one working day' }], rec: 0, samples: [], cost: 'State fee and English summary included, per property' }
      : person('Property by owner name is quoted per case. With an address or cadastral code it is USD 99 per property.'),
    court: () => person('We do not sell a Georgian court check. The company extract, USD 79, does show registered court bans, pledges and tax liens.', { samples: [S.ge] }),
  },
  AM: {
    own: () => am('Armenian registry extract', 0, ['Founders and participants of an LLC', 'The beneficial owners the company has declared, if it filed them', 'The director and registered details'], ['Shareholders of a CJSC or OJSC. The register does not hold them', 'Earlier owners. Those are in the filed changes']),
    sign: () => am('Armenian extract and charter', 1, ['The registered director', 'Limits on signing, where the charter sets them'], ['Powers of attorney the company gave privately']),
    active: () => ({ ...am('Armenian registry extract', 0, ['Status, and any liquidation on file', 'Registration date, tax ID and address'], ['Whether the company really trades, or its accounts']), title: 'Free first note', price: NOTE.price, time: NOTE.time, levels: [NOTE, AM1, AM2], rec: 0, cost: 'One company. No official document' }),
    property: ({ have }) => have === 'address'
      ? { title: 'Armenian property certificate', price: 'USD 150 + state fee', time: '3 working days after filing', rush: 'In 2 hours: the state fee is AMD 60,000, not 10,000', shows: ['All registered owners of that property', 'Restrictions and seizures on it'], limits: ['Other property the same owner has'], levels: [{ name: 'Property certificate with English summary', what: 'One property, by address or cadastral code', price: 'USD 150 + AMD 10,000', time: '3 working days' }], rec: 0, samples: [], cost: 'State fee passed on at cost: AMD 10,000' }
      : person('An Armenian property certificate, USD 150 plus the state fee, needs the address or cadastral code. Without it, Soso checks what is possible.'),
    court: () => ({ title: 'Armenian public court-case check', price: 'USD 150', time: 'Timing confirmed in your quote', shows: ['Published cases and decisions that name the company', 'An English summary of each'], limits: ['Closed files. Only the parties can see them', 'Cases that were never published'], levels: [{ name: 'Public court-case check', what: 'With an English summary', price: 'USD 150', time: 'Confirmed in your quote' }], rec: 0, samples: [], cost: 'Any state fee is agreed with you first' }),
  },
  TR: {
    own: () => tr(0, ['Partners of a limited company (Ltd. Şti.), as last registered', 'Directors and registered details'], ['Today\'s shareholders of a joint-stock company (A.Ş.). They are not registered']),
    sign: () => tr(0, ['Directors and who holds signing powers', 'The notices that appointed them'], ['Private powers of attorney']),
    active: () => tr(0, ['Registry number, office, address and capital', 'Recent registered changes'], ['Accounts. Most private companies do not publish them']),
    property: () => person('Turkish property records are not on our price list. Soso will say if there is a lawful route, or tell you no.'),
    court: () => person('We do not sell a Turkish court check. Soso will tell you what is possible, or tell you no.'),
  },
  UZ: {
    own: a => uz(['Founders and the size of each share', 'Director, address and status'], ['Owners behind a founder that is itself a company'], a.use),
    sign: a => uz(['The registered director', 'Founders and their shares, address and status'], ['The charter, which may limit signing. It needs the company\'s permission'], a.use),
    active: a => uz(['Current status and registration date', 'Director, founders and address'], ['Accounts, or whether it really trades'], a.use),
    property: () => person('Uzbek property records are not on our price list. Soso will check if there is a route, or tell you no.'),
    court: () => person('We do not sell an Uzbek court check. Soso will tell you what is possible, or tell you no.'),
  },
  KZ: {
    own: () => kz(['The names of the participants', 'How they changed over time'], ['The size of each share']),
    sign: () => kz(['Directors, and how they changed', 'Registered address'], ['The charter. It is issued only to the company itself']),
    active: () => kz(['Registration details and later changes', 'Directors and address'], ['Accounts, or whether it really trades']),
    property: () => person('Kazakh property records are not on our price list. Soso will check if there is a route, or tell you no.'),
    court: () => person('We do not sell a Kazakh court check. Soso will tell you what is possible, or tell you no.'),
  },
  KG: {
    own: () => kg(['Founders, where they are on file', 'Shareholder history, where it was filed'], ['Anything that was never filed']),
    sign: () => kg(['The head of the company', 'Registered details'], ['Private powers of attorney']),
    active: () => ({ ...kg(['Status, registration dates and address', 'The head\'s name'], ['The names of the founders. The free extract gives only their number']), title: 'You can check this free', price: 'Free', time: 'At once, on the official site', levels: [{ name: 'Ministry of Justice free extract', what: 'record.minjust.gov.kg, with the 14-digit INN', price: 'Free', time: 'At once' }, KG1], cost: 'You need the 14-digit INN. No INN? Ask Soso' }),
    property: () => person('Kyrgyz property records are not on our price list. Soso will check if there is a route, or tell you no.'),
    court: () => person('We do not sell a Kyrgyz court check. Soso will tell you what is possible, or tell you no.'),
  },
};

// a = { country, need, use, have, soon }. Any missing or "not sure" country or need goes to a person.
export function answer(a) {
  if (!TABLE[a.country]) return person(a.country === 'other' ? 'We list prices for six countries. Soso will say if he can help with this one.' : 'Tell Soso what you know. He will find the country and the record.');
  if (!TABLE[a.country][a.need]) return person('Write the question in your own words. Soso will say what is on file and what it costs.');
  const r = structuredClone(TABLE[a.country][a.need](a));
  if (r.person) return r;
  // Georgia, "is it active": a free note answers it, unless an official paper is needed.
  if (a.country === 'GE' && a.need === 'active') Object.assign(r, { title: 'Free first note', cost: 'One company. No official document' });
  const official = a.use === 'court';
  if (a.need === 'active' && official && a.country !== 'TR') {
    const i = r.levels.findIndex(l => !['Free first note', 'Ministry of Justice free extract'].includes(l.name));
    if (i > 0) { const l = r.levels[i]; Object.assign(r, { rec: i, price: l.price, time: l.time, title: { GE: 'Georgian registry extract', AM: 'Armenian registry extract', KG: 'Kyrgyz certified extract' }[a.country], cost: { GE: 'State fee and English summary included', AM: 'State fees and the local law firm included', KG: 'You approve the price before anything is ordered' }[a.country] }); }
  }
  if (r.price === 'Free') delete r.rush;
  if (official && !r.ask) r.ask = 'Ask the court if it needs a certified copy, an apostille or a certified translation. Those are priced separately and take longer.';
  if (a.have === 'document' && a.country === 'TR') r.ask = 'If the document is a Turkish filing, an English summary of it starts at USD 150.';
  if (a.soon === 'today' && r.price !== 'Free' && !(a.country === 'GE' && r.rush)) r.ask = 'Today is unlikely for this record. Soso will tell you the earliest honest date.';
  if (a.use === 'onboarding' && ['GE', 'AM'].includes(a.country) && a.need !== 'property' && a.need !== 'court') r.also = WATCH;
  return r;
}

// What the visitor chose, in words and checked. Used on the page and again in the worker, so the price in an
// order always comes from this file and never from the browser. Returns null when the answers are not valid.
export const FREE_NOTE = NOTE.name;
export const FREE_REGISTER = 'Ministry of Justice free extract';
const SETS = { country: COUNTRIES, need: NEEDS, use: USES, have: HAVE, soon: SOON };
export const STEPS = Object.keys(SETS);
export function readAnswers(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const a = {};
  for (const k of STEPS) {
    if (raw[k] === undefined || raw[k] === null) continue;
    if (raw[k] !== 'unsure' && !(typeof raw[k] === 'string' && Object.hasOwn(SETS[k], raw[k]))) return null;
    a[k] = raw[k];
  }
  return a.country ? a : null;
}
export const inWords = (a, k) => a[k] === undefined ? '' : a[k] === 'unsure' ? 'Not sure' : SETS[k][a[k]];
export function chosen(raw, level) {
  const answers = readAnswers(raw);
  if (!answers) return null;
  const r = answer(answers), l = r.person ? null : r.levels[Number.isInteger(level) && r.levels[level] ? level : r.rec];
  return { answers, person: !!r.person, free: l?.name === FREE_NOTE, record: l ? l.name : 'A person checks this first', price: l ? l.price : 'Written price first', time: l ? l.time : 'Reply within one working day',
    // The free first note exists for these two countries only.
    mode: l?.name === FREE_NOTE && ['GE', 'AM'].includes(answers.country) ? 'note' : 'inquiry',
    needsWords: !answers.need || ['unsure', 'other'].includes(answers.need) };
}
