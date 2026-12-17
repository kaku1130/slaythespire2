# Slay the Spire 2

從 [首頁](index.html) 進入各頁。切換頁面時會保留已開啟頁面的選單、搜尋與捲動位置。各頁也能獨立開啟。

- [卡牌](cards.html)
- [先古之民](ancient.html)
- [遺物](relics.html)
- [藥水](potions.html)
- [怪物總表](monsters.html)
- [事件](events.html)
- [附魔](enchantments.html)
- [更新紀錄](patch-notes.html)

## 素材目錄

`assets/`、`scripts/` 和 `data/` 依相同的九個頁面目錄分類。每頁的 CSS 與瀏覽器 JavaScript 直接放在 `assets/<頁名>/`。建置、同步和驗證工具放在 `scripts/<頁名>/`，對應的資料放在 `data/<頁名>/`。

首頁導覽順序由 `data/index/navigation.json` 定義。`data/ancient/order.json` 保存八位先古之民的遺物歸屬與順序。先古之民和一般遺物共用 `data/relics/catalog.json` 與 `data/relics/spirenet-relic-stats.json`，圖檔對照則分別放在 `data/ancient/assets.json`、`data/relics/assets.json`。

| 目錄 | 用途 |
| --- | --- |
| `assets/cards/images/<pool>/` | 依原始 Pool 分類的升級前後卡圖 |
| `assets/cards/source/` | 卡圖原始素材與版型 |
| `assets/ancient/images/<先古之民>/` | 依八位先古之民分類的遺物圖 |
| `assets/ancient/icons/` | 先古之民圖示 |
| `assets/relics/images/<pool>/` | 一般遺物，含角色專屬、共用與事件遺物 |
| `assets/potions/images/<pool>/` | 依角色與無色 Pool 分類的藥水圖，導覽圖示放在 `assets/potions/icons/` |
| `assets/monsters/images/<章節>/` | 依 Overgrowth、Underdocks、Hive、Glory 分類的怪物圖，跨章節共用圖存放於 `shared/` |

卡牌流派資料保存在 `data/cards/source/builds.json`。

## 建置與驗證

依變更範圍執行對應的建置程式。所有受影響的頁面完成後，最後執行 `node scripts/index/build-index.cjs`，將各頁內容同步至 `assets/index/index-pages.js` 並更新首頁引用。

```powershell
node scripts/cards/build-cards.cjs
node scripts/relics/build-relics.cjs
node scripts/ancient/build-ancient.cjs
node scripts/potions/build-potions.cjs
node scripts/monsters/build-monsters.cjs
node scripts/events/build-events.cjs
node scripts/enchantments/build-enchantments.cjs
node scripts/patch-notes/build-patch-notes.cjs
node scripts/index/build-index.cjs
```

執行 `node scripts/index/verify-asset-layout.cjs` 檢查本機引用、素材分類、首頁內嵌內容及各頁載入。執行 `node scripts/ancient/verify-ancient-split.cjs` 檢查桌機和手機版的先古之民與一般遺物清單。執行 `node scripts/index/verify-index.cjs` 從首頁檢查各頁。

怪物總表包含 80 張遭遇卡片與本機圖片，依 Boss、Elite、Hard、Weak 分組，排除 Event，不建立怪物詳細頁。重建使用 `data/monsters/catalog.json`；更新來源與圖片執行 `node scripts/monsters/sync-monster.cjs`，再重建總表與單一入口。驗證指令為 `node scripts/monsters/verify-monster.cjs`。

怪物繁中名稱保存於 `data/monsters/names-zh-TW.json`，來源為 `https://slaythespire2.net/zh-TW/monster` 的繁中遭遇名稱資料。執行 `node scripts/monsters/sync-monster-names.cjs` 可從已保存的來源重建名稱對照；更新來源時加上 `--refresh`。中文、英文名稱皆可搜尋。

卡牌頁使用 Wiki 說明。離線作者評語和翻譯維護工具獨立保留，使用 `node scripts/cards/sync-creator-comments.cjs --cached` 可由現有快取重建評語資料。

Jorbs 評語的繁體中文機器翻譯保存在 `data/cards/creator-comments-zh-TW.json`，英文更新後執行 `python scripts/cards/sync-comment-translations.py`。翻譯快取使用英文內容雜湊檢查更新；瀏覽網頁時不連線翻譯服務。

各頁內容中的卡牌、遺物及藥水連結由 `scripts/cards/content-links.cjs` 統一導向 Untapped 英文詳細頁，並以新分頁開啟。驗證：`node scripts/index/verify-content-links.cjs`。
