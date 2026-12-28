import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { describe, expect, test, vi } from 'vitest';
import { CLOSES_AT_MS, CONSENT_OPTION_TEXT, ENTRY_IDS, FORM_ID, RELAY_URL, INPUT_ERROR_MESSAGE, SEND_ERROR_MESSAGE, buildFormFields, createSubmitHandler, isGiveawayClosed, postEntry, validateEntry } from '../../docs/expo2026/giveaway/giveaway-form.js';

const validInput = { itemName: '台車', company: '海野制作株式会社', name: '海野 太郎', department: '営業部', email: 'taro@example.com', phone: '090-5555-0199', postalCode: '000-0000', address: '東京都架空区架空町1-2-3', consent: true };
const forbiddenEntryIds = ['entry.167272027', 'entry.987887187', 'entry.1280143788'];

describe('giveaway form contract', () => {
  test.each([['company', { company: '' }], ['name', { name: '   ' }], ['email', { email: '' }], ['phone', { phone: '' }], ['postalCode', { postalCode: '' }], ['address', { address: '' }]])('requires %s', (field, change) => expect(validateEntry({ ...validInput, ...change })).toHaveProperty(field));
  test.each([['email', 'no-at.example.com'], ['email', 'one@two'], ['email', 'one @example.com'], ['phone', '8123456789'], ['phone', '090123456'], ['phone', '090123456789'], ['phone', '090-1234-abcd'], ['postalCode', '107-062'], ['postalCode', '107006'], ['postalCode', '10700622'], ['postalCode', '107--0062']])('rejects invalid %s value', (field, value) => expect(validateEntry({ ...validInput, [field]: value })).toHaveProperty(field));
  test('accepts a hyphenated postal code and optional department', () => { expect(validateEntry(validInput)).toEqual({}); expect(validateEntry({ ...validInput, postalCode: '1070062', department: '営業部' })).toEqual({}); });
  test('requires consent', () => expect(validateEntry({ ...validInput, consent: false })).toHaveProperty('consent'));
  test('uses the verified entry id for every field', () => {
    expect(ENTRY_IDS).toEqual({ company: 'entry.868598468', name: 'entry.751457616', department: 'entry.109918914', email: 'entry.1698052715', phone: 'entry.549543774', postalCode: 'entry.824569854', address: 'entry.1247765411', item: 'entry.453073704', consent: 'entry.613128672' });
    expect(CONSENT_OPTION_TEXT).toBe('海野制作株式会社のプライバシーポリシーに同意のうえ、応募いたします');
  });
  test('builds exact item and consent payload values', () => {
    const pairs = buildFormFields(validInput);
    expect(pairs).toEqual(expect.arrayContaining([[ENTRY_IDS.company, validInput.company], [ENTRY_IDS.name, validInput.name], [ENTRY_IDS.department, validInput.department], [ENTRY_IDS.email, validInput.email], [ENTRY_IDS.phone, validInput.phone], [ENTRY_IDS.postalCode, validInput.postalCode], [ENTRY_IDS.address, validInput.address], [ENTRY_IDS.item, validInput.itemName], [ENTRY_IDS.consent, CONSENT_OPTION_TEXT]]));
    expect(pairs).toHaveLength(9);
    for (const entryId of forbiddenEntryIds) expect(pairs).not.toEqual(expect.arrayContaining([[entryId, expect.any(String)]]));
  });
  test('does not contain forbidden entry ids in the form module source', async () => {
    const source = await readFile(resolve(process.cwd(), '../docs/expo2026/giveaway/giveaway-form.js'), 'utf8');
    for (const entryId of forbiddenEntryIds) expect(source).not.toContain(entryId);
  });
  test('omits the optional department when it is empty', () => { expect(buildFormFields({ ...validInput, department: '' })).not.toEqual(expect.arrayContaining([[ENTRY_IDS.department, expect.any(String)]])); });
  test('detects the closing boundary', () => { expect(isGiveawayClosed(CLOSES_AT_MS - 1)).toBe(false); expect(isGiveawayClosed(CLOSES_AT_MS)).toBe(true); });
  test('posts the form id and entry-keyed fields as JSON to the relay', async () => { const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify({ result: 'ok' }))); const pairs: [string, string][] = [[ENTRY_IDS.item, '台車']]; await postEntry(pairs, fetchImpl); expect(fetchImpl).toHaveBeenCalledWith(RELAY_URL, expect.objectContaining({ method: 'POST', body: JSON.stringify({ formId: FORM_ID, fields: { [ENTRY_IDS.item]: '台車' } }) })); });
  test('blocks unchecked consent', async () => { const fetchImpl = vi.fn(); const errorElement = { textContent: '', hidden: true }; const button = { disabled: false }; await createSubmitHandler({ nowMs: () => CLOSES_AT_MS - 1, onClosed: vi.fn(), readInput: () => ({ ...validInput, consent: false }), errorElement, button, fetchImpl, onAccepted: vi.fn() })({ preventDefault: vi.fn() }); expect(fetchImpl).not.toHaveBeenCalled(); expect(errorElement).toEqual({ textContent: INPUT_ERROR_MESSAGE, hidden: false }); });
  test('accepts valid submission', async () => { const fetchImpl = vi.fn().mockResolvedValue(new Response(JSON.stringify({ result: 'ok' }))); const onAccepted = vi.fn(); const button = { disabled: false }; await createSubmitHandler({ nowMs: () => CLOSES_AT_MS - 1, onClosed: vi.fn(), readInput: () => validInput, errorElement: { textContent: '', hidden: true }, button, fetchImpl, onAccepted })({ preventDefault: vi.fn() }); expect(button.disabled).toBe(true); expect(onAccepted).toHaveBeenCalledOnce(); });
  test('shows send error and re-enables button on failure', async () => { const errorElement = { textContent: '', hidden: true }; const button = { disabled: false }; await createSubmitHandler({ nowMs: () => CLOSES_AT_MS - 1, onClosed: vi.fn(), readInput: () => validInput, errorElement, button, fetchImpl: vi.fn().mockRejectedValue(new Error('network')), onAccepted: vi.fn() })({ preventDefault: vi.fn() }); expect(errorElement).toEqual({ textContent: SEND_ERROR_MESSAGE, hidden: false }); expect(button.disabled).toBe(false); });
});
