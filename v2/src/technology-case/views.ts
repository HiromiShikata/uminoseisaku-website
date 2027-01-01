import {
  CASE_CARD_DETAIL_SLUGS,
  CASE_TAG_PREVIEW_COUNT,
  MANY_CASES_THRESHOLD,
  TOP_CASE_CARDS,
  casesByTech,
  hasDetailPage,
  resolveTechnologySlug,
  techBySlug,
  technologiesByCategory,
  techResults,
  technologyCaseContent,
  workMentionsTechnology,
  type CaseItem,
  type Technology,
  type TechnologyCaseContent,
  type TopCaseCard,
} from "./rules";

export const CONTACT_MAIL = "mailto:contact@uminoseisaku.com";

export type TechnologyCaseView = {
  content: TechnologyCaseContent;
  technologies: Technology[];
};

export const contentView = (): TechnologyCaseView => ({
  content: technologyCaseContent,
  technologies: technologyCaseContent.technologies,
});

export type TechnologyLinkView = { slug: string; name: string };

export type TechnologyPageCaseView = {
  slug: string;
  title: string;
  industry: string;
  work: string;
  usage: string;
  worksHeading: "works" | "overview";
  works: string[];
  overview: string;
  results: string[];
  hasDetailPage: boolean;
};

export type TechnologyPageView = {
  tech: Technology;
  cases: TechnologyPageCaseView[];
  ownWorks: { title: string; usage: string }[];
  sameCategory: TechnologyLinkView[];
};

export const technologyPageView = (
  tech: Technology,
  content: TechnologyCaseContent,
): TechnologyPageView => {
  const cases = casesByTech(content).get(tech.slug) ?? [];
  const showFullWorks = cases.length <= MANY_CASES_THRESHOLD;
  return {
    tech,
    cases: cases.map(({ caseItem, usage }) => {
      const works = caseItem.works.filter((work) =>
        workMentionsTechnology(work, tech, content),
      );
      const useWorks = showFullWorks && works.length > 0;
      return {
        slug: caseItem.slug,
        title: caseItem.title,
        industry: caseItem.industry,
        work: caseItem.work,
        usage,
        worksHeading: useWorks ? "works" : "overview",
        works: useWorks ? works : [],
        overview: caseItem.overview,
        results: techResults(caseItem, tech, content),
        hasDetailPage: hasDetailPage(caseItem),
      };
    }),
    ownWorks: tech.ownWorks ?? [],
    sameCategory: content.technologies
      .filter(
        (other) => other.category === tech.category && other.slug !== tech.slug,
      )
      .map((other) => ({ slug: other.slug, name: other.name })),
  };
};

export type TechnologyIndexCategoryView = {
  category: string;
  technologies: TechnologyLinkView[];
};

export const technologyIndexView = (
  content: TechnologyCaseContent,
): TechnologyIndexCategoryView[] => {
  const groups = technologiesByCategory(content);
  return content.categories.map((category) => ({
    category,
    technologies: (groups.get(category) ?? []).map((tech) => ({
      slug: tech.slug,
      name: tech.name,
    })),
  }));
};

export type CaseCardView = {
  slug: string;
  title: string;
  industry: string;
  work: string;
  overview: string;
  mainTechnologies: TechnologyLinkView[];
};

export const caseIndexView = (
  content: TechnologyCaseContent,
): CaseCardView[] => {
  const techs = techBySlug(content);
  return content.cases.filter(hasDetailPage).map((caseItem) => ({
    slug: caseItem.slug,
    title: caseItem.title,
    industry: caseItem.industry,
    work: caseItem.work,
    overview: caseItem.overview,
    mainTechnologies: caseItem.technologies
      .slice(0, CASE_TAG_PREVIEW_COUNT)
      .map((ref) => {
        const tech = techs.get(ref.slug);
        if (!tech) {
          throw new Error(`unknown technology slug ${ref.slug}`);
        }
        return { slug: tech.slug, name: tech.name };
      }),
  }));
};

export type CaseDetailView = {
  caseItem: CaseItem;
  usages: { slug: string; name: string; usage: string }[];
};

export const caseDetailView = (
  caseItem: CaseItem,
  content: TechnologyCaseContent,
): CaseDetailView => {
  const techs = techBySlug(content);
  return {
    caseItem,
    usages: caseItem.technologies.map((ref) => {
      const tech = techs.get(ref.slug);
      if (!tech) {
        throw new Error(
          `unknown technology slug ${ref.slug} in case ${caseItem.slug}`,
        );
      }
      return { slug: tech.slug, name: tech.name, usage: ref.usage };
    }),
  };
};

export type TopCaseCardView = {
  card: TopCaseCard;
  href: string | undefined;
};

export const caseCardDetailHref = (
  content: TechnologyCaseContent,
  title: string,
): string | undefined => {
  const slug = CASE_CARD_DETAIL_SLUGS[title];
  if (!slug) {
    return undefined;
  }
  const caseItem = content.cases.find((item) => item.slug === slug);
  if (!caseItem) {
    throw new Error(`top page card ${title} points to unknown case ${slug}`);
  }
  if (!hasDetailPage(caseItem)) {
    throw new Error(
      `top page card ${title} links to case ${slug} without a detail page`,
    );
  }
  return `/cases/${slug}/`;
};

export const topCaseCards = (
  content: TechnologyCaseContent,
): TopCaseCardView[] =>
  TOP_CASE_CARDS.map((card) => {
    card.tags.forEach((tag) => resolveTechnologySlug(content, tag));
    return { card, href: caseCardDetailHref(content, card.title) };
  });

export type TopTechnologyFieldView = {
  category: string;
  technologies: TechnologyLinkView[];
  isLastCategory: boolean;
};

export const topTechnologyFields = (
  content: TechnologyCaseContent,
): TopTechnologyFieldView[] => {
  const groups = technologiesByCategory(content);
  const lastIndex = content.categories.length - 1;
  return content.categories.map((category, index) => ({
    category,
    technologies: (groups.get(category) ?? []).map((tech) => ({
      slug: tech.slug,
      name: tech.name,
    })),
    isLastCategory: index === lastIndex,
  }));
};
