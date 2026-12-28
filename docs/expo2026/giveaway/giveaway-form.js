export const RELAY_URL = 'https://script.google.com/macros/s/AKfycbzrl9R462XH1-QRWkArmJ8YXPCNeqscDQF9_NBdRmA7CcRJO0qdcsUZPRdi5SIgdegC/exec?path=google-forms/submissions';
export const FORM_ID = '1FAIpQLSdl0GV1mdpZ17eq4AmnKacGBj6NFvYey1UvzmEXchA4_ivBtA';
export const ENTRY_IDS = { company: 'entry.868598468', name: 'entry.751457616', department: 'entry.109918914', email: 'entry.1698052715', phone: 'entry.549543774', postalCode: 'entry.824569854', address: 'entry.1247765411', item: 'entry.453073704', consent: 'entry.613128672' };
export const CONSENT_OPTION_TEXT = '海野制作株式会社のプライバシーポリシーに同意のうえ、応募いたします';
export const CLOSES_AT_MS = Date.parse('2026-12-16T07:00:00Z');
export const INPUT_ERROR_MESSAGE = '入力内容をご確認ください。';
export const SEND_ERROR_MESSAGE = '送信できませんでした。時間をおいて再度お試しください。';

export function isGiveawayClosed(nowMs) { return nowMs >= CLOSES_AT_MS; }
function postalCode(value) { const digits = String(value ?? '').trim().replace('-', ''); return /^\d{7}$/.test(digits) ? digits : ''; }
export function validateEntry(input) {
  const errors = {};
  for (const key of ['company', 'name', 'email', 'phone', 'postalCode', 'address']) if (!String(input[key] ?? '').trim()) errors[key] = '入力してください。';
  const email = String(input.email ?? '').trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'メールアドレスを確認してください。';
  const phone = String(input.phone ?? '').trim().replace(/[\- ]/g, '');
  if (phone && !/^0\d{9,10}$/.test(phone)) errors.phone = '電話番号を確認してください。';
  if (String(input.postalCode ?? '').trim() && !postalCode(input.postalCode)) errors.postalCode = '郵便番号を確認してください。';
  if (input.consent !== true) errors.consent = '同意が必要です。';
  return errors;
}
export function buildFormFields(input) {
  const fields = [[ENTRY_IDS.item, String(input.itemName ?? '').trim()], [ENTRY_IDS.company, String(input.company ?? '').trim()], [ENTRY_IDS.name, String(input.name ?? '').trim()]];
  const department = String(input.department ?? '').trim();
  if (department) fields.push([ENTRY_IDS.department, department]);
  fields.push([ENTRY_IDS.email, String(input.email ?? '').trim()], [ENTRY_IDS.phone, String(input.phone ?? '').trim()], [ENTRY_IDS.postalCode, String(input.postalCode ?? '').trim()], [ENTRY_IDS.address, String(input.address ?? '').trim()], [ENTRY_IDS.consent, CONSENT_OPTION_TEXT]);
  if (fields.some(([id, value]) => !id || !value)) throw new Error('Required form value is missing.');
  return fields;
}
export async function readRelayOutcome(response) { if (!response.ok) throw new Error(`relay responded with status ${response.status}`); const outcome = await response.json(); if (outcome === null || typeof outcome !== 'object' || outcome.result !== 'ok') throw new Error('form submission was not accepted'); }
export async function postEntry(fields, fetchImpl, signal) { const response = await fetchImpl(RELAY_URL, { method: 'POST', body: JSON.stringify({ formId: FORM_ID, fields: Object.fromEntries(fields) }), signal }); await readRelayOutcome(response); }
export function createSubmitHandler({ readInput, errorElement, button, fetchImpl = fetch, onAccepted, onClosed, nowMs }) {
  return async (event) => { event.preventDefault(); if (isGiveawayClosed(nowMs())) { onClosed(); return; } const input = readInput(); const errors = validateEntry(input); if (Object.keys(errors).length) { errorElement.textContent = INPUT_ERROR_MESSAGE; errorElement.hidden = false; return; } button.disabled = true; try { await postEntry(buildFormFields(input), fetchImpl); onAccepted(); } catch { errorElement.textContent = SEND_ERROR_MESSAGE; errorElement.hidden = false; button.disabled = false; } };
}
