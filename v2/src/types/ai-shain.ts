export type AiShainHistory = {
  date: string;
  text: string;
};

export type AiShainDuty = {
  title: string;
  detail: string;
};

export type AiShainExam = {
  task: string;
  result: string;
  resultNote?: string;
  time: string;
};

export type AiShainApplicant = {
  slug: string;
  name: string;
  kana: string;
  role: string;
  monthlyFeeYen: number;
  specialty: string;
  history: AiShainHistory[];
  summary: string;
  duties: AiShainDuty[];
  strengths: string[];
  pr: string;
  motivation: string;
  interest: string;
  humanCheck: string;
  exam: AiShainExam;
};
