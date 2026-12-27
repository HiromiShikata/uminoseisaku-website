import { readFileSync, readdirSync, statSync } from "node:fs";
import { open } from "node:fs/promises";
import { join, resolve } from "node:path";
import jsQR from "jsqr";
import { PNG } from "pngjs";
import { definePDFJSModule, extractText, getDocumentProxy } from "unpdf";
import { describe, expect, it } from "vitest";

await definePDFJSModule(() => import("pdfjs-dist/legacy/build/pdf.mjs"));

const assetsRoot = resolve(__dirname, "../../_site/lp-preview/assets");
const materialHtmlPath = join(
  assetsRoot,
  "umino-ai-agent-development-field-record.html",
);
const materialPdfPath = join(
  assetsRoot,
  "umino-ai-agent-development-field-record.pdf",
);
const oldPdfName = "umino-development-" + "cost-and-process-guide.pdf";
const parseMaterial = (): Document =>
  new DOMParser().parseFromString(
    readFileSync(materialHtmlPath, "utf8"),
    "text/html",
  );
const headings = [
  "AIエージェントを組み込んだ受託開発の実測記録",
  "この資料の要点（1枚で読めるように）",
  "AIエージェントで、1日に反映できる件数を約4倍にした",
  "リリースの間隔を、2週間に1回から毎日へ",
  "2名・4か月で、45種類のデータを扱うSaaSをリリース",
  "帳票PDFの作成時間を、20秒以上から2〜3秒へ",
  "AIエージェントの作業の成功率を、60〜70%からほぼ100%へ",
  "開発会社の見積もりを比べるときに確かめたい 10の点",
  "ご依頼をお受けする条件",
  "担当者のプロフィールと無料相談",
];
const estimateRows = [
  "1. 作るものの範囲",
  "2. 受け入れの条件",
  "3. 費用の決まり方",
  "4. 動くものを見る時期",
  "5. リリースの間隔",
  "6. 自動テスト",
  "7. 担当者",
  "8. 既存システム",
  "9. AIの使い方",
  "10. 納品後",
];
const receptionRows = [
  "対象",
  "規模",
  "契約",
  "金額に含むもの",
  "含まないもの",
  "担当",
  "進め方",
  "打ち合わせ",
  "秘密保持",
];

