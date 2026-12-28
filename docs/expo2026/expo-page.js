import { createSubmitHandler, isApplicationClosed } from "./expo-form.js";

const form = document.getElementById("expo-form");
const errorElement = document.getElementById("expo-error");
const button = document.getElementById("expo-submit");
const thanks = document.getElementById("expo-thanks");
const closed = document.getElementById("expo-closed");

function readInput() {
  const data = new FormData(form);
  return {
    company: data.get("company") ?? "",
    name: data.get("name") ?? "",
    department: data.get("department") ?? "",
    email: data.get("email") ?? "",
    phone: data.get("phone") ?? "",
    consultation: data.get("consultation") ?? "",
  };
}

function showClosed() {
  form.hidden = true;
  closed.hidden = false;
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
