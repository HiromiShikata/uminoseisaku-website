import technologyFile from "../../content/technology-case-content.json" with { type: "json" };
import { loadTechnologyCaseContent } from "./loader";
import type {
  CaseItem,
  CaseUsage,
  Technology,
  TechnologyCaseContent,
} from "./types";

export type {
  CaseItem,
  CaseUsage,
  OwnWork,
  Technology,
  TechnologyCaseContent,
  TechnologyUsage,
} from "./types";

// One file per development case in content/cases/{slug}.json.
// The glob is resolved at build time; the loader validates every file.
export const technologyCaseContent: TechnologyCaseContent =
  loadTechnologyCaseContent(
    technologyFile as Parameters<typeof loadTechnologyCaseContent>[0],
    import.meta.glob("../../content/cases/*.json", {
      eager: true,
      import: "default",
    }) as Record<string, unknown>,
  );

// Cases with a publishDate and a detail page, newest first.
// This is the one list the feed uses for dated development cases.
export const datedCases = (
  content: TechnologyCaseContent = technologyCaseContent,
): CaseItem[] =>
  content.cases
    .filter(
      (caseItem) =>
        caseItem.publishDate !== undefined && hasDetailPage(caseItem),
    )
    .sort((a, b) => (b.publishDate ?? "").localeCompare(a.publishDate ?? ""));

export const MANY_CASES_THRESHOLD = 5;
export const CASE_TAG_PREVIEW_COUNT = 6;

export type TopCaseCard = {
  title: string;
  meta: string;
  work: string;
  tags: string[];
};

export const TOP_CASE_CARDS: TopCaseCard[] = [
  {
    title: "上場企業の子会社であるSaaS企業",
    meta: "SaaS　／　2026年8月から",
    work: "フルスタック開発",
    tags: ["TypeScript", "React", "NestJS", "Google Cloud", "Terraform"],
  },
  {
    title: "専門家マッチングサービス",
    meta: "医療　／　2026年4月–11月",
    work: "フルスタック・インフラ開発",
    tags: ["Python", "Django", "React", "AWS", "Terraform"],
  },
  {
    title: "会員制ウェブサイト",
    meta: "エンターテインメント　／　2026年4月–11月",
    work: "新規構築",
    tags: ["TypeScript", "React", "Cloudflare Workers", "Terraform"],
  },
  {
    title: "ロジスティクスSaaS",
    meta: "物流　／　2025年4月–2026年11月",
    work: "インフラ・バックエンド・フロントエンド開発",
    tags: ["TypeScript", "Hono", "React", "AWS"],
  },
  {
    title: "AIスタートアップ企業",
    meta: "AI　／　2018年11月から",
    work: "アプリケーションインフラ環境の構築",
    tags: ["Docker", "Ansible", "Terraform", "CircleCI"],
  },
  {
    title: "AI組み込み環境",
    meta: "スタートアップ　／　2018年10月から",
    work: "開発",
    tags: ["Terraform", "Python", "AWS SageMaker", "Docker"],
  },
  {
    title: "IoT企業",
    meta: "IoT　／　2018年3月から",
    work: "バックエンド開発",
    tags: ["Python", "AWS Lambda", "DynamoDB", "Flask"],
  },
];

export const TECH_NAME_ALIASES: Record<string, string> = {
  "AWS CDK": "cdk",
};

export const NON_TECH_LABELS = ["AIエージェント", "その他"];

export const CASE_CARD_DETAIL_SLUGS: Record<string, string> = {
  専門家マッチングサービス: "medical-expert-matching-service",
  会員制ウェブサイト: "membership-website",
  IoT企業: "iot-api-platform",
  上場企業の子会社であるSaaS企業: "customer-email-follow-up",
  ロジスティクスSaaS: "logistics-saas",
  幼児向けプログラミング教育製品: "early-childhood-programming-product",
};

export const hasDetailPage = (caseItem: CaseItem): boolean =>
  caseItem.results.length > 0;

export const technologyNames = (tech: Technology): string[] => [
  tech.name,
  ...(tech.aliases ?? []),
];

const isAsciiWordCharacter = (character: string | undefined): boolean =>
  character !== undefined && /[A-Za-z0-9]/.test(character);

type Span = { start: number; end: number };

const occurrencesIn = (text: string, term: string): Span[] => {
  const spans: Span[] = [];
  let start = text.indexOf(term);
  while (start !== -1) {
    const end = start + term.length;
    if (
      !isAsciiWordCharacter(text[start - 1]) &&
      !isAsciiWordCharacter(text[end])
    ) {
      spans.push({ start, end });
    }
    start = text.indexOf(term, start + 1);
  }
  return spans;
};

const isInsideLongerTerm = (span: Span, longerSpans: Span[]): boolean =>
  longerSpans.some(
    (other) =>
      other.start <= span.start &&
      other.end >= span.end &&
      other.end - other.start > span.end - span.start,
  );

export const workMentionsTechnology = (
  work: string,
  tech: Technology,
  content: TechnologyCaseContent,
): boolean => {
  const otherNames = content.technologies
    .filter((other) => other.slug !== tech.slug)
    .flatMap(technologyNames)
    .flatMap((term) => occurrencesIn(work, term));
  return technologyNames(tech).some((name) =>
    occurrencesIn(work, name).some(
      (span) => !isInsideLongerTerm(span, otherNames),
    ),
  );
};

export const techResults = (
  caseItem: CaseItem,
  tech: Technology,
  content: TechnologyCaseContent,
): string[] =>
  caseItem.results.filter(
    (result, index) =>
      index < 2 || workMentionsTechnology(result, tech, content),
  );

export const casesByTech = (
  content: TechnologyCaseContent,
): Map<string, CaseUsage[]> => {
  const byTech = new Map<string, CaseUsage[]>();
  for (const caseItem of content.cases) {
    for (const ref of caseItem.technologies) {
      const list = byTech.get(ref.slug) ?? [];
      list.push({ caseItem, usage: ref.usage });
      byTech.set(ref.slug, list);
    }
  }
  return byTech;
};

export const techBySlug = (
  content: TechnologyCaseContent,
): Map<string, Technology> =>
  new Map(content.technologies.map((tech) => [tech.slug, tech]));

export const technologiesByCategory = (
  content: TechnologyCaseContent,
): Map<string, Technology[]> => {
  const groups = new Map<string, Technology[]>(
    content.categories.map((category) => [category, []]),
  );
  for (const tech of content.technologies) {
    const list = groups.get(tech.category);
    if (!list) {
      throw new Error(`category not listed in categories: ${tech.category}`);
    }
    list.push(tech);
  }
  return groups;
};

export const resolveTechnologySlug = (
  content: TechnologyCaseContent,
  label: string,
): string => {
  const slugs = new Set(content.technologies.map((tech) => tech.slug));
  const nameToSlug = new Map(
    content.technologies.map((tech) => [tech.name, tech.slug]),
  );
  const slug = TECH_NAME_ALIASES[label] ?? nameToSlug.get(label);
  if (slug === undefined || !slugs.has(slug)) {
    throw new Error(`top page shows technology ${label} without a detail page`);
  }
  return slug;
};
