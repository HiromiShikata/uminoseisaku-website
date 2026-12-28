export function applyPageState(state, view) {
  view.ticketOpen.hidden = !state.offerOpen;
  view.ticketClosed.hidden = state.offerOpen;
}