describe("downloadable material", () => {
  it("has ten noindex pages with the specified headings and footer", () => {
    const document = parseMaterial();
    expect(
      document.head.querySelector<HTMLMetaElement>('meta[name="robots"]')
        ?.content,
    ).toBe("noindex,nofollow");
    const pages = Array.from(document.querySelectorAll("section.page"));
    expect(pages).toHaveLength(10);
    expect(
      pages.map((page) => page.querySelector("h1, h2")?.textContent?.trim()),
    ).toEqual(headings);
    pages.forEach((page, index) => {
      const footer = page.querySelector("footer")?.textContent ?? "";
      expect(footer).toContain("海野制作株式会社");
      expect(footer).toContain(`${index + 1}`);
    });
  });

  it("contains the ten estimate checks and nine reception rows", () => {
    const pages = Array.from(parseMaterial().querySelectorAll("section.page"));
    const estimate = Array.from(pages[7].querySelectorAll("tbody tr")).map(
      (row) => row.querySelector("td")?.textContent?.trim(),
    );
    expect(estimate).toEqual(estimateRows);
    const reception = Array.from(pages[8].querySelectorAll("tbody tr")).map(
      (row) => row.querySelector("td")?.textContent?.trim(),
    );
    expect(reception).toEqual(receptionRows);
  });

  it("contains the page-specific material copy", () => {
    const pages = Array.from(parseMaterial().querySelectorAll("section.page"));
    expect(pages[6].textContent).toContain(
      "この数字の条件（注意）: 成功率の数え方は製品ごとに異なり、ほかの製品にそのまま当てはまる値ではありません。",
    );
    for (const text of [
      "ソフトウェア開発19年。スタートアップから大手メーカーまで、フルスタックの開発とエンジニアリングマネージャーを担当",
      "開発組織を3名から35名に拡大し、運営費を国内採用の場合の約1/3に抑えた経験",
      "16名のフルリモートチームを、定例会議なしで運営し、マネジメントの時間を1日2.5時間程度に抑えた",
      "責任者が退いた後の製造業向けSaaSの開発組織を立て直し、技術的な負債の解消をチームで進める体制に移して、最初の課題を3週間で解消した",
      "最大20のAIエージェントが24時間並行して開発する体制を、自社で構築・運用中",
      "1時間の無料相談（オンライン）",
      "この資料の内容を、御社の案件に当てはめるとどうなるかをお話しします。相談の後に営業の電話はしません。",
    ])
      expect(pages[9].textContent).toContain(text);
  });

  it("contains a QR PNG that decodes to the booking URL", () => {
    const image = parseMaterial().querySelector<HTMLImageElement>(
      'img[src^="data:image/png;base64,"]',
    );
    expect(image?.alt).toContain("予約");
    const png = PNG.sync.read(
      Buffer.from((image?.src ?? "").split(",")[1] ?? "", "base64"),
    );
    const result = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
    expect(result?.data).toBe("https://calendar.app.google/kyuVrUq3Kqu7JhfMA");
  });

  it("ships a ten-page A4 PDF and removes every old PDF reference", async () => {
    expect(statSync(materialPdfPath).size).toBeGreaterThan(0);
    expect(
      readFileSync(materialPdfPath).subarray(0, 4).toString("latin1"),
    ).toBe("%PDF");
    const pdf = new Uint8Array(readFileSync(materialPdfPath));
    const document = await getDocumentProxy(pdf);
    expect(document.numPages).toBe(10);
    const page = await document.getPage(1);
    const viewport = page.getViewport({ scale: 1 });
    expect(Math.abs(viewport.width - 595)).toBeLessThanOrEqual(1);
    expect(Math.abs(viewport.height - 842)).toBeLessThanOrEqual(1);
    expect(() => statSync(join(assetsRoot, oldPdfName))).toThrow();
    const treeRoots = [resolve(__dirname, "../../_site"), resolve(__dirname)];
    const references: string[] = [];
    const containsOldPdfName = async (path: string): Promise<boolean> => {
      if (statSync(path).size <= 5_000_000) {
        return readFileSync(path).includes(oldPdfName);
      }
      const oldPdfNameBytes = Buffer.from(oldPdfName);
      const handle = await open(path, "r");
      const chunk = Buffer.allocUnsafe(64 * 1024);
      const remainder = Buffer.allocUnsafe(oldPdfNameBytes.length - 1);
      const combined = Buffer.allocUnsafe(
        chunk.length + oldPdfNameBytes.length,
      );
      let remainderLength = 0;
      try {
        let position = 0;
        while (true) {
          const { bytesRead } = await handle.read(
            chunk,
            0,
            chunk.length,
            position,
          );
          if (bytesRead === 0) return false;
          position += bytesRead;
          remainder.copy(combined, 0, 0, remainderLength);
          chunk.copy(combined, remainderLength, 0, bytesRead);
          const combinedLength = remainderLength + bytesRead;
          if (combined.subarray(0, combinedLength).includes(oldPdfNameBytes)) {
            return true;
          }
          remainderLength = Math.min(
            oldPdfNameBytes.length - 1,
            combinedLength,
          );
          combined.copy(
            remainder,
            0,
            combinedLength - remainderLength,
            combinedLength,
          );
        }
      } finally {
        await handle.close();
      }
    };
    const visit = async (directory: string): Promise<void> => {
      for (const name of readdirSync(directory)) {
        const path = join(directory, name);
        if (statSync(path).isDirectory()) await visit(path);
        else if (await containsOldPdfName(path)) references.push(path);
      }
    };
    for (const root of treeRoots) await visit(root);
    expect(references).toEqual([]);
  });

  it("includes the company footer and page number in extracted text on every PDF page", async () => {
    const { totalPages, text: pages } = await extractText(
      new Uint8Array(readFileSync(materialPdfPath)),
      { mergePages: false },
    );
    expect(totalPages).toBe(10);
    expect(pages).toHaveLength(10);
    pages.forEach((page, index) => {
      expect(page).toContain("海野制作株式会社");
      expect(page).toContain(`${index + 1}`);
    });
  });
});

