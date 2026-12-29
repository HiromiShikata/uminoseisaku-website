# 譲渡案件のご案内ページ

`/private/ma/` のページは、すべての案件で共通に使う1つのページです。案件情報と相手企業名はURLのパラメーターで渡します。新しい案件は `d` の値を作ってURLをお送りするだけで済み、ファイルの追加やデプロイは要りません。

以前の `/ma/` は `/private/ma/` へ転送します。`/private/` 以下のHTMLにはビルド時に `noindex` が付き、PDF、Word、Excel、PowerPoint、zipファイルが置かれている場合はビルドが失敗します。

## URL の形

```
https://uminoseisaku.com/private/ma/?d={d の値}&c={c の値}
```

| パラメーター | 内容                                                                                |
| ------------ | ----------------------------------------------------------------------------------- |
| `d`          | 案件の情報の JSON を UTF-8 のバイト列にし、base64url で符号化した値                 |
| `c`          | 相手企業名を UTF-8 のバイト列にし、base64url で符号化した値                         |
| `a`          | 選択肢の番号（1〜4）。ページの選択肢ボタンが付けるため、お送りする URL には付けない |

base64url は、base64 の `+` を `-` に、`/` を `_` に置き換え、末尾の `=` を付けない形式です。

## `d` の作り方

1. 案件の情報を次の形の JSON にします。
   - `id` は案件を識別する空でない文字列です。
   - `lines` は1行以上の配列で、各行は `[項目名, 内容]` の2つの文字列です。
1. Node.js で次のように符号化します。

```js
const value = { id: "t0001", lines: [["所在地と規模", "検証用の値"]] };
const d = Buffer.from(JSON.stringify(value), "utf8").toString("base64url");
```

この例の `d` の値は次のとおりです。

```
eyJpZCI6InQwMDAxIiwibGluZXMiOltbIuaJgOWcqOWcsOOBqOimj-aooSIsIuaknOiovOeUqOOBruWApCJdXX0
```

ページでは、見出し「譲渡案件のご案内」の直後に、各行が「{項目名}：{内容}」として1行ずつ表示されます。項目名と内容は文字としてそのまま表示され、HTMLとして解釈されることはありません。

## `c` の作り方

相手企業名の文字列をそのまま符号化します。

```js
const c = Buffer.from("動作検証", "utf8").toString("base64url");
```

この例の `c` の値は `5YuV5L2c5qSc6Ki8` です。

## URL の例

上の2つの値を使った URL は次のとおりです。

```
https://uminoseisaku.com/private/ma/?d=eyJpZCI6InQwMDAxIiwibGluZXMiOltbIuaJgOWcqOWcsOOBqOimj-aooSIsIuaknOiovOeUqOOBruWApCJdXX0&c=5YuV5L2c5qSc6Ki8
```

## `d` が無いときや読み取れないとき

`d` が無いとき、base64url や JSON として読み取れないとき、または上の形に合わないときは、案内文と問い合わせ先だけを表示します。案件の情報は HTML・CSS・JS のどのファイルにも書きません。
