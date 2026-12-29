# AdAegis v0.1.0

Ad + Aegis（守護の盾）。
Chrome / Edge 用の Manifest V3 拡張機能の開発試作版です。

## 画面（合成テスト）

![AdAegisの保護状態・手動ルールの設定画面](docs/popup-preview.png)

GitHub Actions Chromium run 52539100196 で拡張機能を実際に読み込んで撮影した画面。テスト専用の ads.example.test を登録した状態、対象外の拡張ページを表示。

## 内容
- 手選定の広告・トラッキング関連16ドメインの第三者通信を遮断する静的ルール
- 全体の ON / OFF、サイトごとの除外、手動ドメインルール、ローカル設定保存
- 外部API、外部サーバー、分析、閲覧履歴の保存、ログイン不要
- 暫定の独自シールドアイコンと日本語ポップアップ

実行ルールは Chrome/Edge の declarativeNetRequest に渡します。広告枠をCSSで消す機能、同一サイト内から配信される広告、動画配信サービスの広告、フィルタリスト自動更新には未対応です。すべての広告を阻止するものではありません。

## 試験方法（実ブラウザ確認が必要）
1. ZIPを解凍し、Chromeなら chrome://extensions 、Edgeなら edge://extensions を開きます。
2. 開発者モードで「パッケージ化されていない拡張機能を読み込む」を選択。
3. 解凍した `extension` フォルダー（manifest.json が存在するフォルダー）を指定。
4. まずテスト専用プロファイルで動作を確認してください。既存の広告ブロッカーは干渉することがあるので検証時は別プロファイルを使用。
5. ツールバーから開き、ブロックのON/OFF、除外、手動ブロックを確認。設定変更後はページを再読み込みする。
6. 不要な場合は拡張機能の管理画面から無効化または削除。

### 権限
- declarativeNetRequest: 広告通信をルールに基づき遮断。通信内容を独自インターセプトしない。
- storage: ON/OFF、除外・手動ブロックのローカル保存。
- activeTab: ツールバー操作時に現在のタブURLから対象ドメインを取得。
- 全ページへのコンテンツスクリプト、閲覧履歴権限、認証情報へのアクセス、外部通信はなし。

除外は登録したドメインと配下のサブドメインが対象。設定項目を削除すると再びブロック対象になります。自動化用ブラウザとは別プロファイルで検証し、既存自動化に影響を与えないこと。

## 検証結果
- 2026-12-29 Node.js 単体・模擬APIテスト: 8/8 成功
- JS構文、manifestと16ルール、PNGアイコン存在確認: 成功
- GitHub Actions の Chromium合成E2E（run 52538556374）: 成功。ローカル合成広告の通信遮断、サイト除外、全体ON/OFF、設定復元、権限確認。実Chrome/Edgeのユーザー端末、実サイトの広告、サイト互換性は検証未完了。
- 未インストール、未公開。拡張機能ストア登録やブラウザ設定変更はしていません。

開発テスト: `npm test`（Node.js、追加依存不要）。
E2E: Playwright 1.62.1 および対応する Chromium を用意して `npm run test:browser`。必要に応じ `CHROMIUM_PATH` をテスト用の Chromium 実行ファイルに指定。ループバックの合成Webサイトを使用。

## 次工程
正式アイコン、Chrome/Edge別の実機試験・スクリーンショット、既存自動化との非干渉、フィルタリストの構文/ライセンス確認・誤遮断の回帰テスト、必要な場合の広告枠非表示機能。広告・トラッキングの識別は通信先だけで一律に判断できないため、許可リストと戻せる設定を維持する。

## 参考
- [Chrome Declarative Net Request](https://developer.chrome.com/docs/extensions/reference/api/declarativeNetRequest)
- [Microsoft Edge Manifest V3](https://learn.microsoft.com/en-us/microsoft-edge/extensions/developer-guide/migrate-your-extension-from-manifest-v2-to-v3)
- [EasyList](https://github.com/easylist/easylist) は将来候補（現版にはその内容をコピーしていない）。取り込み時は変換対応とGPL/CC BY-SA等の条件確認が必要。
