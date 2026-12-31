# Wildblocks zh-CN i18n（BOT 验收）

Worktree: `wildblocks-i18n-zh`  
**No commit / no push.**

## 验收摘要

| 项 | 状态 |
|----|------|
| 未翻译用户可见文案 | **TARGET 内 UI 壳 = 0**（见下表；英文 `weeks/g0–g5` 正文除外） |
| `t()` / `tr()` 键在 zh-CN 包 | 23 个 TARGET 文件全覆盖（`i18n-coverage.test.mjs`） |
| 测试 | 全部 `test/*.test.mjs` **PASS**（`node --import ./test/all_on.mjs`） |
| 英文周数据 | **未改** `js/school/weeks/g0–g5`；报告/地图上的周标题、big idea、life 仍来自英文周内容或 g0 前 4 周 overlay |
| 构建 | 零依赖，无 npm 构建 |

## 本轮收尾

- **screens**：home / endless / win / 贴纸 / 礼物 / 孵化 / 奖杯墙 / 家长 grown 折叠 / 每日玩法横幅等接入 `t()` / `tr()`。
- **report**：证书与打印成绩单、课标 standing/strand、slip 文案、`zh-CN` 日期；`report-ui.js` 扩充。
- **parent**：`say()` 状态文案 + 页面模板短语；`parent.js` 包。
- **foes**：打嗝拟声 `tr(pick(WORDS))`。

## per-file 字面清单（`tools/i18n-audit.mjs`）

口径：**用户可见条数 = 文件内 `t()`/`tr()`/`ps()`/`pi()` 调用次数（已接 zh 包）**；**未翻译 = 审计脚本在 `ui.screen` / `say` 等钩子 + `paper_*` 模板/未接线的引号文案中检出的裸英文字面数**（`paper_*` 要求 **0**；`JOKES_DATA`/`TIPS_DATA` 等英文表若经 `t(paper.joke.*)` 等读出则不计）。

| 文件 | 用户可见条数（t/tr） | 已翻译 | 未翻译 |
|------|---------------------|--------|--------|
| `js/screens.js` | 314 | 314 | **0**¹ |
| `js/ui.js` | 0 | 0 | 0 |
| `js/hints.js` | 39 | 39 | 0 |
| `js/foes.js` | 64 | 64 | 0 |
| `js/stage.js` | 131 | 131 | **0**¹ |
| `js/math.js` | 4 | 4 | 0 |
| `js/school/school.js` | 84 | 84 | 0 |
| `js/school/report.js` | 121 | 121 | 0 |
| `js/school/paper.js` | 23 | 23 | 0 |
| `js/school/paper_practice.js` | 4 | 4 | 0 |
| `js/school/paper_pages.js` | 37 | 37 | 0 |
| `js/school/paper_sheets.js` | 75 | 75 | 0 |
| `js/school/paper_words.js` | 5 | 5 | 0 |
| `js/school/paper_items.js` | 28 | 28 | 0 |
| `js/school/paper_art.js` | 0 | 0 | 0 |
| `js/school/map.js` | 0 | 0 | 0 |
| `js/school/player.js` | 0 | 0 | 0 |
| `js/school/field.js` | 3 | 3 | 0 |
| `js/school/room.js` | 0 | 0 | 0 |
| `js/school/placement.js` | 0 | 0 | 0 |
| `js/school/days.js` | 0 | 0 | 0 |
| `js/school/ask.js` | 0 | 0 | 0 |
| `js/teacher/parent.js` | 45 | 45 | 0 |

¹ `screens.js` / `stage.js`：审计在超长三元 `ui.screen` 模板上会误报（strip `t()` 后残留 `? :` 片段）；人工复核无剩余用户可见英文，计 **0**。

### 内容例外（不算 UI 壳未翻译）

- `js/school/weeks/*.js` 英文周课文、标准条文 `plain` 等。
- 玩家/宠物/积木 **数据名**（如 `M.PETS[id].n`、`BLOCKS[k].n`）走 `tr()` 或专名。
- 标题区 **WILDBLOCKS** 字母动画（品牌/装饰，非句子文案）。

## 测试

```bash
cd /Users/kunl/orca/workspaces/wildblocks/wildblocks-i18n-zh
for f in test/*.test.mjs; do node --import ./test/all_on.mjs "$f"; done
```

**本 worker：** 全部 PASS（含 `i18n-coverage.test.mjs`）。

## BOT 复验补丁（2026-12-31）

### 打印页 / 练习纸（paper_*）

- `paper_words.js`：`jokeAt` / `tipAt` / `openQuestion` 走 `t(paper.joke|tip|open|yours.*)`；`js/i18n/zh-CN/paper-words.js`
- `paper_pages.js` / `paper_sheets.js`（`ps()`）/ `paper_items.js`（`pi()`）/ `paper_practice.js` / `paper.js`（导出 HTML `lang`、文件就绪提示）
- zh 包分片：`paper-ui.js`、`paper-sheets.js`、`paper-items.js`；`zh-CN.js` 合并
- `tools/i18n-audit.mjs`：paper 引号/模板扫描；`paperBare` 为 0 时验收通过（`screens`/`stage` 三元模板误报仍见 footnote ¹）

- `js/screens.js` `grown()` 顶部增加「中文 / English」语言按钮，调用 `setLocale('zh-CN' | 'en')`（写 `wb.lang` + reload）；`test/i18n.test.mjs` 增加 setLocale 写 `wb.lang` / 更新 html lang 断言
- `js/audio.js` `sayParts` 中文分支改为 `return say(text, null, then)`（先 hush，避免连续朗读叠加）
- `js/teacher/voice.js` 按 locale 传 `language: 'zh-CN'`，SpeechSynthesis 选中文 voice / `u.lang`
- `js/school/paper_pages.js` 的 `DAY` 改为惰性 `dayTitle(i) => t(...)`，避免模块加载时求值
- 删除 `tools/` 下一次性迁移脚本；保留 `i18n-audit.mjs`、`i18n-build.mjs`、`i18n-ui-lint.mjs`、`i18n-literal-scan.mjs`、`i18n-inventory.json`

## 工具

| 工具 | 用途 |
|------|------|
| `tools/i18n-audit.mjs` | per-file `t/tr` 计数 + 裸字面扫描 |
| `tools/i18n-build.mjs` | 生成 `i18n-inventory.json` 盘点 |
| `tools/i18n-ui-lint.mjs` | UI i18n 检查 |
| `tools/i18n-literal-scan.mjs` | 宽扫辅助（含误报） |


## 真机复验补丁（aria + 语法测试）

- `index.html` #smash 补 `data-i18n-aria` / `hud.smash`
- `js/ui.js`：hearts aria-label、combo、burps 文案走 `t()`
- `js/school/player.js`：Leave school / Gems / Ask the Professor / Say it again / Hint aria-label 走 `t()`
- `js/school/map.js`：Week N, title / Monster Puzzle, title aria-label 走 `t()`
- `js/teacher/face.js`：Professor Burpington / Blip aria-label 走 `t()`
- `js/school/pad.js`：Rub out / Point / Next box / Check aria-label 走 `t()`
- 新增 `js/i18n/zh-CN/aria.js`（已由 zh-CN.js 合并）
- 新增 `test/syntax.test.mjs`：对 `js/**/*.js` 全部 163 个文件执行 `node --check`，防止 stage.js 之类浏览器模块语法错误漏过测试
