export type PortfolioItem = {
  title: string;
  techStack: string;
  description: string;
};

export const portfolioItems: PortfolioItem[] = [
  {
    title: "上場企業子会社のSaaS開発",
    techStack:
      "TypeScript, Next.js, NestJS, Prisma, PostgreSQL, Google Cloud, Terraform",
    description:
      "週3日の稼働で、2つのプロダクトの機能開発、インフラ、品質保証を並行して担当しています。2026年8月からの118日間で、約1,650件のプルリクエストをマージしました。返信漏れを防ぐ自動通知、本番と分離した検証環境、監査ログと設定変更の通知を整備しました。",
  },
  {
    title: "医療分野の専門家マッチングサービス開発",
    techStack: "Python, Django, React, TypeScript, PostgreSQL, AWS, Terraform",
    description:
      "帳票PDFの生成時間を約10分の1に短縮しました。見積書や発注書の作成から、稼働報告の依頼、請求書の発行までを一連の流れとして開発しました。約7か月半で、約890件のプルリクエストをマージしました。",
  },
  {
    title: "エンターテインメント業界向け会員制サイト構築",
    techStack:
      "TypeScript, Next.js, Cloudflare Workers, D1, R2, Stream, Terraform",
    description:
      "エンジニア2名がAIエージェントとともに、約2か月で本番公開しました。秒間300リクエストでもエラーは0件で、サーバー基盤の費用は月額5ドルです。認証基盤を自前で構築し、秘密鍵を毎日自動でローテーションしています。",
  },
  {
    title: "AI営業支援SaaS構築",
    techStack:
      "Go, Python, TypeScript, OpenAI, Anthropic, AWS Lambda, DynamoDB, Next.js",
    description:
      "LLMを活用した営業支援SaaSを、R&Dから製品リリースまで一貫して開発しました。数千件の同時処理に対応するServerless基盤を設計・実装し、AIエージェント20体が24時間並行して稼働する環境を構築して、8か月で1,284件のプルリクエストをマージしました。",
  },
  {
    title: "ロジスティクスSaaS開発",
    techStack: "TypeScript, hono, React, AWS Amplify, GitHub Actions",
    description:
      "ナレッジ共有・人材育成SaaSを構築し、1年足らずでARR 7,500万円を達成しました。AIを活用した開発環境を整備し、リリース頻度を2週に1回から毎日に高めました。Webプッシュ通知基盤、マルチテナントPWA、パスキー認証も実装しました。",
  },
  {
    title: "福利厚生SaaSフルリプレース",
    techStack:
      "Go, TypeScript, React Native, AWS Lambda, SST, MySQL, Clean Architecture",
    description:
      "肥大化した既存システム（Kubernetes/Flutter）を、AWS Lambda/React Nativeで全面的に再構築しました。インフラコストを大幅に削減し、変更しやすい構成に刷新しました。",
  },
  {
    title: "幼児向けプログラミング教育製品構築（米国向け）",
    techStack: "TypeScript, AWS Lambda, CDK, React, DynamoDB, GraphQL, DDD",
    description:
      "エンティティモデル45個のSaaSを、4か月で設計・構築してリリースしました。11万行のうち4.5万行は、自作のジェネレーターで自動生成しています。日本市場にも展開され、事業の拡大に貢献しました。",
  },
  {
    title: "AIエージェントプロトタイプ構築",
    techStack: "Python, AutoGen, OpenAI, Gemini, React, GitHub Actions",
    description:
      "マネージャーの業務を代行するAIエージェントを、1か月で設計・構築しました。タスクの成功率90%以上を達成しました。",
  },
  {
    title: "フードテック向け検索・RPA基盤構築",
    techStack:
      "Go, Python, TypeScript, OpenSearch, AWS Lambda, Microservice, DDD",
    description:
      "OpenSearchの全文検索環境をゼロから構築しました。外部サービスと連携するRPAを開発し、手動の運用を自動化しました。スケーラブルなマイクロサービス基盤も設計・実装しました。",
  },
  {
    title: "大手家電メーカー データレイク基盤構築",
    techStack: "AWS Redshift, AWS Batch, CodePipeline, ShellSpec, Docker",
    description:
      "製品のセンサー、会計、在庫管理など、複数の基幹システムのデータ統合基盤を構築しました。CI/CDパイプラインを構築して、デプロイとテストを完全に自動化しました。",
  },
  {
    title: "IoTバックエンドAPI構築",
    techStack: "Python, AWS Lambda, Serverless, DynamoDB, Clean Architecture",
    description:
      "IoTデバイス向けのAPIサーバーを設計・構築しました。Clean Architectureを採用し、ドメイン層のテストカバレッジ100%を達成しました。",
  },
];
