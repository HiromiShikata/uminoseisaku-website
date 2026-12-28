import {
  applyClosedState,
  createSubmitHandler,
  isApplicationClosed,
} from "./it-support-form.js";

const form = document.getElementById("it-support-form");
const errorElement = document.getElementById("it-support-error");
const button = document.getElementById("it-support-submit");
const thanks = document.getElementById("it-support-thanks");
const closed = document.getElementById("it-support-closed");

function showClosed() {
  applyClosedState({ form, thanks, closed });
}

function readInput() {
  const data = new FormData(form);
  return {
    company: data.get("company") ?? "",
    name: data.get("name") ?? "",
    email: data.get("email") ?? "",
    phone: data.get("phone") ?? "",
    consultation: data.get("consultation") ?? "",
  };
}

if (isApplicationClosed(Date.now())) {
  showClosed();
} else {
  form.addEventListener(
    "submit",
    createSubmitHandler({
      readInput,
      errorElement,
      button,
      fetchImpl: (...args) => window.fetch(...args),
      nowMs: () => Date.now(),
      onClosed: showClosed,
      onAccepted: () => {
        form.hidden = true;
        thanks.hidden = false;
        thanks.scrollIntoView({ behavior: "smooth", block: "center" });
      },
    }),
  );
}
