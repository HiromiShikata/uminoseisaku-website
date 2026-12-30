export function applyPocPageState(state, document) {
  document.getElementById("ticket-open").hidden = !state.offerOpen;
  document.getElementById("ticket-closed").hidden = state.offerOpen;
}
