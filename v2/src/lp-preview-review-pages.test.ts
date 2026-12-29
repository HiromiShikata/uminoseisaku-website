import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = resolve(__dirname, "../../_site/lp-preview");
const booking = "https://calendar.app.google/kyuVrUq3Kqu7JhfMA";
const numbers = [
  ["19年", "志方のソフトウェア開発とエンジニアリングマネージャーの経験"],
  [
    "約4倍",
    "AI営業支援SaaSで、AIエージェントの導入の前後に1日に反映できた機能追加・修正の件数（2025年8〜11月の平均約3件 → 2026年1〜3月の平均約13件）",
  ],
  ["2名・4か月", "45種類のデータを扱う米国向けSaaSを設計からリリースまで"],
  ["約1/10", "帳票PDFの作成時間（1件20秒以上 → 2〜3秒）"],
] as const;
const profile = [
  "ソフトウェア開発19年。スタートアップから大手メーカーまで、フルスタックの開発とエンジニアリングマネージャーを担当",
  "開発組織を3名から35名に拡大し、運営費を国内採用の場合の約1/3に抑えた経験",
  "16名のフルリモートチームを、定例会議なしで運営する仕組みを構築",
  "最大20のAIエージェントが24時間並行して開発する体制を、自社で構築・運用中",
];
const costs = [
  "300万円から2,000万円規模の開発を中心にお受けしています。",
  "費用は、作るものの範囲、つなぐ既存システムの数、求める品質の水準、納期で決まります。",
  "含むもの",
  "合意した範囲の設計、開発、テスト、リリースの作業。",
  "含まないもの",
  "合意の後の追加と変更（別にお見積もりします）",
  "クラウドやAIの利用料（お客様のご契約でお支払いいただきます）",
  "納品後の保守と改修（別の契約です）",
  "作業時間や月数で費用が増える契約（準委任、SES）は、お受けしていません。",
  "無料相談の後、概算の幅をお伝えし、要件の整理の後に固定の金額でお見積もりします。",
];
const faq = [
  "相談だけでも大丈夫ですか？",
  "はい。1時間の相談は無料です。相談の後に営業の電話はしません。",
  "秘密保持契約は結べますか？",
  "はい。相談の前に結ぶこともできます。",
  "打ち合わせはどのように行いますか？",
  "オンラインの会議とメールで行います。",
  "契約の形は何ですか？",
  "成果物と金額を決める請負契約です。",
  "納品後の改修もお願いできますか？",
  "はい。別の契約でお受けします。",
];
const common = [
  "無料で相談する（1時間・オンライン）",
  "担当エンジニアが直接対応します。営業電話はしません。",
  "実測データの資料をダウンロード",
  "無料で相談する",
  ...profile,
  ...costs,
  ...faq,
  "まずは1時間、課題をお聞かせください",
  "相談の後2営業日以内に、進め方の案と概算の幅をメールでお送りします。",
  "「ご相談では、まず作るものの優先順位を整理します。最初の版に入れないものを決めることが、費用と期間を守る一番の方法です。」",
];
const pages = [
  {
    slug: "system-development",
    h1: "業務システムの開発を、要件の整理からリリースまで、担当エンジニアが直接担当します。",
    hero: [
      "業務システムの受託開発（300万〜2,000万円規模）",
      "エンジニアリングマネージャー歴19年の志方が、最初の相談から設計、開発、リリースまで担当します。2名・4か月で、45種類のデータを扱うSaaSを設計からリリースまで手がけた実績があります。",
    ],
    checklist: [
      "紙やExcelで回している業務を、システムに置き換えたい",
      "開発会社に見積もりを依頼したが、金額と期間の根拠がわからない",
      "要件が固まりきっておらず、どこから依頼すればよいかわからない",
      "社内にエンジニアがいない、または少ない",
      "前の開発会社と連絡が取りにくく、改修が進まない",
      "使い始めてからも、業務に合わせて直し続けたい",
    ],
    features: [
      "志方が最初の相談から納品まで担当します",
      "営業担当と開発担当の引き継ぎはありません。相談でお聞きしたことを、そのまま設計と開発に反映します。",
      "最初の版を早く出し、使いながら直します",
      "担当したSaaSでは、リリースの間隔を2週間に1回から、2日に1回〜毎日に縮めました。小さく出して、利用者の反応を見ながら次に作るものを決めます。",
      "成果物と金額を決めて、請負でお受けします",
      "作業時間に応じて費用が増える契約ではありません。作るものと受け入れの条件を文書にし、その範囲を固定の金額でお見積もりします。要件が固まっていない場合は、最初に作る範囲を決めてから、その範囲をお見積もりします。",
    ],
    cases: [
      "米国向け教育SaaS（教育系スタートアップの米国子会社）",
      "2名、4か月",
      "45種類のデータの設計と、画面とサーバーの開発まで、全工程を2名で担当しました。決まった形のコードは自作の生成ツールで生成し、担当者は生成できない業務の処理を実装しました。",
      "約11万行のうち約4.5万行を自動生成し、4か月でリリースしました。日本の親会社でも販売されています。",
      "TypeScript, React, AWS Lambda, DynamoDB, GraphQL",
      "ナレッジ共有・人材育成SaaS（ロジスティクス分野のスタートアップ）",
      "エンジニア常時1.5名程度、2025年4月から",
      "リリースの仕組みと自動テストを整え、AIが開発に加われる環境を作りました。",
      "リリースの間隔が2週間に1回から、2日に1回〜毎日に縮まりました。1日に反映できた機能追加・修正は、以前の平均1.5件から、多い日には50件になりました。参考として、サービスは公開から1年足らずで年間経常収益（ARR）約7,500万円に成長しました（事業全体の成果です）。",
      "TypeScript, React, AWS Amplify, E2Eテスト",
      "医療分野の専門家マッチングサービス",
      "週3日、2026年4月から",
      "帳票PDFを作る処理の作り方を見直しました。",
      "1件20秒以上かかっていた作成時間が2〜3秒になりました。同時に作成すると30秒のタイムアウトが発生していた問題も解消しました。サービスを停止せずに変更しました。",
      "Python, Django, AWS, Terraform",
      "TypeScript, React, AWS Lambda, DynamoDB, GraphQL",
    ],
    faq: [
      "要件が決まっていなくても相談できますか？",
      "はい。業務の流れをお聞きして、最初に作る範囲を一緒に決めます。",
    ],
  },
  {
    slug: "generative-ai",
    h1: "生成AIを、試作で終わらせず、業務で毎日使えるシステムに。",
    hero: [
      "生成AIを組み込んだシステムの受託開発",
      "生成AIを使った営業支援SaaSを、研究開発から製品のリリースまで手がけた志方が直接担当します。データの管理や計算は決まった処理で作り、結果の揺れを許容できる処理だけをAIに任せる設計で、AIエージェントの作業の成功率を60〜70%からほぼ100%に上げました。",
    ],
    checklist: [
      "ChatGPTを試したが、業務のどこに組み込めばよいかわからない",
      "試作は作ったが、精度が安定せず本番に出せない",
      "社内の文書やデータを使って答えるAIを作りたい",
      "AIの利用料がどれだけかかるか見積もれない",
      "AIに任せてよい業務と、任せてはいけない業務を分けたい",
      "既存の業務システムとAIをつなぎたい",
    ],
    features: [
      "AIに任せる部分を絞ります",
      "結果の揺れを許容できる処理だけをAIに任せ、データの管理や計算は型を厳密に検査する言語で決まった処理として作ります。担当したAIエージェントの開発では、この分け方で作業の成功率を60〜70%からほぼ100%に上げました。",
      "モデルを毎月見直します",
      "AIのモデルは性能と価格が毎月変わります。月ごとに性能と費用を比べ、用途に合うモデルに切り替える運用を続けてきました。",
      "AIを使わない方がよい場合は、そうお伝えします",
      "決まった手順で済む業務には、AIを使わない作り方をご提案します。",
    ],
    cases: [
      "AI営業支援SaaS（営業支援系AIスタートアップ）",
      "チーム16名のエンジニアリングマネージャー兼リードエンジニア、2024年から",
      "研究開発の成果を製品にし、数千件を同時に処理できる仕組みを設計しました。AIのモデルを毎月評価して切り替えました。",
      "AIエージェントの作業の成功率を60〜70%からほぼ100%に引き上げ、サーバー処理の費用を約20%削減しました。",
      "マネージャー業務を代行するAIエージェントの試作（AI企業の子会社）",
      "週3日、1か月",
      "クライアント企業のマネージャー向けのAIエージェントを設計し、作りました。AIの判断を担う部分と、AIが使う機能の部分を分け、機能の部分を自動テストで確かめる構成にしました。",
      "1か月で試作を完成させ、作業の成功率は90%以上でした。",
      "AIエージェントによる開発体制（同じAI営業支援SaaS）",
      "志方1名がAIエージェントを運用、2025年8月〜2026年3月",
      "最大20のAIエージェントが同じ製品を24時間並行して開発する体制を作りました。すべての変更は、自動テストと確認を通ったものだけを反映しました。",
      "1日に反映できた機能追加・修正は、AIエージェントの導入前（2025年8〜11月）の平均約3件から、導入後（2026年1〜3月）の平均約13件になりました。8か月で1,284件を反映しました。",
      "Go, Python, OpenAI API, Anthropic API, AWS",
      "Python, AutoGen, OpenAI, Gemini, React",
      "Claude Code, GitHub Actions, TypeScript",
    ],
    faq: [
      "AIの利用料はどのくらいかかりますか？",
      "使い方と件数で大きく変わります。相談の段階で、想定の件数から月々の目安をお出しします。",
    ],
  },
  {
    slug: "system-renewal",
    h1: "膨らみすぎたシステムを、業務を止めずに作り直す。",
    hero: [
      "既存システムの作り直し・移行の受託開発",
      "必要な機能の8倍に膨らんだシステムを全面的に作り直した経験を持つ志方が、今のシステムを調べるところから担当します。何を残し、何を作り直すかを先に決めます。",
    ],
    checklist: [
      "小さな改修にも時間と費用がかかるようになった",
      "サーバーの費用が年々増えている",
      "作った会社や担当者がいなくなり、中身がわからない",
      "複数のシステムに同じデータが散らばっている",
      "使っている技術が古く、引き受けてくれる会社が見つからない",
      "作り直したいが、業務は止められない",
    ],
    features: [
      "先に今のシステムを調べます",
      "ソースコード、サーバーの構成、費用、障害の記録を読み、残す部分と作り直す部分を分けます。",
      "業務を続けながら、段階的に移します",
      "一度にすべてを切り替えず、影響の小さい部分から順に移す計画を立てます。",
      "運用の手間と費用まで見て決めます",
      "作り直した後の保守の手間とサーバーの費用を比べて、構成を決めます。",
    ],
    cases: [
      "福利厚生サービスの全面作り直し（福利厚生プロダクト）",
      "エンジニアリングマネージャー兼リードエンジニア",
      "以前の事業に合わせて作られ、必要な機能の8倍の大きさに膨らんでいたシステムを、事業の方向転換に合わせて全面的に作り直しました。保守の手間と費用が重かったサーバーの構成（Kubernetes）を、利用量に応じて費用が決まる構成（AWS Lambda）に移しました。スマートフォンアプリの技術も、チームの技術と採用のしやすさから選び直しました。",
      "インフラの費用と運用の負荷を下げ、変更しやすい構成にしました。",
      "複数の基幹システムのデータ統合基盤の改善（大手家電メーカー）",
      "開発チーム8名、2020年2月〜12月",
      "製品のセンサー、会計、在庫管理など、複数の基幹システムのデータをまとめる基盤を改善しました。",
      "確認と反映の作業を自動化しました。",
      "サーバー費用の削減（AI営業支援SaaS）",
      "2024年から",
      "サーバーの処理を、低コストのサーバーに移し、使うメモリを見直しました。",
      "サーバー処理の費用を約20%削減しました。",
      "Go, TypeScript, React Native, AWS Lambda, MySQL",
      "AWS Redshift, AWS Batch, CodePipeline, Docker",
      "AWS Lambda, AWS CDK",
    ],
    faq: [
      "作った会社がいなくなったシステムでも相談できますか？",
      "はい。ソースコードと、サーバーの情報があれば、中身を調べるところからお受けします。",
    ],
  },
] as const;
const load = (path: string): Document =>
  new DOMParser().parseFromString(
    readFileSync(resolve(root, path), "utf8"),
    "text/html",
  );

