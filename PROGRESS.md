# 项目进度看板（PROGRESS.md · 小清源宝 SepsisPal）

- **项目代号**：`CX-003` · 脓毒症/严重感染风险（Sepsis）
- **工作台品牌**：小清源宝 SepsisPal（`@xyb-community/sepsis-workbench`）
- **当前版本**：`0.1.0`
- **更新日期**：2026-11-27

## 里程碑状态

| 里程碑 | 名称 | 状态 | 产物与签认 |
|---|---|---|---|
| M0 | 仓库初始化与脚手架接入 | ✅ 已完成 | `package.json`、`project.config.json`、`dsh/` 基础骨架 |
| M1 | 医学调研、边界定义与需求基线 | ✅ 已完成（G1 自动签认） | 13 份文档齐全、`README.md` 疾病概要四段齐全、`docs/signoffs/G1-自动签认.md` |
| M2 | 两栏 HTML 交互原型与视觉验收 | ⏳ 待 @builder-a2 推进 | 双合成档案（`sepsis-a` 输液港相关脓毒症急性急诊期、`sepsis-b` 感染源控制后降阶梯恢复期） |
| M3 | 17 表 SQLite 数据模型与冻结契约 | ⏳ 待 @builder-a2 推进 | `schema/0001_initial.sql`、`schema/schema.sql`、`schema/freeze-contract.md` |
| M4 | 2026 临床试验快照采集与强校验 | ✅ 已完成 | `scripts/fetch-sepsis-trials-2026.mjs`、`research/sepsis/` 四件套、`check-trial-snapshot.mjs` 去 `--if-present` |
| M5 | DSH 双形态全栈、MinerU 六部件与门禁 | ⏳ 待 @builder-a2 推进 | `dsh/`、`src/client.js`、`test/*.test.mjs`、`npm run check && npm run audit` |
| M6 | Playwright 探针与高清视觉截图墙 | ⏳ 待 @builder-a2 推进 | `docs/shots/01~04.png`、视觉肉眼验收 |
| M7 | 独立只读审计与交付收口 | ⏳ 待 @auditor-a2 推进 | `[audit-pass]` 报告 |

## 当前交接事项（analyst-a2 → builder-a2）

1. M1 全部 13 份文档及 `README.md` `## 疾病概要` 四段小标题已落盘，医学主线与双红线冻结。
2. M4 `research/sepsis/` 四件套已采集生成并通过 `node scripts/check-trial-snapshot.mjs .` 强制校验。
3. 诚实状态：真实患者访谈 = 0 人，临床医生审核 = 0 人，已在 `docs/USER-RESEARCH.md` 与 `docs/HVT-REVIEW.md` 明确标注。
