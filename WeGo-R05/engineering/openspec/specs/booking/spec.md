# Booking engineering verification R01
## Purpose
保留 R03 界面和模拟规则，不连生产，不使用真实球友资料。以可重复的规则验证、模拟场馆回执和逐位确认作为研发输入，同时使原有产品路径及安全边界不受影响。
## Requirements
### Requirement: Departure gate
系统 SHALL 仅在全员当前版本确认、当前版本有效付款、匹配同版本且未过期场馆回执时允许出发。
#### Scenario: full group waiting
- **GIVEN** 4/4 已确认与模拟付款
- **WHEN** 场馆尚未回复
- **THEN** 不可出发
### Requirement: Revision invalidation
系统 SHALL 在换人/改期后禁止旧回执和旧确认授权出发，退款后不可重新放行。
#### Scenario: changed round
- **GIVEN** 有效回执和已成局
- **WHEN** 修改本版安排
- **THEN** 旧通知失效；等待新版本确认
### Requirement: Passport
系统 SHALL 将到场、活动章、双方确认同场分开记录；无到场不可发章。
#### Scenario: verified arrival
- **GIVEN** 已核实到场
- **WHEN** 本人领取活动章
- **THEN** 只发活动章；不自动创建双方确认关系
