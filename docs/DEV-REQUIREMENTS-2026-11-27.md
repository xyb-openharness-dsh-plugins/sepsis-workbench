# 需求变更与日期基线（2026-11-27 · 小清源宝 SepsisPal）

- **基线日期**：2026-11-27
- **对应版本**：`0.1.0`
- **关联文档**：`docs/DEV-REQUIREMENTS.md`、`docs/SPEC.md`、`docs/CLINICAL-DATA.md`

## 本日确认的关键基线与偏离说明

1. **命名与定位冻结**：病种代码 `CX-003`，中文名称「脓毒症/严重感染风险（Sepsis）」，工作台品牌定为「小清源宝 SepsisPal」，包名 `@xyb-community/sepsis-workbench`。
2. **双红线强制置顶**：鉴于脓毒症急症救治的时间敏感性与导管相关血流感染高风险，将「SSC Hour-1 Bundle 1 小时黄金窗」与「静脉导管/输液港寒战高热禁自行强行冲管」置顶为看板首屏最高优先级常驻模块。
3. **SOFA / qSOFA 严格去裁定化**：仅采集与展示呼吸频率、收缩压、MAP、意识状态、血小板、肌酐、胆红素、SpO₂ 等客观事实，不在 UI 或数据库输出「确诊脓毒症」「器官衰竭分级」等医疗结论，严格满足 `check-wording.mjs` 与 `check-schema-words.mjs`。
4. **一图秀离散节点与双泳道约定**：动脉血乳酸、PCT、MAP、CRP、PLT、Cr、SpO₂ 走连续折线，寒战与少尿走离散圆点（`chartMode: 'dots'`）；顶部独立排布「液体复苏与升压」与「抗感染与降阶梯」双泳道，并标注双套血培养及感染源控制关键事件。
5. **临床试验快照强校验**：自 2026-11-27 起完成 `research/sepsis/` 四件套采集后，移除 `package.json` 中 `check-trial-snapshot.mjs` 的 `--if-present` 参数，将快照一致性纳入强制门禁。
6. **研究诚实声明**：本日期基线尚无真实患者访谈（0 人）与临床医生审核（0 人），已在 `docs/USER-RESEARCH.md` 与 `docs/HVT-REVIEW.md` 如实标注。
