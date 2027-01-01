export type AiShainExam = {
  task: string;
  result: string;
  resultNote?: string;
  time: string;
};

export type AiShainApplicant = {
  slug: string;
  role: string;
  name: string;
  kana: string;
  gender: "F" | "M";
  hairColor: string;
  hairStyle: string;
  glasses: string;
  jacketColor: string;
  innerColor: string;
  monthlyFeeYen: number;
  employeeCostYen: number;
  catch: string;
  motivation: string;
  message: string;
  examComment: string;
  skills: string[];
  hobby: string;
  weak: string;
  humanCheck: string;
  wish: string;
  exam: AiShainExam | null;
};
