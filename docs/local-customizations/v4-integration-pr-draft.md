# BBB 4.0 ローカルカスタマイズ統合

## 概要

BBB 4.0向けのポップアップ・発表者ノート、レーザーポインター、PPTXアニメーション展開に、フォント変更、PPTXテキスト補正、ピンチズーム制限、外部動画の録画JSON拡張を統合する。

投稿先は `hiroshisuga/bigbluebutton`、ベースは `v4.0.x-release`。利用者のローカルカスタマイズをまとめたPRであり、サーバーへのデプロイは行っていない。

- ベース（2026-12-01、v4.0.5追従後）: `8db93df9771f1e3db4d39e67bcc37a0b98cbf925`
- 作業ブランチ: `integrate-v4-local-prs-20261004`
- カスタムtldrawは利用者が別途用意し、反映済みとして扱う。本統合ではtldrawやその依存バージョンを変更しない。
- #300（複数カメラ利用時のプレビュー維持）は利用者の指示により除外。v4.0への移植は別スレッド・別PRで行う。

## 統合元

| PR | 内容 | 取り込み元コミット |
|---|---|---|
| [#299](https://github.com/hiroshisuga/bigbluebutton/pull/299) | ポップアップ、次スライド表示、発表者ノート | `036cea338bf67f56e5bb7adaea5d746425569376` |
| [#304](https://github.com/hiroshisuga/bigbluebutton/pull/304) | レーザーポインター | `ed243083636d683f394a4beec0d1e9d72d91ccbd` |
| [#303](https://github.com/hiroshisuga/bigbluebutton/pull/303) | v4.0のPPTXアニメーション展開UI・変換 | `28bcb6821d549e0f6a31056259ef92af8308458e` |
| [#318](https://github.com/hiroshisuga/bigbluebutton/pull/318) | v4.0のPPTX文字・箇条書き・自動サイズ補正 | `48a5ecd33a01e9cc0fb5a5b32025662e1ba9b116` |
| [#250](https://github.com/hiroshisuga/bigbluebutton/pull/250) | ホワイトボードの日本語・欧文フォント | `2800e401b78db3d59fd0c34897041c00bc1cc58a` |
| [#308](https://github.com/hiroshisuga/bigbluebutton/pull/308) | 外部動画の録画JSON拡張 | `915101088a627b927521c1473d2da8b0db34a1e3` |
| [upstream #25671](https://github.com/bigbluebutton/bigbluebutton/pull/25671) | タッチ操作判定とピンチズーム範囲制限の移植元 | `94f4170a2b81a3ff5989341713d691635108431c` |

PPTXアニメーション展開は#303、テキスト補正は#318をv4.0用の統合元とする。#261・#267・#269はv3.0用の移植元履歴として扱う。フォントと外部動画録画は表のコミットの固有差分を移植した。

## 競合の解消方針と統合内容

### ポップアップとレーザー

`whiteboard/component.jsx`のprops・ref・補助関数を併合し、両機能を保持した。

`useCursor`の第3引数を奪い合っていた競合は、`whiteboardRef`と`getLaserType`を別々の引数として渡す形で解消した。ポップアップのownerDocument/defaultViewに属するrequestAnimationFrame/cancelAnimationFrameを保持し、通常の送信とアンマウント時の保留座標送信の両方に`laserType`を含めた。

当初は#304で不足していた`isTouchZoomRef`の定義・イベント接続とズーム範囲制限を#25671から導入した。今回のベース追従では、これらを現在の`v4.0.x-release`の実装に揃えた。BBB側で2本指のパン・ピンチズームを処理し、300msの終了待機と、`initialZoomRef`を優先する範囲制限を保持する。レーザー側の1本指操作・ピンチ後の抑制、およびポップアップ対応は維持する。実機での1本指操作、2本指パン・ズーム、2本指から1本指への移行は別途確認が必要。

### アップロードUIとノート

#303のv4.0 media-sharing用UIを使用し、#299のノートアップロード・既存PPTXからの抽出操作、サービス関数、翻訳項目を保持した。v3.0の旧presentation-uploader UIは移植しない。

### PPTX変換

アニメーション展開は#303、テキスト補正は#318を使用する。両者をつなぐ変換フックはこの統合PRで管理する。

処理順序は、元PPTX → 選択時のみアニメーション展開 → テキスト補正 → 同じLibreOffice文書からPDF出力。展開しないPPTXもテキスト補正の対象となる。元PPTXは保持する。

補正用Pythonスクリプト、コンテナー内runner、PPTX用sudoersは#318と一致する。展開スクリプトは#303と一致し、展開の上限超過を示す終了コードと専用エラー通知も保持する。

PPTXの補正・PDF変換コンテナーは2 GiB、それ以外の通常変換は1 GiBとする。PPTX用sudoersも2 GiBの起動引数に合わせる。

インストール・パッケージ生成処理には展開と補正の両方のファイルを含める。v4.0のNoble向け`python3-lxml`依存関係は#303から保持した。

ノート抽出は#299の処理を使用する。展開マーカーがある場合は保存された展開済みPPTXを読み、非表示スライドを除外して番号を振る。展開済みファイルがない場合、番号の異なる元PPTXへ自動的に戻らずエラーにする。

### その他

フォントのバイナリ資産とアイコンも含めて#250を移植した。外部動画録画は#254のXML生成から#308のJSON拡張へ置き換えた。#308の固有差分のみを各releaseのコードに適用し、developブランチ全体は取り込んでいない。

## 検証結果

- 変更されたJS/JSX/TS/TSX 35ファイルをBabelで構文解析した。
- Python 3ファイル、Shell 7ファイル、英語・日本語JSON 2ファイルの構文を確認した。
- `git -c core.whitespace=cr-at-eol diff --check`を実行した。既存のCRLFを維持する。
- #300の対象ディレクトリ`video-preview`がベースと同一であることを確認した。
- 実際のPython処理で、1クリックの入口アニメーションを持つスライド、非表示スライド、通常スライドからなる3枚のPPTXを4枚へ展開できた。
- 上記PPTXの表示対象ノートが、展開前は2枚分、展開後は3枚分となり、展開された2ページに同じノートが対応した。
- 展開後のPPTXにXML前処理を適用でき、末尾空白が処理され、スライド数と元PPTXが保持された。
- アニメーションなしのPPTXは枚数が維持された。展開マーカーあり・展開ファイルなしの場合は想定どおり失敗した。
- 統合した`useCursor`を小さなフック用ハーネスで実行し、ポップアップ側RAFの使用、座標更新の集約、レーザー種別送信、cleanup時のキャンセルと送信を確認した。
- レーザー種別のクライアントmutation、GraphQL action、Scalaイベント、Goストリーム、GraphQLスキーマの接続をコード上で確認した。

これらはフルビルドや実機試験の代わりではない。この環境ではDocker・LibreOffice/UNO、Ruby、Go、Scalaのビルド環境、およびBBB会議サーバーが利用できないため、PDFの見た目、録画処理、ブラウザー内の同期を含む実機動作は未検証。カスタムtldrawを含むHTML5本体のビルドも未実施。

## デプロイと実機確認

[デプロイ・実機確認手順](v4-integration-deployment.md)を参照。
