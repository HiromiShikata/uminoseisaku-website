const input = document.getElementById("tech-q");
const count = document.getElementById("tech-count");
const items = Array.from(document.querySelectorAll(".tech-index > li"));
const categories = Array.from(document.querySelectorAll(".tech-category"));

const normalize = (text) => text.trim().toLowerCase();

const applyQuery = (rawQuery) => {
  const query = normalize(rawQuery);
  let shown = 0;
  for (const item of items) {
    const name = item.getAttribute("data-name") ?? "";
    const match = query === "" || name.includes(query);
    item.hidden = !match;
    if (match) {
      shown += 1;
    }
  }
  for (const category of categories) {
    const visible = category.querySelectorAll(
      ".tech-index > li:not([hidden])",
    ).length;
    category.hidden = visible === 0;
  }
  if (count) {
    count.textContent = `${shown}件`;
  }
};

if (input) {
  const initial = new URLSearchParams(window.location.search).get("q") ?? "";
  input.value = initial;
  applyQuery(initial);
  input.addEventListener("input", () => {
    const query = input.value;
    applyQuery(query);
    const url = new URL(window.location.href);
    if (query.trim() === "") {
      url.searchParams.delete("q");
    } else {
      url.searchParams.set("q", query);
    }
    window.history.replaceState(null, "", url);
  });
}
