// Single source for company values shown on press releases and the press index.
// Swap this module when the company-identity change (PR 40) lands.
export const companyProfile = {
  name: "海野制作株式会社",
  englishName: "Umino Seisaku Inc.",
  representative: "代表取締役 志方 裕美",
  headOffice: "〒107-0062 東京都港区南青山2-2-15 WIN青山531",
  founded: "2011年10月",
  established: "2018年2月20日",
  capital: "100万円",
  business: "受託請負開発、セキュリティ改善、顧問契約、データ分析",
  url: "https://uminoseisaku.com/",
} as const;

export const pressContact = {
  heading: "報道関係のお問い合わせ",
  organization: companyProfile.name,
  email: "contact@uminoseisaku.com",
} as const;

export type CompanyFactRow = { label: string; value: string };

export function companyFactRows(): readonly CompanyFactRow[] {
  return [
    { label: "会社名", value: companyProfile.name },
    { label: "英語名", value: companyProfile.englishName },
    { label: "代表者", value: companyProfile.representative },
    { label: "本店所在地", value: companyProfile.headOffice },
    { label: "創業", value: companyProfile.founded },
    { label: "設立", value: companyProfile.established },
    { label: "資本金", value: companyProfile.capital },
    { label: "事業内容", value: companyProfile.business },
    { label: "URL", value: companyProfile.url },
  ];
}
