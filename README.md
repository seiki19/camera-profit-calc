# 📷 カメラ仕入れ 利益計算 PWA

🌐 **公開URL**: https://seiki19.github.io/camera-profit-calc/

カメラ仕入れの店頭でスマホからサクッと利益を試算するためのアプリ。
`利益計算.xlsx` の計算式をそのまま移植し、eBay / eBay UK / ヤフオク / メルカリの4プラットフォーム同時計算に対応。

## 機能

- 仕入価格と各プラットフォームの売値を入れると、リアルタイムで利益・利益率を表示
- 最高利益のプラットフォームを 👑 マークでハイライト
- 為替レート・各種手数料・送料は設定画面から編集可能（端末に保存）
- 計算結果を履歴に保存／後から見返し可能
- PWA対応（ホーム画面に追加してオフライン利用可）

## 使い方（スマホで利用するには）

### 方法A: ローカルでサーバを立てる

PWAはローカルファイル直開きでは登録できないため、簡易サーバを起動して同一Wi-Fi上のスマホからアクセスする。

```powershell
cd C:\Users\meteo\Claudeアプリ\利益計算
python -m http.server 8000
```

PCのIPアドレス（例: `192.168.1.10`）をスマホで `http://192.168.1.10:8000/` 形式で開く。

### 方法B: 無料ホスティングにデプロイ

- **Vercel / Netlify / GitHub Pages** などに丸ごとアップロード
- 公開URLをスマホで開く
- Chrome（Android）→ メニュー → **「ホーム画面に追加」**
- Safari（iOS）→ 共有ボタン → **「ホーム画面に追加」**

一度アクセスすれば Service Worker がキャッシュするので、以降はオフラインでも起動できる。

## 計算ロジック（Excel完全再現）

```
eBay (USD):
  gross = sellUSD + ebayUsShipRate
  payPal = gross * 0.20 + 0.30
  yen   = (gross - payPal) * (usdRate * 0.98)
  listing = (sellUSD * 0.10 + 17.69) * usdRate
  利益   = yen - cost - 4297 - listing

eBay UK (GBP):
  payPal = sellGBP * 0.19 + 0.30
  yen   = (sellGBP - payPal) * (gbpRate * 0.975)
  利益   = yen - cost - 4297

ヤフオク (JPY):
  利益 = (sellJPY + 960) - sellJPY*0.10 - cost - 630

メルカリ (JPY):
  利益 = sellJPY - sellJPY*0.10 - cost - 630
```

検証済み（Excel と完全一致）:

| 入力 | eBay | eBay UK | ヤフオク | メルカリ |
|---|---|---|---|---|
| 仕入10,900 / $1500 / £135.99 / ¥48,000 / ¥37,000 | **147,765円** | **6,224円** | **32,630円** | **21,770円** |

## ファイル構成

```
利益計算/
├── 利益計算.xlsx        参照元のExcelファイル
├── index.html           メイン画面
├── settings.html        設定画面
├── history.html         履歴画面
├── manifest.json        PWAマニフェスト
├── sw.js                Service Worker（オフライン対応）
├── css/style.css        スタイル（ダーク/ライト両対応）
├── js/
│   ├── profit.js        計算ロジック
│   ├── storage.js       localStorage管理
│   ├── main.js          メイン画面の制御
│   ├── settings.js      設定画面の制御
│   └── history.js       履歴画面の制御
└── icons/
    ├── icon-192.png
    └── icon-512.png
```

## カスタマイズ

設定画面で以下を編集可能（localStorage に保存）:

- 為替レート（USD/GBP → JPY）
- 送料（ヤフオク・メルカリ／eBay国際／eBay US送料レート）
- eBay/eBay UK の PayPal 料率・固定費・出品手数料率・為替手数料率
- ヤフオク・メルカリの手数料率、ヤフオク加算
