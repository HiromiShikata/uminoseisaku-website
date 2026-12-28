import { createSubmitHandler, isGiveawayClosed } from './giveaway-form.js';
const form = document.querySelector('#giveaway-form');
const closedMessage = document.querySelector('#closed-message');
function showClosed() { closedMessage.hidden = false; form.hidden = true; }
if (isGiveawayClosed(Date.now())) { showClosed(); } else if (form) {
  const button = form.querySelector('button[type="submit"]');
  const errorElement = form.querySelector('[role="alert"]');
  form.addEventListener('submit', createSubmitHandler({ readInput: () => ({ itemName: form.elements.namedItem('item').value, company: form.elements.company.value, name: form.elements.name.value, department: form.elements.department.value, email: form.elements.email.value, phone: form.elements.phone.value, postalCode: form.elements.postalCode.value, address: form.elements.address.value, consent: form.elements.consent.checked }), errorElement, button, fetchImpl: window.fetch.bind(window), nowMs: () => Date.now(), onClosed: showClosed, onAccepted: () => { window.location.href = '../thanks.html'; } }));
}