describe("rebuilt landing pages", () => {
  it.each(pages)("$slug matches the revised copy and structure", (page) => {
    const document = load(`${page.slug}/index.html`);
    expect(
      document.head.querySelector<HTMLMetaElement>('meta[name="robots"]')
        ?.content,
    ).toBe("noindex,nofollow");
    expect(
      document.head.querySelector(
        'script[src*="googletagmanager"], script[src*="AW-"]',
      ),
    ).toBeNull();
    expect(document.querySelectorAll("h1")).toHaveLength(1);
    expect(document.querySelector("h1")?.textContent?.trim()).toBe(page.h1);
    const stats = Array.from(
      document.querySelectorAll("#number-band .stat-number"),
    );
    expect(
      stats.map((stat) => [
        stat.textContent?.trim(),
        stat.parentElement?.querySelector(".stat-label")?.textContent?.trim(),
      ]),
    ).toEqual(numbers);
    const form = document.querySelector<HTMLFormElement>("#inquiry-form");
    expect(form?.method).toBe("post");
    expect(form?.dataset.pageSlug).toBe(page.slug);
    for (const [id, name] of [
      ["company", "company"],
      ["name", "name"],
      ["email", "email"],
      ["message", "message"],
    ])
      expect(form?.querySelector(`#${id}`)?.getAttribute("name")).toBe(name);
    expect(form?.querySelector("#company")?.hasAttribute("required")).toBe(
      true,
    );
    expect(form?.querySelector("#name")?.hasAttribute("required")).toBe(true);
    expect(form?.querySelector("#email")?.getAttribute("type")).toBe("email");
    expect(form?.querySelector("#email")?.hasAttribute("required")).toBe(true);
    expect(form?.querySelector("#message")?.hasAttribute("required")).toBe(
      false,
    );
    expect(
      Array.from(
        form?.querySelectorAll<HTMLInputElement>(
          'input[type="radio"][name="kind"]',
        ) ?? [],
      ).map((radio) => [radio.value, radio.checked]),
    ).toEqual([
      ["consultation", true],
      ["download", false],
    ]);
    expect(
      form?.querySelectorAll('button[type="submit"], input[type="submit"]'),
    ).toHaveLength(1);
    expect(
      document.querySelector('script[src^="/lp-preview/assets/lp-form.js"]'),
    ).not.toBeNull();
    for (const link of document.querySelectorAll<HTMLAnchorElement>("main a"))
      expect(link.getAttribute("href")).toMatch(
        /^(#[A-Za-z][\w-]*|https:\/\/calendar\.app\.google\/kyuVrUq3Kqu7JhfMA)$/,
      );
    const body = document.body.textContent ?? "";
    const technologySpecs = page.cases.filter(
      (text) => text.includes(", ") && !text.includes("、"),
    );
    for (const text of [
      ...common,
      ...page.hero,
      ...page.checklist,
      ...page.features,
      ...page.cases.filter((text) => !technologySpecs.includes(text)),
      ...page.faq,
    ])
      expect(body).toContain(text);
    for (const technologySpec of technologySpecs)
      for (const technology of technologySpec.split(", "))
        expect(body).toContain(technology);
    for (const [stepName, stepDescription] of [
      [
        "無料相談（1時間・オンライン）",
        "課題、時期、ご予算感をお聞きし、進め方の案と、概算の幅をその場でお話しします。",
      ],
      [
        "要件の整理とお見積もり",
        "作るもの、受け入れの条件、納期を文書にし、固定の金額でお見積もりします。",
      ],
      ["開発", "動く画面を早い段階からお見せし、確かめながら進めます。"],
      [
        "納品と運用",
        "受け入れの確認の後に納品します。運用と改修の契約も、別にお受けします。",
      ],
    ]) {
      expect(body).toContain(stepName);
      expect(body).toContain(stepDescription);
    }
    for (const text of [
      "徹底的に",
      "飛躍",
      "圧倒的",
      "最適な",
      "ワンストップ",
      "伴走",
      "DX推進",
      "をご提供",
      "プルリクエスト",
    ])
      expect(body).not.toContain(text);
    expect(document.querySelector("main nav")).toBeNull();
    expect(
      document.querySelector("main [id*=nav], main [class*=nav]"),
    ).toBeNull();
  });
});

describe("thank-you pages", () => {
  it.each([
    [
      "thanks/consultation/index.html",
      "ご相談のお申し込みを受け付けました",
      "2営業日以内に、ご入力いただいたメールアドレスへご連絡します。日程をすぐに決めたい場合は、下のボタンから空いている日時をお選びください。",
    ],
    [
      "thanks/download/index.html",
      "資料のお申し込みを受け付けました",
      "下のボタンから資料を開けます。",
    ],
  ])("%s matches its acknowledgement contract", (path, heading, sentence) => {
    const document = load(path);
    expect(
      document.head.querySelector<HTMLMetaElement>('meta[name="robots"]')
        ?.content,
    ).toBe("noindex,nofollow");
    expect(document.querySelectorAll("h1")).toHaveLength(1);
    expect(document.title).toBe(heading);
    expect(document.body.textContent).toContain(sentence);
    const reserve = Array.from(
      document.querySelectorAll<HTMLAnchorElement>("main a"),
    ).find((link) => link.textContent?.trim() === "空いている日時から予約する");
    expect(reserve?.href).toBe(booking);
    if (path.includes("download")) {
      expect(document.body.textContent).toContain(
        "資料の内容について、1時間の無料相談も受け付けています。",
      );
      const pdf = Array.from(
        document.querySelectorAll<HTMLAnchorElement>("main a"),
      ).find((link) => link.textContent?.trim() === "資料を開く（PDF）");
      expect(pdf?.getAttribute("href")).toBe(
        "/lp-preview/assets/umino-ai-agent-development-field-record.pdf",
      );
      expect(pdf?.getAttribute("target")).toBe("_blank");
    }
  });
});
