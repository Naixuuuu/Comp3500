# 05 — Data model: bilingual reading edition
# 05 — 数据模型：中英对照阅读版

**Authoritative document** | **权威文档**: `docs/05-data-model.md` (36.7 KB, English).
This file is a **thematic digest**, not a section-for-section edition: it covers the records, the absences, the ordering properties and the limits, and it omits the full column-level definitions, the index list and the traceability section. It is a bilingual digest; where it and the authoritative document differ, the authoritative document governs.
本文件是双语摘要；若与权威文档不一致，以权威文档为准。

---

## 1. The records
## 一、记录

| Record | 记录 | Holds | 内容 |
|---|---|---|---|
| **voting_form** | **投票表单** | The form's reference, name, opening instant and closing instant. | 表单引用、名称、开始时刻、结束时刻。 |
| **option** | **选项** | One option of a voting form, in presentation order. | 某表单的一个选项，按呈现顺序。 |
| **account** | **账户** | A voter's account: a name and **exactly one** phone number. | 投票人账户：姓名与**恰好一个**手机号。 |
| **recorded_ballot** | **已记录选票** | The form reference, the option reference and a **random ballot nonce**. Nothing else. | 表单引用、选项引用、**一个随机选票 nonce**。别无其他。 |
| **account_right** (the `FR-36` record) | **投票权记录**（`FR-36`） | One row means this account has cast a ballot on this form. **No ballot reference, no time, no option.** | 一行表示该账户在本表单投过票。**没有选票引用、没有时间、没有选项。** |
| **administrator_identity** | **管理员身份** | A fixed singleton row holding only a salted credential verifier. | 固定单行，只存加盐凭证校验值。 |
| **sign_in** | **登录记录** | The opaque sign-in reference, the subject kind and reference, the state, and for a started voter sign-in the code digest and the delivery state. | 不透明登录引用、主体种类与引用、状态；对已开始的投票人登录还有验证码摘要与投递状态。 |
| **audit_event** | **审计事件** | The events the requirements name: code generation, delivery failure, re-issue. | 需求点名的三类事件：生成验证码、投递失败、重发。 |

---

## 2. What the schema deliberately does not store
## 二、schema 故意不存什么

| Not stored | 不存 | Why |
|---|---|---|
| any account value on a recorded ballot | 选票上的任何账户值 | `FR-35`: a recorded ballot must carry nothing that identifies, or can be turned into, the account. |
| any ballot reference on the `FR-36` record | 投票权记录上的任何选票引用 | `FR-36`: the who-voted record must not show which ballot an account cast. |
| time, sequence, counter or transaction identifier on either privacy-sensitive record | 两条隐私敏感记录上的时间、序号、计数器或事务标识 | Any of these is an **order value**, and `NFR-2` forbids correlation by order or timing. |
| an implicit row identifier on the two privacy-critical records | 两条隐私关键记录上的隐式行标识 | An ordinary SQLite table carries an implicit `rowid`, which is insertion order. **`recorded_ballot` and `account_right` are declared `WITHOUT ROWID`**; the other six tables are ordinary tables and hold no cast order. |
| a telephone number anywhere except the account record | 除账户记录外任何位置的电话号码 | `FR-32`: the only personal data held is a name and one phone number. |
| a stored phase, a stored count, or a stored "has voted" display value | 存储的阶段、存储的计数、存储的"已投票"显示值 | Phase is derived from the clock; counts are made from records; a displayed "has voted" state would be customer-visible capability nobody required. |
| a cast audit event | 投票的审计事件 | An audit row for a cast would order it relative to other casts. |

| 不存 | 为什么 |
|---|---|
| 选票上的任何账户值 | `FR-35`：已记录选票不得携带任何能识别账户、或能推导出账户的值。 |
| 投票权记录上的任何选票引用 | `FR-36`：谁投过票的记录不得显示他投了哪张票。 |
| 两条隐私敏感记录上的时间、序号、计数器或事务标识 | 这些都是**顺序值**，而 `NFR-2` 禁止通过顺序或时间关联。 |
| 任何表上的隐式行标识 | 普通 SQLite 表带隐式 `rowid`，那就是插入顺序。**所有表都声明为 `WITHOUT ROWID`。** |
| 除账户记录外任何位置的电话号码 | `FR-32`：持有的个人数据只有姓名和一个手机号。 |
| 存储的阶段、存储的计数、存储的"已投票"显示值 | 阶段由时钟导出；计数由记录算出；显示"已投票"是没人要求过的客户可见能力。 |
| 投票的审计事件 | 一条投票审计行会把它相对其他投票排序。 |

