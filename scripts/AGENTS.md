# 頁面設計範圍

預設以電腦桌機版為設計與驗證目標，不另建獨立行動版。依使用者最新指示，Monster 頁面另維護非桌機滿寬排版、平板兩欄與手機單欄章節選單；Ancient 頁面八個遠古之民圖示在寬度足夠時排成一列，較窄時排成兩列，每列四個。各頁手機版導覽列隱藏 Game Info，僅保留六個分類圖示。

# 素材分類

`assets/` 依主頁檔名分類為 `ancient`、`cards`、`monsters`、`potions`、`relics`、`enchantments`，不再建立 `offline`、`images`、`icons` 或 `previews` 頂層資料夾。共用素材依所屬內容分類並重用；卡圖原始素材放在 `cards/source`，產生卡圖放在 `cards/images`，共用圖示放在 `cards/icons`。下載圖片使用 `asset-paths.cjs`；驗證截圖只在執行驗證時產生於對應分類的 `previews` 子資料夾。

# 頁面檔名

桌機版根目錄檔名固定為 `monsters.html`、`ancient.html`、`cards.html`、`potions.html`、`relics.html`、`enchantments.html`。產生程式與連結使用上述短檔名。

# 資料分類

`data/` 與 `assets/` 目錄名稱一致，包含 `index`、`cards`、`ancient`、`relics`、`potions`、`monsters`、`events`、`enchantments` 和 `patch-notes`。分類清單為 `catalog.json`，來源快照放在各分類的 `source/`。素材對照由 `scripts/index/data-assets.cjs` 統一讀寫。

# 程式分類與執行

`scripts/` 與 `assets/` 使用相同的頁面目錄。各頁入口為 `node scripts/<頁名>/build-<頁名>.cjs`。共用導覽與素材對照工具放在 `index/`，共用目錄建置工具為 `relics/build-catalogs.cjs`。各目錄透過相對路徑重用共用程式，不複製。程式的工作目錄統一解析至專案根目錄。

# 桌機主頁 CSS

每個桌機主頁只載入自己的 assets/<頁名>/<頁名>.css。產生程式依原本的套用順序將該頁的樣式合併至這個檔案。調整單一頁面時，請修改該頁的產生程式或專用樣式來源，並同步更新該頁 CSS。只有各頁都要改動時才調整共用樣式。

# 清理範圍

目前維護上述六個主頁。Ancient 主頁取代角色頁面，不再產生 characters.html；Ancient 僅顯示 Ancient 遺物，遺物頁僅顯示 Shop、Event、Starter。遠古之民圖示放在 `assets/ancient/icons/`，排序資料放在 `data/ancient/order.json`。清理素材前應同時檢查頁面引用與產生程式依賴。

# Enchantments 頁面

使用 `enchantments.html`，程式、資料與素材分別位於 `scripts/enchantments/`、`data/enchantments/`、`assets/enchantments/`。搜尋列與卡片排版共用藥水頁面實作；保留來源的 icon、名稱、效果與 Found in，導覽圖示使用 Soul's Power。

# Events 頁面

依使用者指示新增 `events.html`，產生入口為 `node scripts/events/build-events.cjs`，資料同步使用 `node scripts/events/sync-events.cjs`。資料放在 `data/events/`，頁面樣式與互動放在 `assets/events/`。Events 導覽位於 Monster 右側，重用 `assets/relics/icons/categories/event.png`，不再放在 Game Info；Enchantments 保留於 Game Info。Events 顯示 SpireNet 五個角色的事件、各階段選項及可重複事件分布，以角色選單切換。重建所有受影響頁面後執行 `node scripts/index/build-index.cjs`，並從首頁驗證桌機及手機寬度。

Events 角色選單只顯示 icon，與共用搜尋列置頂；不顯示章節、類型、排序控制。事件內容使用單欄，以整頁捲動，不另設內容捲動框。來源文字在建置時透過 `scripts/events/vendor/opencc-cn2t.cjs`（OpenCC.js 1.0.5，MIT 授權附於同目錄）轉為台灣繁體，原始資料仍保留來源文字。

Events 搜尋列排在角色圖示上方，事件依第一幕、第二幕、第三幕、全幕共享順序排列，各幕內依事件英文名稱 A–Z 排序。Monster 與 Events 的搜尋焦點框線使用內縮樣式，避免被置頂容器裁切。

Monster 怪物卡片在所有寬度維持單欄，中英文名稱並排在同一列。

卡牌統計移除商店欄，升級欄佔原商店與升級兩欄寬度，顯示 SpireNet 火堆 SMITH 排行的被敲次數與在場敲牌率（例：`526(74.0%)`），點擊被敲次數可依次數排序。

卡牌選單包含六角色、無色與其他；點選角色只顯示該角色卡牌，無色獨立篩選，其他包含 Ancient、Event、Curse、Quest、Status、Token。無色統計同時顯示六個角色圖示與可負擔購買率（整數百分比），tooltip 顯示購買次數/上架次數，例如永恆鎧甲 Ironclad 為 74%、89/171。A1～A3 不強調最高值。

卡牌選單八個 icon 等寬，選單可用寬度足夠時同列；不足時六個角色在第一列，無色與其他在第二列，第二列按鈕與第一列等寬。

卡片下方不顯示 New in beta、Beta changes 標籤。選取無色或其他時，列表與放大預覽皆隱藏 Synergy Cards。

Synergy Cards 標題加上角色英文名稱，例如 Ironclad Synergy Cards，列表與放大預覽皆同步。中文卡名有別名時顯示「別名(新名稱)」，無別名時維持新名稱。

卡片列表的中文名稱有別名時只顯示別名，放大預覽仍用「別名(新名稱)」。列表排列為名稱、圖片、能量／類型／稀有度、統計表；圖片緊接中文名稱下方。無色統計表的六個角色圖示可依各角色購買率排序。

卡牌預設先依稀有度、再依英文名稱 A–Z 排序，Ancient 排在最後；其他分類中的 Ancient 區塊也放在最後，事件卡不再依角色來源優先排序。

切換卡牌分類（六角色、無色、其他）時，一律取消先前的統計欄位排序，回復稀有度、英文名稱的預設順序。

Synergy Cards 的 tooltip 卡圖使用卡片列表的實際卡圖尺寸，列表與放大預覽一致；僅在視窗空間不足時等比例縮小。

Synergy Cards 依區塊實際可用寬度切換欄數：內容寬度達 960px 時雙欄，不足時單欄；列表與放大預覽各自判斷。

手機導覽列顯示 Ancient、Cards、Relics、Potions 四個圖示與 Game Info；Monster、Events 移至 Game Info。手機橫向同樣套用，桌機維持原本六個分類圖示，Game Info 不重複顯示 Monster、Events。
