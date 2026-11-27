# Schema 冻结契约（小清源宝 SepsisPal · 脓毒症/严重感染风险 Sepsis · CX-003）

- 冻结迁移文件：`schema/0001_initial.sql`
- 全量镜像文件：`schema/schema.sql`
- SHA-256：`7b041001424434a318277cb4551248f9bf12628e4ffdb596ad551a0f88596cb0`
- 冻结日期：`2026-11-27`

## 不可变契约

1. `0001_initial.sql` 冻结后禁止原地修改，后续变更只能新增 `0002_*.sql` 增量迁移。
2. `schema/schema.sql` 必须与 `schema/0001_initial.sql` 保持逐字节一致。
3. 全库 17 张表严禁出现任何判读类、风险分层推算类、抗感染决策推算类或入选资格类列名（零 `diagnosis` / `risk_level` / `eligible`）；qSOFA/SOFA 客观要素、SSC Hour-1 Bundle 1小时黄金窗与静脉导管/输液港寒战高热禁自行强行冲管双红线仅原话照录与客观测量。
4. 所有私密敏感表均带 `is_private` 字段（`feelings_logs` 缺省为 `1`），看板摘要 / 复诊导出 / AI 对话上下文三出口共享 `lib/privacy.mjs` 强制隔离。