describe("material specification coverage", () => {
  const barValueTexts = [
    "約3件",
    "約13件",
    "60〜70%",
    "ほぼ100%",
    "20秒以上",
    "2〜3秒",
    "2週間に1回",
    "2日に1回〜毎日",
  ];
  const directiveLabels = [
    "上に小さく:",
    "下に:",
    "タイトル:",
    "サブタイトル:",
    "見出し:",
    "導入文:",
    "表の下:",
    "グラフ:",
    "大きな数字:",
    "写真:",
    "名前:",
    "予約:",
    "連絡先:",
    "無料相談の枠（大きく）:",
    /経歴（\d+ 行）:/,
    /状況（\d+ 行）:/,
    /したこと（\d+ 行）:/,
    "結果:",
    /表（列: [^）]*）/,
    "この数字が出た条件（注意）:",
  ] as const;

  const sectionTagCases = [
    { page: 3, tag: "状況" },
    { page: 4, tag: "状況" },
    { page: 5, tag: "状況" },
    { page: 6, tag: "状況" },
    { page: 7, tag: "状況" },
    { page: 3, tag: "したこと" },
    { page: 4, tag: "したこと" },
    { page: 5, tag: "したこと" },
    { page: 6, tag: "したこと" },
    { page: 7, tag: "したこと" },
    { page: 3, tag: "結果" },
    { page: 4, tag: "結果" },
    { page: 5, tag: "結果" },
    { page: 6, tag: "結果" },
    { page: 7, tag: "結果" },
    { page: 3, tag: "この数字が出た条件" },
    { page: 4, tag: "この数字が出た条件" },
    { page: 5, tag: "この数字が出た条件" },
    { page: 7, tag: "この数字が出た条件" },
    { page: 6, tag: "この事例から言えること" },
    { page: 7, tag: "この事例から言えること" },
  ] as const;
  const pageNumbers = Array.from(
    { length: 10 },
    (_, pageIndex) => pageIndex + 1,
  );

  const materialSpecLinesByPage = [
    [
      "上に小さく: 発注をご検討中の企業のご担当者様へ",
      "タイトル: AIエージェントを組み込んだ受託開発の実測記録",
      "サブタイトル: 4つのプロジェクトの5つの数字と、その数字が出た条件",
      "下に: 海野制作株式会社 志方 裕美／2026年11月",
    ],
    [
      "導入文: この資料は、志方が2022年から2026年に担当した開発のうち、数字で比べられる4つのプロジェクトの5つの数字をまとめたものです。AとEは同じ製品の別の数字です。数字は、作業の記録から数えたものです。取引先の名前は、守秘のため業種で書いています。",
      "表（列: プロジェクト、変わったこと、前、後、期間と条件）",
      "プロジェクト",
      "変わったこと",
      "前",
      "後",
      "期間と条件",
      "A. AI営業支援SaaS",
      "1日に反映できた機能追加・修正の件数",
      "平均約3件",
      "平均約13件（最大50件）",
      "2025年8〜11月と2026年1〜3月の比較。AIエージェント導入の前後",
      "B. ナレッジ共有・人材育成SaaS",
      "リリースの間隔",
      "2週間に1回",
      "2日に1回〜毎日",
      "2025年4月から。エンジニア常時1.5名程度",
      "C. 米国向け教育SaaS",
      "開発の量と期間",
      "―",
      "2名・4か月で約11万行、45種類のデータ",
      "2022年11月〜2023年。うち約4.5万行は自作ツールで自動生成",
      "D. 医療分野の専門家マッチングサービス",
      "帳票PDF 1件の作成時間",
      "20秒以上",
      "2〜3秒",
      "2026年。サービスを止めずに変更",
      "E. AI営業支援SaaS（Aと同じ製品）",
      "AIエージェントの作業の成功率",
      "60〜70%",
      "ほぼ100%",
      "2024年から。モデルの月ごとの評価と切り替えを含む",
      "表の下: 各プロジェクトの詳細は 3〜7ページにあります。8ページは、開発会社の見積もりを比べるときに、この経験から確かめていただきたい点です。",
    ],
    [
      "見出し: AIエージェントで、1日に反映できる件数を約4倍にした",
      "状況（3 行）: 営業支援のAI製品を開発するスタートアップです。志方はエンジニアリングマネージャー兼リードエンジニアとして、2024年から担当しています。チームは最大16名でした。",
      "グラフ: 1日の平均反映件数 2025年8〜11月 約3件 → 2026年1〜3月 約13件",
      "したこと（4 行）:",
      "最大20のAIエージェントが、同じ製品のコードを24時間並行して開発する体制を作りました。",
      "AIへの指示は、作業の種類ごとの手順書として書きました。",
      "すべての変更は、自動の検査（書き方の検査、型の検査、画面を通した動作の検査）と確認を通ってから反映する決まりにしました。",
      "コードの構成に関するルールは、文書に書くだけにせず、自動の検査とフォルダーと名前の決まりで守られるようにしました。",
      "結果: 2025年8月から2026年3月の8か月で、1,284件の機能追加・修正を反映しました。最も多い日は50件でした。",
      "この数字が出た条件（注意）:",
      "件数は「反映された変更の数」で、1件の大きさはそろっていません。",
      "AIエージェントの運用は、志方1名が担いました。検査のルールが整っていない製品では、同じ速さは出ません。まず検査の仕組みを整える期間が必要です。",
    ],
    [
      "見出し: リリースの間隔を、2週間に1回から毎日へ",
      "状況（3 行）: ロジスティクス分野のスタートアップが提供する、ナレッジ共有・人材育成のSaaSです。エンジニアは常時1.5名程度、プロダクトマネージャー1名の小さなチームでした。志方は2025年4月から、週2〜3日の稼働で担当しています。",
      "グラフ: リリースの間隔 2週間に1回 → 2日に1回〜毎日",
      "したこと（4 行）:",
      "変更を小さく分けて、毎日本番に出せる進め方に変えました。",
      "作りかけの機能を画面に出さないまま本番に入れられる切り替えの仕組みを入れ、大量の変更がぶつからないようにしました。",
      "作業ごとに確認用の環境を自動で作り、約20の環境で動作を確かめられるようにしました。",
      "AIが書いたコードに、自動で指摘を返す仕組みを入れ、確認の負荷を下げました。",
      "結果:",
      "1日に反映できた機能追加・修正は、以前の平均1.5件から、多い日には50件になりました（Aとは別の製品です）。",
      "サービスは公開から1年足らずで、年間経常収益（ARR）約7,500万円に成長しました。営業担当者の方からは「改善が追いきれないほど早い」と言われました。",
      "この数字が出た条件（注意）:",
      "年間経常収益は事業全体の成果で、開発だけの成果ではありません。",
      "毎日のリリースには、自動テストが揃っていることが前提です。テストがない製品では、先にテストを作る期間が要ります。",
    ],
    [
      "見出し: 2名・4か月で、45種類のデータを扱うSaaSをリリース",
      "状況（2 行）: 教育系スタートアップの米国子会社が、幼児向けのプログラミング教育の製品を新しく作る案件です。志方はリードエンジニアとして、2名の体制で担当しました。",
      "大きな数字: 約11万行／うち約4.5万行は自動生成／4か月",
      "したこと（3 行）:",
      "扱うデータの種類と関係を先に厳密に決め、45種類のデータとして設計しました。",
      "決まった形のコード（データの読み書き、画面とサーバーの間の定義）は、自作の生成ツールで作りました。このツールの一部はオープンソースとして公開しています。",
      "担当者は、生成できない業務の処理だけを実装しました。",
      "結果: 4か月でリリースしました。製品は日本の親会社でも販売されています。",
      "この数字が出た条件（注意）:",
      "自動生成が効くのは、データの設計が先に固まる場合です。要件が大きく動く時期には、先に試作で確かめます。",
    ],
    [
      "見出し: 帳票PDFの作成時間を、20秒以上から2〜3秒へ",
      "状況（2 行）: 医療分野の専門家と依頼者をつなぐサービスです。志方は2026年4月から、週3日の稼働で、画面、サーバー、インフラを担当しています。",
      "グラフ: 帳票PDF 1件の作成時間 20秒以上 → 2〜3秒",
      "したこと（2 行）:",
      "帳票を作るたびに行っていたフォントの準備を、サーバーの準備段階に移しました。",
      "本番に出す前に、26件の自動テストがすべて通ることを条件にしました。",
      "結果:",
      "作成時間は約10分の1になりました。",
      "同時に作成すると60秒以上かかり、30秒のタイムアウトが発生していた問題も解消しました。",
      "変更は、サービスを止めずに行いました。",
      "この事例から言えること: この件では、帳票を作るたびにくり返していた準備の処理が遅さの原因でした。その処理を移すだけで、作り直さずに速くなりました。",
    ],
    [
      "見出し: AIエージェントの作業の成功率を、60〜70%からほぼ100%へ",
      "状況（2 行）: 3ページのAと同じ、営業支援のAI製品です。AIが自律して作業を進める機能の成功率が60〜70%で、製品として安定しませんでした。",
      "グラフ: 作業の成功率 60〜70% → ほぼ100%",
      "したこと（4 行）:",
      "データと手順の管理は、型を厳密に検査する言語（Go）で決まった処理として作り、AIに任せる処理（Python）と分けました。",
      "同時に数千件を処理する必要があったため、利用量に応じて費用が決まるサーバーの構成にしました。",
      "処理の順番待ちの仕組みが上限に達したため、順番待ちの部分を自作して上限を超えられるようにしました。",
      "AIのモデルを毎月、性能と費用で比較し、用途に合うモデルに切り替えました。",
      "結果:",
      "作業の成功率はほぼ100%になりました。",
      "サーバーの処理を低コストのサーバーに移し、使うメモリを見直して、その費用を約20%下げました。",
      "この数字が出た条件（注意）: 成功率の数え方は製品ごとに異なり、ほかの製品にそのまま当てはまる値ではありません。",
      "この事例から言えること: AIの精度の問題は、AIに任せる範囲を狭めると解ける場合があります。AIに任せる前に、決まった処理で書ける部分を切り出します。",
    ],
    [
      "見出し: 開発会社の見積もりを比べるときに確かめたい 10の点",
      "導入（1 行）: 上の5件で数字が出たか出なかったかを分けた点です。見積もりの打ち合わせで、そのまま質問としてお使いください。",
      "表（列: 確かめる点、開発会社への質問、注意が要る答え）",
      "確かめる点",
      "開発会社への質問",
      "注意が要る答え",
      "1. 作るものの範囲",
      "見積もりに含まれない機能は何ですか？",
      "「詳細は進めながら決めます」だけで、含まないものの一覧がない",
      "2. 受け入れの条件",
      "何をもって完成とし、誰がどう確かめますか？",
      "完成の条件が文書にない",
      "3. 費用の決まり方",
      "作業時間が増えたら、費用は増えますか？",
      "月の単価×月数で、完成の約束がない",
      "4. 動くものを見る時期",
      "最初に動く画面を見られるのはいつですか？",
      "最後まで動くものを見られない",
      "5. リリースの間隔",
      "本番に出す間隔はどのくらいですか？",
      "数か月に1回の一括リリースだけ",
      "6. 自動テスト",
      "自動テストはどの範囲に作り、納品物に含みますか？",
      "テストは手作業だけ、または納品物に含まない",
      "7. 担当者",
      "相談した人が、設計と開発にも関わりますか？",
      "営業の後、知らない担当者に引き継がれる",
      "8. 既存システム",
      "今のシステムを、見積もりの前に調べますか？",
      "調べずに全面作り直しの金額だけ出る",
      "9. AIの使い方",
      "AIに任せる部分と、任せない部分はどこですか？",
      "すべてAIで自動化できると言い切る",
      "10. 納品後",
      "納品後の改修は、誰がどの契約で受けますか？",
      "作った人以外が保守し、中身がわからない",
    ],
    [
      "見出し: ご依頼をお受けする条件",
      "表（列: 項目、内容）",
      "項目",
      "内容",
      "対象",
      "業務システム、Webサービス、スマートフォンアプリ、生成AIを組み込んだシステムの開発と、既存システムの作り直し",
      "規模",
      "300万円から2,000万円規模の開発を中心にお受けしています",
      "契約",
      "成果物と金額を決める請負契約です。作業時間や月数で費用が増える契約（準委任、SES）はお受けしていません",
      "金額に含むもの",
      "合意した範囲の設計、開発、テスト、リリースの作業",
      "含まないもの",
      "合意の後の追加と変更（別にお見積もり）、クラウドやAIの利用料（お客様のご契約）、納品後の保守と改修（別の契約）",
      "担当",
      "担当の志方が、相談から設計、開発、納品まで直接担当します",
      "進め方",
      "無料相談（1時間・オンライン）→ 要件の整理とお見積もり → 開発（動く画面を早い段階からお見せします）→ 納品と運用",
      "打ち合わせ",
      "オンラインの会議とメール",
      "秘密保持",
      "相談の前に秘密保持契約を結ぶこともできます",
    ],
    [
      "写真: https://github.com/HiromiShikata.png",
      "名前: 志方 裕美（しかた ひろみ）／海野制作株式会社",
      "経歴（5 行）:",
      "ソフトウェア開発19年。スタートアップから大手メーカーまで、フルスタックの開発とエンジニアリングマネージャーを担当",
      "開発組織を3名から35名に拡大し、運営費を国内採用の場合の約1/3に抑えた経験",
      "16名のフルリモートチームを、定例会議なしで運営し、マネジメントの時間を1日2.5時間程度に抑えた",
      "責任者が退いた後の製造業向けSaaSの開発組織を立て直し、技術的な負債の解消をチームで進める体制に移して、最初の課題を3週間で解消した",
      "最大20のAIエージェントが24時間並行して開発する体制を、自社で構築・運用中",
      "無料相談の枠（大きく）:",
      "見出し: 1時間の無料相談（オンライン）",
      "本文: この資料の内容を、御社の案件に当てはめるとどうなるかをお話しします。相談の後に営業の電話はしません。",
      "予約: https://calendar.app.google/kyuVrUq3Kqu7JhfMA",
      "連絡先: shikata@uminoseisaku.com",
    ],
  ] as const;

  const normaliseWhitespace = (text: string): string =>
    text.replace(/\s+/g, " ").trim();

  const stripDirectiveLabel = (line: string): string => {
    let content = line;
    for (const label of directiveLabels) {
      const pattern =
        typeof label === "string"
          ? new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*`)
          : new RegExp(`^${label.source}\\s*`);
      content = content.replace(pattern, "");
    }
    return content.trim();
  };

  it("uses the specified chart labels", () => {
    const values = Array.from(parseMaterial().querySelectorAll(".bar-value"));
    expect(values.length).toBeGreaterThanOrEqual(8);
    values.forEach((value, index) => {
      expect(barValueTexts, `bar-value at index ${index}`).toContain(
        value.textContent?.trim(),
      );
    });
  });

  it("uses the exact booking line without the QR parenthetical", () => {
    const pageText = normaliseWhitespace(
      parseMaterial().querySelectorAll("section.page")[9]?.textContent ?? "",
    );
    expect(pageText).toContain("https://calendar.app.google/kyuVrUq3Kqu7JhfMA");
    expect(pageText).not.toContain("予約:");
    expect(pageText).not.toContain("（QR コードも置く）");
  });

  it.each(
    directiveLabels.flatMap((label) =>
      Array.from({ length: 10 }, (_, pageIndex) => ({
        label,
        page: pageIndex + 1,
      })),
    ),
  )(
    "does not expose directive label $label on page $page",
    ({ label, page }) => {
      const pageText = normaliseWhitespace(
        parseMaterial().querySelectorAll("section.page")[page - 1]
          ?.textContent ?? "",
      );
      const hasLabel =
        typeof label === "string"
          ? pageText.includes(label)
          : label.test(pageText);
      expect(hasLabel).toBe(false);
    },
  );

  it.each(sectionTagCases)(
    "renders the section tag $tag exactly once on page $page",
    ({ page, tag }) => {
      const section =
        parseMaterial().querySelectorAll("section.page")[page - 1];
      const matchingLabels = Array.from(
        section?.querySelectorAll(".label") ?? [],
      ).filter((label) => {
        const labelText = normaliseWhitespace(label.textContent ?? "");
        return (
          labelText === tag ||
          labelText === `${tag}:` ||
          labelText.startsWith(`${tag}（`)
        );
      });
      expect(matchingLabels).toHaveLength(1);
    },
  );

  it.each(pageNumbers)(
    "does not repeat the result directive on page %s",
    (page) => {
      const pageText = normaliseWhitespace(
        parseMaterial().querySelectorAll("section.page")[page - 1]
          ?.textContent ?? "",
      );
      expect(pageText).not.toContain("結果: 結果:");
    },
  );

  it.each(
    materialSpecLinesByPage.flatMap((lines, pageIndex) =>
      lines.map((line) => ({ line, page: pageIndex + 1 })),
    ),
  )("includes the spec line on its page", ({ line, page }) => {
    const pages = Array.from(parseMaterial().querySelectorAll("section.page"));
    expect(normaliseWhitespace(pages[page - 1]?.textContent ?? "")).toContain(
      normaliseWhitespace(stripDirectiveLabel(line)),
    );
  });
});
