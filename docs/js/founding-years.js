(() => {
  const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
  const currentDate = new Date(Date.now() + JST_OFFSET_MS);
  let years = currentDate.getUTCFullYear() - 2012;
  if (currentDate.getUTCMonth() < 4) years -= 1;
  const currentBusinessYear = years + 1;
  const ordinalSuffix = currentBusinessYear % 100 >= 11 && currentBusinessYear % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" }[currentBusinessYear % 10] ?? "th");
  const yearsInBusinessElement = document.getElementById("years-in-business");
  const yearsInBusinessJapaneseElement = document.getElementById("years-in-business-japanese");
  const yearsSinceFoundingElement = document.getElementById("years-since-founding");
  const currentBusinessYearElement = document.getElementById("current-business-year");
  const currentBusinessYearJapaneseElement = document.getElementById("current-business-year-japanese");
  if (yearsInBusinessElement) yearsInBusinessElement.textContent = String(years);
  if (yearsInBusinessJapaneseElement) yearsInBusinessJapaneseElement.textContent = String(years);
  if (yearsSinceFoundingElement) yearsSinceFoundingElement.textContent = String(years);
  if (currentBusinessYearElement) currentBusinessYearElement.textContent = `${currentBusinessYear}${ordinalSuffix}`;
  if (currentBusinessYearJapaneseElement) currentBusinessYearJapaneseElement.textContent = String(currentBusinessYear);
})();
