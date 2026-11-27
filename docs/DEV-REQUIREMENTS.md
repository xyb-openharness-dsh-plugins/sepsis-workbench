# 强约束开发需求清单（DEV-REQUIREMENTS.md · 小清源宝 SepsisPal）

每条强约束均须可被自动化脚本、单测或高清实渲截图验证。

| 编号 | 类别 | 强约束内容 | 验证方式 |
|---|---|---|---|
| **R01** | 医学红线 | 看板首屏常驻双红线：① SSC Hour-1 Bundle 1 小时黄金窗 5 项动作核对；② 静脉导管/输液港寒战高热严禁自行强行冲管 | `docs/shots/01-dashboard-overview.png` 肉眼审阅 + `probe-sepsis-m2.mjs` |
| **R02** | 去裁定边界 | qSOFA / SOFA 仅采集与展示客观事实要素；全库零 `diagnosis`/`risk_level`/`eligible`/`severity` 等判读列；患者可见文案零诊断/分级/用药建议断言 | `check-schema-words.mjs` + `check-wording.mjs` |
| **R03** | 核心指标与3D翻转 | 7 项连续指标（动脉血乳酸、PCT、MAP、CRP、PLT、Cr、SpO₂）支持 3D 翻转指标卡，`.flip-front`/`.flip-back` 显式 `backface-visibility: hidden`，翻转截图等待 ≥750ms | `docs/shots/02-metrics-cards-flip.png` 肉眼审阅 |
| **R04** | 一图秀趋势 | 右留白 `padR >= 168` 且末端数值标签无截断；寒战、少尿使用离散点模式（`chartMode: 'dots'`）；液体复苏与抗感染降阶梯泳道顶部错行独立排布，开关泳道不改 `path[d]` 坐标 | `docs/shots/03-timeline-chart.png` 肉眼审阅 + 探针坐标断言 |
| **R05** | 临床试验快照 | 产出 `research/sepsis/` 四件套（`manifest.json`、`trials-2026.jsonl`、`sepsis_trials_2026.sqlite`、`README.md`），去掉 `check-trial-snapshot.mjs` 的 `--if-present`；健康志愿者/预防性疫苗试验硬性排除 `pct: 0, tier: '硬性条件不满足'` | `check-trial-snapshot.mjs` + `check-trial-chain.mjs` + `check-trial-matching.mjs` |
| **R06** | 疾病概要与链接 | `README.md` 与前端疾病概要整页均含四段小标题（定义、医学资料规范和指南情况、目前治疗全景概要、发展趋势），来源均为 SSC/JAMA/IDSA/PubMed 官方可核实链接 | `check-primer-links.mjs` + `probe-disease-primer.mjs` |
| **R07** | 安全与隐私 | 本地 SQLite 数据目录合法隔离，MinerU 上传附件 0600 落盘、32MB 413 守卫、候选抽取与冲突审阅闭环完整 | `check-data-dir.mjs` + `test/*.test.mjs` |
| **R08** | 家族一致性与双门禁 | `package.json` `check` 首两项为 `check-frontend-syntax.mjs` 与 `check-css-classes.mjs`（未定义 CSS 类 ≤ 2）；移动端 390px 零横向溢出；`npm run audit` 0 失败 | `npm run check && npm run audit` + `docs/shots/04-mobile-390.png` |
