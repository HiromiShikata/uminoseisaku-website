export type FidelityProblem =
  | {
      kind: "tag-mismatch";
      sourceTags: readonly string[];
      translationTags: readonly string[];
    }
  | { kind: "number-missing"; number: string }
  | { kind: "protected-name-changed"; name: string }
  | { kind: "japanese-remains"; characters: string }
  | { kind: "empty-translation" };

export type FidelityInput = {
  sourceText: string;
  translation: string;
  protectedNames: readonly string[];
};

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const TAG_PATTERN = /<\/?\d+\/?>/g;
const JAPANESE_PATTERN =
  /[\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uFF66-\uFF9F]/g;

function normalizeDigits(text: string): string {
  return text
    .replace(/[０-９]/g, (digit) =>
      String.fromCharCode(digit.charCodeAt(0) - 0xfee0),
    )
    .replace(/(?<=\d),(?=\d)/g, "");
}

function tagsOf(text: string): string[] {
  return [...text.matchAll(TAG_PATTERN)].map((match) => match[0]).sort();
}

function sameList(left: readonly string[], right: readonly string[]): boolean {
  return (
    left.length === right.length &&
    left.every((item, index) => item === right[index])
  );
}

type NumberToken = { value: string; monthNumber: number | null };

function numbersOf(text: string): NumberToken[] {
  const withoutTags = normalizeDigits(text.replace(TAG_PATTERN, ""));
  return [...withoutTags.matchAll(/(\d+(?:\.\d+)?)(万|億)?(月)?/g)].map(
    (match) => {
      const unit = match[2];
      const multiplier = unit === "万" ? 1e4 : unit === "億" ? 1e8 : 1;
      const value = String(Number(match[1]) * multiplier);
      const monthNumber =
        match[3] !== undefined &&
        Number.isInteger(Number(match[1])) &&
        Number(match[1]) >= 1 &&
        Number(match[1]) <= 12
          ? Number(match[1])
          : null;
      return { value, monthNumber };
    },
  );
}

export function checkTranslationFidelity(
  input: FidelityInput,
): FidelityProblem[] {
  const { sourceText, translation, protectedNames } = input;
  if (translation.trim() === "") return [{ kind: "empty-translation" }];

  const problems: FidelityProblem[] = [];

  const sourceTags = tagsOf(sourceText);
  const translationTags = tagsOf(translation);
  if (!sameList(sourceTags, translationTags)) {
    problems.push({ kind: "tag-mismatch", sourceTags, translationTags });
  }

  const translatedNumbers = numbersOf(translation).map((token) => token.value);
  const translatedLower = translation.toLowerCase();
  for (const token of numbersOf(sourceText)) {
    if (translatedNumbers.includes(token.value)) continue;
    if (
      token.monthNumber !== null &&
      translatedLower.includes(MONTH_NAMES[token.monthNumber - 1].toLowerCase())
    ) {
      continue;
    }
    problems.push({ kind: "number-missing", number: token.value });
  }

  for (const name of protectedNames) {
    if (sourceText.includes(name) && !translation.includes(name)) {
      problems.push({ kind: "protected-name-changed", name });
    }
  }

  let scanned = translation;
  for (const name of protectedNames) {
    scanned = scanned.split(name).join("");
  }
  const japanese = scanned.match(JAPANESE_PATTERN);
  if (japanese) {
    problems.push({ kind: "japanese-remains", characters: japanese.join("") });
  }

  return problems;
}
