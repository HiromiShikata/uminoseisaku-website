import{n as e}from"./rolldown-runtime-Dxh6kD9_.js";import{t}from"./jsx-runtime-DclU3Yl9.js";var n,r;function i(){return(i=e((()=>{n=t(),r=({sectionTitle:e,subtitle:t,items:r})=>(0,n.jsxs)(`section`,{id:`portfolio`,style:{padding:`6rem 2rem`,backgroundColor:`#f8f9fa`},children:[(0,n.jsx)(`style`,{children:`
        .portfolio-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
          gap: 2rem;
        }
        .portfolio-card {
          background: #fff;
          border-radius: 12px;
          box-shadow: 0 2px 20px rgba(0,0,0,0.06);
          border-top: 3px solid #a0c4ff;
          padding: 2rem;
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }
        .portfolio-title {
          font-size: 1.1rem;
          font-weight: 700;
          color: #1a1a2e;
          margin: 0;
        }
        .portfolio-tech-stack {
          font-size: 0.8rem;
          color: #4a6fa5;
          font-family: monospace;
          margin: 0;
          line-height: 1.5;
        }
        .portfolio-description {
          font-size: 0.95rem;
          color: #555;
          line-height: 1.7;
          margin: 0;
        }
      `}),(0,n.jsxs)(`div`,{style:{maxWidth:`1100px`,margin:`0 auto`},children:[(0,n.jsx)(`h2`,{style:{textAlign:`center`,fontSize:`clamp(1.8rem, 4vw, 2.8rem)`,fontWeight:700,color:`#1a1a2e`,marginBottom:`1rem`,letterSpacing:`-0.01em`},children:e}),(0,n.jsx)(`p`,{style:{textAlign:`center`,color:`#555`,fontSize:`1rem`,lineHeight:1.7,marginBottom:`4rem`},children:t}),(0,n.jsx)(`div`,{className:`portfolio-grid`,children:r.map(e=>(0,n.jsxs)(`div`,{className:`portfolio-card`,children:[(0,n.jsx)(`h3`,{className:`portfolio-title`,children:e.title}),(0,n.jsx)(`p`,{className:`portfolio-tech-stack`,children:e.techStack}),(0,n.jsx)(`p`,{className:`portfolio-description`,children:e.description})]},e.title))})]})]})})))()}var a;function o(){return(o=e((()=>{a=[{title:`上場企業子会社のSaaS開発`,techStack:`TypeScript, Next.js, NestJS, Prisma, PostgreSQL, Google Cloud, Terraform`,description:`週3日の稼働で、2つのプロダクトの機能開発、インフラ、品質保証を並行して担当しています。2026年8月からの118日間で、約1,650件のプルリクエストをマージしました。返信漏れを防ぐ自動通知、本番と分離した検証環境、監査ログと設定変更の通知を整備しました。`},{title:`医療分野の専門家マッチングサービス開発`,techStack:`Python, Django, React, TypeScript, PostgreSQL, AWS, Terraform`,description:`帳票PDFの生成時間を約10分の1に短縮しました。見積書や発注書の作成から、稼働報告の依頼、請求書の発行までを一連の流れとして開発しました。約7か月半で、約890件のプルリクエストをマージしました。`},{title:`エンターテインメント業界向け会員制サイト構築`,techStack:`TypeScript, Next.js, Cloudflare Workers, D1, R2, Stream, Terraform`,description:`エンジニア2名がAIエージェントとともに、約2か月で本番公開しました。秒間300リクエストでもエラーは0件で、サーバー基盤の費用は月額5ドルです。認証基盤を自前で構築し、秘密鍵を毎日自動でローテーションしています。`},{title:`AI営業支援SaaS構築`,techStack:`Go, Python, TypeScript, OpenAI, Anthropic, AWS Lambda, DynamoDB, Next.js`,description:`LLMを活用した営業支援SaaSを、R&Dから製品リリースまで一貫して開発しました。数千件の同時処理に対応するServerless基盤を設計・実装し、AIエージェント20体が24時間並行して稼働する環境を構築して、8か月で1,284件のプルリクエストをマージしました。`},{title:`ロジスティクスSaaS開発`,techStack:`TypeScript, hono, React, AWS Amplify, GitHub Actions`,description:`ナレッジ共有・人材育成SaaSを構築し、1年足らずでARR 7,500万円を達成しました。AIを活用した開発環境を整備し、リリース頻度を2週に1回から毎日に高めました。Webプッシュ通知基盤、マルチテナントPWA、パスキー認証も実装しました。`},{title:`福利厚生SaaSフルリプレース`,techStack:`Go, TypeScript, React Native, AWS Lambda, SST, MySQL, Clean Architecture`,description:`肥大化した既存システム（Kubernetes/Flutter）を、AWS Lambda/React Nativeで全面的に再構築しました。インフラコストを大幅に削減し、変更しやすい構成に刷新しました。`},{title:`幼児向けプログラミング教育製品構築（米国向け）`,techStack:`TypeScript, AWS Lambda, CDK, React, DynamoDB, GraphQL, DDD`,description:`エンティティモデル45個のSaaSを、4か月で設計・構築してリリースしました。11万行のうち4.5万行は、自作のジェネレーターで自動生成しています。日本市場にも展開され、事業の拡大に貢献しました。`},{title:`AIエージェントプロトタイプ構築`,techStack:`Python, AutoGen, OpenAI, Gemini, React, GitHub Actions`,description:`マネージャーの業務を代行するAIエージェントを、1か月で設計・構築しました。タスクの成功率90%以上を達成しました。`},{title:`フードテック向け検索・RPA基盤構築`,techStack:`Go, Python, TypeScript, OpenSearch, AWS Lambda, Microservice, DDD`,description:`OpenSearchの全文検索環境をゼロから構築しました。外部サービスと連携するRPAを開発し、手動の運用を自動化しました。スケーラブルなマイクロサービス基盤も設計・実装しました。`},{title:`大手家電メーカー データレイク基盤構築`,techStack:`AWS Redshift, AWS Batch, CodePipeline, ShellSpec, Docker`,description:`製品のセンサー、会計、在庫管理など、複数の基幹システムのデータ統合基盤を構築しました。CI/CDパイプラインを構築して、デプロイとテストを完全に自動化しました。`},{title:`IoTバックエンドAPI構築`,techStack:`Python, AWS Lambda, Serverless, DynamoDB, Clean Architecture`,description:`IoTデバイス向けのAPIサーバーを設計・構築しました。Clean Architectureを採用し、ドメイン層のテストカバレッジ100%を達成しました。`}]})))()}var s,c,l;function u(){return(u=e((()=>{i(),o(),s={title:`Components/PortfolioSection`,component:r,parameters:{layout:`fullscreen`}},c={args:{sectionTitle:`Portfolio`,subtitle:`発注者が「この会社に頼めば完成品が返ってくる」と判断できる実績をご紹介します。`,items:a}},l=[`Default`]})))()}u();export{c as Default,l as __namedExportsOrder,s as default};