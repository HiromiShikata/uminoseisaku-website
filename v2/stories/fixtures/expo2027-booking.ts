export const placeholderImage =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Crect width='200' height='200' fill='%23d9d9d9'/%3E%3C/svg%3E";

export const placeholderApplicants = [
  {
    slug: "translation",
    role: "翻訳",
    name: "高橋 あき",
    catch: "言葉の温度まで、正確に届けます。",
    monthlyFeeYen: 80000,
  },
  {
    slug: "customer-support",
    role: "カスタマーサポート",
    name: "藤井 なお",
    catch: "複雑な流れを、分かりやすくします。",
    monthlyFeeYen: 90000,
  },
  {
    slug: "engineering",
    role: "プログラマーエンジニア",
    name: "中村 りょう",
    catch: "数字と事実を、丁寧に整えます。",
    monthlyFeeYen: 95000,
  },
];

export const placeholderPhotos = {
  translation: placeholderImage,
  "customer-support": placeholderImage,
  engineering: placeholderImage,
};
