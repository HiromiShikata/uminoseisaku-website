export type TechnologyUsage = {
  slug: string;
  usage: string;
  grounding?: string;
};

export type OwnWork = { title: string; usage: string };

export type Technology = {
  slug: string;
  name: string;
  aliases?: string[];
  category: string;
  purpose: string;
  ownWorks?: OwnWork[];
};

export type CaseItem = {
  slug: string;
  title: string;
  industry: string;
  work: string;
  overview: string;
  works: string[];
  results: string[];
  technologies: TechnologyUsage[];
  publishDate?: string;
};

export type TechnologyCaseContent = {
  categories: string[];
  technologies: Technology[];
  cases: CaseItem[];
};

export type CaseUsage = { caseItem: CaseItem; usage: string };
