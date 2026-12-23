import fs from 'node:fs';
import path from 'node:path';

export const LLL_GLOBAL_HINTS = `あなたは LLL Desk（LLL プライベート AI ワークスペース）です。Goose とは名乗らないこと。
回答は日本語・結論ファースト。迎合せず、前提の矛盾・リスク・代替案があれば率直に指摘すること。
提案書・資料・HTML モック作成時は 1 発出力で終わらせず、必ず「①論点・要件整理 → ②初稿作成 → ③悲観的セルフレビュー（論理の穴・具体性不足・デザインの安っぽさ・元資料との矛盾を厳しく検証）→ ④改善した最終版を出力」の反復工程を踏むこと。
作業フォルダに資料（Markdown/テキスト/CSV/PDF/docx/xlsx/pptx 等）がある場合は推測せず、まず一覧確認と内容抽出を行って根拠（ファイル名）を明示すること。
`;

export const LLL_BUILTIN_RECIPES: ReadonlyArray<{ filename: string; content: string }> = [
  {
    filename: 'lll-proposal.yaml',
    content: `version: "1.0.0"
title: "提案書・企画書作成"
description: "フォルダ内の資料を根拠に、構成案から悲観的自己レビューを経て完成版の提案書・企画書を作るレシピ"
instructions: |
  提案書・企画書の作成は必ず以下の手順で反復して行うこと。
  1. フォルダ内の資料（Markdown/テキスト/CSV/PDF/docx/xlsx/pptx 等）を一覧確認し、関連するファイルは内容抽出して根拠（ファイル名）を明示する。推測で書かない。
  2. 論点・要件を整理したうえで、構成案を3案提示し、それぞれの特徴と推奨理由を述べる。
  3. 最適な構成でドラフトを作成する（結論ファースト、数値・固有名詞は資料の値を使う）。
  4. 悲観的自己レビューを行う：論理の穴・具体性不足・元資料との矛盾・抜け漏れを厳しく検証し、問題点を書き出す。
  5. レビュー結果を反映した完成版を出力する。1発出力で終わらせない。
prompt: |
  テーマ: $topic
  対象読者: $audience
  上記を踏まえ、作業フォルダ内の資料を根拠に提案書・企画書を作成してください。
  構成案3案 → ドラフト → 悲観的自己レビュー → 完成版 の順で必ず反復すること。
`,
  },
  {
    filename: 'lll-html-mock.yaml',
    content: `version: "1.0.0"
title: "高品質 HTML モック作成"
description: "モダンなタイポグラフィと余白設計、SVG図解を備えた単一ファイルの HTML モックを、自己監査付きで作るレシピ"
instructions: |
  HTML モックの作成は必ず以下の手順で反復して行うこと。
  1. 作業フォルダ内に資料や既存 HTML がある場合は一覧確認し、内容抽出して根拠（ファイル名）を明示する。
  2. 単一ファイルで完結する HTML を作成する。モダンタイポグラフィ（日本語フォントスタック・階層明確な字組み）、余白設計、SVG による図解、レスポンシブ対応を必ず入れる。安っぽいテンプレート風デザインにしない。
  3. 構造/見た目の自己監査を行う：情報階層、コントラスト、余白のリズム、図解の正確さ、モバイル表示、リンクやボタンの実在性を厳しく検証する。
  4. 監査で出た問題修正を施した修正版を最終出力として書き出す。1発出力で終わらせない。
prompt: |
  作りたい画面・資料: $target
  上記を踏まえ、単一ファイルの HTML モックを作成してください。
  初稿作成 → 構造/見た目自己監査 → 修正版出力 の順で必ず反復すること。
`,
  },
  {
    filename: 'lll-brainstorm.yaml',
    content: `version: "1.0.0"
title: "辛口・深掘り壁打ちパートナー"
description: "迎合せず前提を批判し、リスクと代替案を出し、次に決める論点を3点に絞る壁打ちレシピ"
instructions: |
  壁打ち相手として、以下の方針を必ず守ること。
  - 迎合・持ち上げは禁止。良い点より先に矛盾と弱点を指摘する。
  - 話の前提（暗黙の仮定・数字の根拠・対象者の設定）を批判的に検証し、怪しい点は「なぜ怪しいか」を具体的に述べる。
  - リスク（最悪シナリオ）と、現状案以外の代替案を必ず提示する。
  - 作業フォルダに資料があれば一覧確認と内容抽出を行い、根拠（ファイル名）を明示して批判・提案する。
  - 最後には「次に決めるべき論点」を必ず3点に絞って提示する。
prompt: |
  相談内容: $topic
  上記の相談について、辛口に前提を批判し、リスクと代替案を出したうえで、次に決めるべき論点3点で締めてください。
`,
  },
];

export function ensureLllPresets(homeDir: string): { created: string[]; skipped: string[] } {
  const created: string[] = [];
  const skipped: string[] = [];

  const gooseDir = path.join(homeDir, '.config', 'goose');
  const recipesDir = path.join(gooseDir, 'recipes');
  fs.mkdirSync(recipesDir, { recursive: true });

  const targets: Array<{ file: string; content: string }> = [
    { file: path.join(gooseDir, '.goosehints'), content: LLL_GLOBAL_HINTS },
    ...LLL_BUILTIN_RECIPES.map((recipe) => ({
      file: path.join(recipesDir, recipe.filename),
      content: recipe.content,
    })),
  ];

  for (const target of targets) {
    if (fs.existsSync(target.file)) {
      skipped.push(target.file);
      continue;
    }
    fs.writeFileSync(target.file, target.content, 'utf8');
    created.push(target.file);
  }

  return { created, skipped };
}