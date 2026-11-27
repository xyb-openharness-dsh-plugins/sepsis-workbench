# 开发计划与里程碑（DEV-PLAN.md · 小清源宝 SepsisPal）

- **病种**：脓毒症/严重感染风险（Sepsis · CX-003）
- **基线日期**：2026-11-27
- **分工协同**：`analyst-a2`（M1+M4）→ `builder-a2`（M2+M3+M5+M6）→ `auditor-a2`（M7 只读审计）

## 阶段拆解

| 阶段 | 目标 | 核心产物 | 验收门禁 |
|---|---|---|---|
| **M1** | 医学调研与需求基线 | 13 份 M1 文档 + `README.md` 疾病概要四段 + `docs/signoffs/G1-自动签认.md` | HVT B 级阻塞 = 0，双红线与去裁定边界冻结 |
| **M4** | 2026 临床试验快照 | `scripts/fetch-sepsis-trials-2026.mjs`、`research/sepsis/` 四件套（`manifest.json` / `trials-2026.jsonl` / `sepsis_trials_2026.sqlite` / `README.md`） | `node scripts/check-trial-snapshot.mjs .`（无 `--if-present`）PASS |
| **M3** | 17 表 SQLite 数据模型 | `schema/0001_initial.sql`、`schema/schema.sql`、`schema/freeze-contract.md`、`lib/db.mjs`、`lib/identity.js`、`docs/signoffs/G3-自动签认.md` | 零 `diagnosis`/`risk_level`/`eligible` 判读列，SHA-256 冻结 |
| **M2** | 两栏 HTML 原型与视觉打磨 | `public/` 两栏布局、7 指标 3D 翻转卡、一图秀（`padR >= 168` + 离散 `dots` + 独立泳道）、疾病概要整页四段、双合成档案（`sepsis-a`/`sepsis-b`） | `check-frontend-syntax` + `check-css-classes`（未定义类 ≤ 2）+ 390px 零溢出 |
| **M5** | DSH 双形态与 MinerU 全栈 | `dsh/index.js`、`src/client.js`（14 项 AI 面板契约）、MinerU 六部件（0600 落盘/32MB 413 守卫/候选与冲突）、`test/*.test.mjs` | `npm run build:version && npm run build && npm run check && npm run audit`（0 fail） |
| **M6** | 探针与高清截图墙 | `scripts/probe-sepsis-m2.mjs`、`probe-disease-primer.mjs`、`docs/shots/01~04.png` | 8/8 路由 + 10/10 概要探针 + 肉眼审阅 4 张高清截图 |
| **M7** | 独立只读审计 | 复跑全量门禁、肉眼审图、零残留/零禁词核验 | `[audit-pass]` |

## 关键技术约束

1. **双门禁前置**：`package.json` 的 `check` 脚本首两项固定为 `node scripts/check-frontend-syntax.mjs . && node scripts/check-css-classes.mjs .`。
2. **零前任词条残留**：100% 重写业务与数据文件，确保 `check-derivative-leftovers.mjs` 与 `check-placeholder-free.mjs` 为 0 命中。
3. **3D 翻转与一图秀视觉质量**：`.flip-front` / `.flip-back` 必须显式设置 `backface-visibility: hidden`；一图秀右留白 `padR >= 168`，寒战/少尿走离散圆点模式，开关泳道不影响曲线坐标。