---

## 3. The ordering and timing properties `NFR-2` depends on
## 三、`NFR-2` 依赖的顺序与时间属性

| Property | 属性 | How it is achieved | 如何实现 |
|---|---|---|---|
| A recorded ballot carries **no value** that pairs it with an account | 选票**不携带**任何能把它与账户配对的值 | The record holds only form, option and a random nonce. | 记录只含表单、选项、随机 nonce。 |
| A recorded ballot carries **no order value** | 选票**不携带顺序值** | No time, no sequence, no counter, no transaction identifier, and `WITHOUT ROWID` so the engine adds no implicit ordinal. | 无时间、无序号、无计数器、无事务标识，且 `WITHOUT ROWID` 使引擎不加隐式序号。 |
| **Storage order is key order, not write order** | **存储顺序是键序，不是写入序** | The table's physical order follows the primary key — form plus random nonce — which is unrelated to when the row was inserted. | 表的物理顺序跟随主键 —— 表单加随机 nonce —— 与插入时刻无关。 |
| **The write itself is one transaction** | **写入本身是一个事务** | `BEGIN IMMEDIATE`; the ballot insert and the `FR-36` insert commit together. | `BEGIN IMMEDIATE`；选票插入与 `FR-36` 插入一起提交。 |

### The limit that follows, stated rather than hidden
### 随之而来的限制 —— 说出来而不是藏起来

| | English | 中文 |
|---|---|---|
| **`T-2`** | The properties above hold **for the defined records and the defined inspection surface**. They do **not** cover **raw database-file internals**: page allocation, the rollback journal during a transaction, or file metadata could still reveal that a ballot row and a who-voted row were written together. `TST-36` cannot see outside its inspection surface, and the data model does not pretend otherwise. | 上述属性**只对已定义的记录与已定义的检查面对成立**。它们**不覆盖原始数据库文件内部**：页分配、事务期间的 rollback 日志、或文件元数据**仍可能显示某张选票行与某条投票权行一起写入**。`TST-36` 看不到它检查面之外，数据模型也不假装能看到。 |
| **Consequence** | This is a **machine-level** gap, not a record-level one. It is a disclosed limitation with `ADR-004`'s reversal condition; **the Customer must accept it or the storage representation changes.** | 这是**机器层**空隙，不是记录层。它是已披露的限制，`ADR-004` 载有翻盘条件；**客户必须接受它，否则存储表示要改。** |

---

## 4. Invariants the schema itself enforces
## 四、schema 自身强制的不变量

| Invariant | 不变量 |
|---|---|
| One account per phone number | 一手机号一账户（唯一约束） |
| At most one ballot per account per voting form | 每账户每表单最多一张选票（`FR-36` 记录的主键 + 唯一约束） |
| A ballot can only name an option of its own form | 选票只能指向本表单的选项（复合外键） |
| A form holding ballots cannot be deleted | 持有选票的表单不能删除（`ON DELETE RESTRICT`） |
| The privacy-sensitive records are append-only | 隐私敏感记录只许追加（触发器阻挡 `UPDATE` / `DELETE`） |
| A sign-in record's shape depends on its subject and state | 登录记录的形状取决于主体与状态（多态 `CHECK`） |
| A voter sign-in code is stored only as a digest | 投票人验证码只以摘要形式存储（由 `sign_in` 的形状约束保证） |

---

## 5. Transaction and permanence rules
## 五、事务与持久性规则

| Rule | 规则 |
|---|---|
| One transaction per **writing** operation; no writing operation writes across two transactions. | 每操作一个事务；没有操作跨两个事务写入。 |
| `BEGIN IMMEDIATE` takes the write lock before the first read, so the second attempt's insert is rejected by the unique constraint rather than by a read that could race. **There is no pre-read** (`ADR-003`). | `BEGIN IMMEDIATE` 在第一次读之前取得写锁，因此两个尝试不能同时观察到"尚未投票"。 |
| A clean stop and start preserves every committed record; there is no reset and no backup in the delivered code. Migration is governed by the data model's own change rule, which forbids adding a value or an order channel. | 干净停止与重启保留每条已提交记录；交付代码中没有重置、没有迁移步骤、没有备份。 |
| The phase is never stored; it is derived from the clock at the moment of the decision. | 阶段从不被存储；它在决定的瞬间由时钟导出。 |
