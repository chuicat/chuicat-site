# ChuiCat 隨貓隨影 (`chuicat.com`) — 純靜態版

由 Muse 匯出嘅單檔 HTML（5.7 MB）整理並優化成專為 **Cloudflare Pages** 設計嘅純靜態 HTML / CSS / JS 網站。

## 檔案結構

```text
chuicat-site/
├── index.html          # 主頁（約 10 KB，語意化 HTML5 + Open Graph 分享預覽）
├── styles.css          # 獨立樣式表（保留招牌黃黑視覺、深淺色模式與響應式設計）
├── script.js           # 原生 JS（海報燈箱上下張切換、鍵盤操作、複製域名、導覽列高亮）
├── 404.html            # Cloudflare Pages 自動 404 頁面
├── _headers            # Cloudflare Pages 靜態快取與安全標頭
└── assets/             # 去重複並壓縮嘅 WebP + JPG/PNG 圖片、Favicon 及 OG 封面
```

## 部署到 Cloudflare Pages

### 方法一：直接拖放上傳（最快）
1. 登入 Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Upload assets**。
2. 直接將整個 `chuicat-site/` 資料夾（或壓縮成 ZIP）拖上去即可上線。

### 方法二：連結 GitHub（推薦，日後改字推上去即自動更新）
1. 將 `chuicat-site/` 入面嘅檔案推送到你嘅 GitHub repo（例如 `chuicat/chuicat-site`）。
2. 喺 Cloudflare Pages 選擇 **Connect to Git** → 揀該 repo。
3. **Framework preset** 揀 `None`，**Build command** 留空，**Build output directory** 填 `/`（如放在子資料夾則填該資料夾名稱）。
4. 部署後喺 **Custom domains** 綁定 `chuicat.com` 及 `www.chuicat.com`。

## 日後更新小貼士
- **更換遊戲連結**：如果日後兩個小遊戲都搬埋上 Cloudflare，直接改 `index.html` 入面 `#games` 區塊嘅兩個 `<a href="...">` 連結即可。
- **新增海報**：將新圖片放入 `assets/`，並喺 `index.html` 嘅 `.gallery` 區塊複製一組 `<figure class="poster">...</figure>`，`script.js` 會自動支援燈箱放大同上下張切換。
