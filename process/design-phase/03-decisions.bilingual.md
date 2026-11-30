# Decisions: bilingual reading edition — twelve records
# 决策记录：中英对照阅读版 —— 十二份

**Authoritative documents** | **权威文档**: `decisions/ADR-001.md` … `ADR-012.md` (142 KB, English).
This file is a **thematic digest**, not a section-for-section edition: per record it gives the question, the chosen option and the rejected alternatives, and it omits the decision matrices, the named trade-offs, the accepted risks and the reversal conditions, which exist only in the English originals. Each record contains the full context, the alternatives at depth, a weighted decision matrix, a trade-off, an
accepted risk and a checkable reversal condition. This file gives, for each record, **the question, the chosen
option, the alternatives rejected and why**. The English governs.
每份记录都含完整背景、有深度的备选、加权决策矩阵、权衡、接受的代价与可检验的翻盘条件。本文件对每份只给**问题、
选定方案、被否备选及理由**。以英文为准。

**Twelve of twelve carry both a rejected alternative and a checkable reversal condition**, checked by reading the twelve records against that rule.
**十二份全部载有被否备选与可检验翻盘条件**，核对方法是逐份对照该规则阅读十二份记录。

---

## ADR-001 — Which separation should the system use?
## ADR-001 —— 系统应采用哪种分离方式？

| | English | 中文 |
|---|---|---|
| **Chosen** | **Layered MVC with an Express edge** — eight parts with a one-way dependency rule: HTTP edge, views, identity, application services, domain, persistence, ports/adapters, composition root. | **带 Express 边缘的分层 MVC** —— 八个部分，单向依赖规则：HTTP 边缘、视图、身份、应用服务、领域、持久化、端口/适配器、组合根。 |
| **Rejected A1** | Classic active-record MVC — controllers calling model classes that own their own persistence. Lost because it has **no layer owning a cross-record transaction** and **no layer owning the refusal order**, which is where `FR-19` and the observable precedence live. It would hold each requirement locally and the whole only by convention. | 经典 active-record MVC —— 控制器调用拥有自身持久化的模型类。之所以落选，是因为它**没有拥有跨记录事务的层**，也**没有拥有拒绝顺序的层**，而 `FR-19` 与可观察的优先级恰恰住在那里。它会局部地满足每条需求，整体只靠约定维持。 |
| **Rejected A2** | Business rules as an Express middleware pipeline — registration order would become the refusal order, the transaction would span `next()` boundaries, response writing would scatter. | 业务规则做成 Express 中间件流水线 —— 注册顺序会变成拒绝顺序，事务要跨 `next()` 边界，响应写出会散落。 |

---

## ADR-002 — Where is the requester's sign-in state resolved?
## ADR-002 —— 请求者的登录态在哪里解析？

| | English | 中文 |
|---|---|---|
| **Chosen** | **One declared identity part, one shared first-code mapping, a start-of-operation snapshot.** Every operation resolves the requester once at its start; a shared policy maps that state to the first refusal code; the snapshot binds the operation, so a concurrent sign-in replacement affects only future operations. | **一个声明的身份部分、一份共享的首个拒绝码映射、一次操作开始的快照。** 每个操作在开始时解析请求者一次；共享策略把该状态映射为第一个拒绝码；快照绑定该操作，因此并发的登录替换只影响之后的操作。 |
| **Rejected B1 / B2 / B3** | Each service resolving the session itself; the edge resolving and passing the subject down; a single global resolver without a declared part. Rejected because **where an operation leads with entitlement, that first refusal condition is acceptance-tested and must have exactly one owner**. | 各服务自行解析会话；边缘解析后把主体往下传；一个没有声明部分的全局解析器。之所以被否，是因为第一个拒绝条件是被验收测试的，必须**恰好有一个所有者**。 |

---

## ADR-003 — Where is the single-ballot rule decided?
## ADR-003 —— 单票规则在哪里被决定？

| | English | 中文 |
|---|---|---|
| **Chosen** | **The insert's unique rejection is the `already_voted` path.** The cast operation is one transaction; the `FR-36` record's key is (form, account); a second insert is rejected by the constraint and that rejection **is** the refusal. **No pre-read.** | **插入的唯一约束拒绝就是 `already_voted` 路径。** 投票是一个事务；`FR-36` 记录的主键是（表单, 账户）；第二次插入被约束拒绝，**那个拒绝就是拒绝本身**。**没有预读。** |
| **Rejected C1** | Pre-read the `FR-36` record, then insert — **this was pass 1's design**. Rejected after the independent critic showed that on a serialised store the constraint could never be the deciding step, and that the test arrangement manufactured the only interleaving in which it could act. Accepted as `P2-01`, **BLOCKING**. | 先预读 `FR-36` 记录再插入 —— **这是第 1 轮的设计**。独立批评者证明：在串行化存储上，约束永远不可能是决定性步骤，而测试安排制造了唯一能让它起作用的交错。作为 `P2-01` **阻断级**被接受。 |
| **Rejected C2** | Store the account on the ballot and enforce uniqueness there — violates `FR-35` directly. | 在选票上存账户并在那里强制唯一 —— 直接违反 `FR-35`。 |
| **Rejected C3** | An in-process lock around the cast — a lock is not a constraint; it is not durable across a restart and cannot be inspected. | 在投票周围加进程内锁 —— 锁不是约束；它不能跨重启持久，也无法被检查。 |

---

## ADR-004 — How are recorded ballots kept unlinkable, including by order and timing?
## ADR-004 —— 已记录选票如何保持不可关联，包括顺序与时间？

| | English | 中文 |
|---|---|---|
| **Chosen** | **Two records with no pairing value and no order-bearing value; keys, not insertion, determine stored order; one engine limitation stated.** The ballot holds form + option + a random nonce; the `FR-36` record holds form + account; **`recorded_ballot` and `account_right` are `WITHOUT ROWID`**; no time, sequence, counter or transaction identifier appears on either record. | **两条互不携带配对值、也不携带顺序值的记录；存储顺序由键决定而非插入；声明一处引擎限制。** 选票只含表单 + 选项 + 随机 nonce；`FR-36` 记录含表单 + 账户；**`recorded_ballot` 与 `account_right` 是 `WITHOUT ROWID`**；两条记录上都没有时间、序号、计数器或事务标识。 |
| **The stated limit (`T-2`)** | The record surface meets the strict reading; **raw database-file internals** could still reveal same-transaction grouping. That is a machine-level gap and it is disclosed, not hidden. `ADR-004`'s reversal condition covers it. | 记录表面满足严格读法；**原始数据库文件内部**仍可能显示同一事务的分组。这是机器层空隙，已披露而非隐藏。`ADR-004` 的翻盘条件覆盖了它。 |
| **Rejected D1** | Put the account reference on the ballot and enforce uniqueness there — gives the cleanest single-vote guarantee and breaks `FR-35` outright. | 把账户引用放到选票上并在那里强制唯一 —— 单票保证最干净，但直接破坏 `FR-35`。 |
| **Rejected D2** | A deterministic per-form token derived one-way from the account — rejected because it is linkable by whoever holds the key and the database. This was **not** the pass-1 design; pass 1's design is `D3` below. | 从账户单向推导的、每表单确定的令牌 —— 因为**同时持有密钥与数据库的人可以反查**而被否。这**不是**第 1 轮的设计；第 1 轮的设计是下面的 `D3`。 |
| **Rejected D3** | The value-only rule (pass 1) — no value column, but order and timing unaddressed; this is the fault `P2-03` found. | 只处理"值"的规则（第 1 轮）—— 没有值列，但顺序与时间未处理；这是 `P2-03` 发现的错。 |

---

## ADR-005 — How is Express used, and where does its edge end?
## ADR-005 —— Express 怎么用，它的边缘止于何处？

| | English | 中文 |
|---|---|---|
| **Chosen** | **Express is the only HTTP edge; one application, one route table, transport middleware only, refusals as values.** The edge creates the app and registers one route per operation; the router is the only path-matching mechanism; the edge holds no business rule. | **Express 是唯一的 HTTP 边缘；一个应用、一张路由表、只用传输中间件、拒绝作为值返回。** 边缘创建应用并为每个操作注册一条路由；路由器是唯一的路径匹配机制；边缘不含任何业务规则。 |
| **Rejected E1** | A hand-rolled dispatcher under or beside Express — fails `C-3`'s requirement that operations be answered through the Express application. | 在 Express 之下或旁边自造分发器 —— 不满足 `C-3`「操作须经 Express 应用应答」。 |
| **Rejected E2** | A separate controller part outside the edge (pass 1's shape) — it duplicated what the edge already is and produced the `P2-04` structural gap. | 在边缘之外再设一个控制器部分（第 1 轮的形状）—— 它重复了边缘本身，并产生了 `P2-04` 的结构缺口。 |
| **Rejected E3** | Business rules as Express middleware. | 业务规则做成 Express 中间件。 |

---

## ADR-006 — How is a refusal proved to have been decided by a rule part?
## ADR-006 —— 如何证明一个拒绝是由规则部分作出的？

| | English | 中文 |
|---|---|---|
| **Chosen** | **One mint/verify capability, one bound operation per route, one emitter, and a behavioural check.** The domain exports a factory producing two functions from one private capability token: `mint(decision)` creates a refusal carrying an unforgeable provenance marker; the emitter verifies provenance before the view maps the code. | **一套铸造/校验能力、每条路由一个被绑定的操作、唯一发射器、一个行为检查。** 领域导出一个工厂，从一个私有能力令牌生成两个函数：`mint(decision)` 创建携带**不可伪造溯源标记**的拒绝；发射器在视图映射代码之前校验溯源。 |
| **Rejected F1** | Narrow `B-1b` to the static rule — **the honest fallback**, kept as the reversal condition. | 把 `B-1b` 收窄到静态规则 —— **诚实的退路**，保留为翻盘条件。 |
| **Rejected F2** | No provenance; the emitter trusts any operation result — then a hand-built refusal is indistinguishable from a decided one. | 不做溯源；发射器信任任何操作结果 —— 那样手工构造的拒绝与被决定的拒绝无法区分。 |
| **Rejected F3** | The views decide the refusal code from raw facts — the exact hole `W-1`/`P2-02` described. | 视图从原始事实决定拒绝码 —— 正是 `W-1`/`P2-02` 描述的那个洞。 |

---

## ADR-007 — Where is the masking rule applied?
## ADR-007 —— 掩码规则在哪里应用？

| | English | 中文 |
|---|---|---|
| **Chosen** | **Masking in the domain value type**, safe view models built by the rule parts, and one mode-gated code field in the view whitelist. The masked-phone type can only be constructed by the domain's masking function and cannot be converted back. | **掩码在领域值类型里**，安全视图模型由规则部分构建，视图白名单里有**一个受模式控制的**验证码字段。掩码手机号类型只能由领域的掩码函数构造，且不可逆。 |
| **Rejected G1** | Mask in the view (pass 1) — three incompatible homes for the rule, which is `P2-05`. | 在视图里掩码（第 1 轮）—— 规则有了三个互不兼容的归属，即 `P2-05`。 |
| **Rejected G2** | Mask separately in each operation that shows a phone number — one place per operation is no place at all. | 在每个显示手机号的操作里各自掩码 —— 每处一个地方，等于没有地方。 |
| **Rejected G3** | Store only the masked phone — then the code cannot be delivered. | 只存掩码手机号 —— 那样验证码无法投递。 |

---

## ADR-008 — What store and representation keep the records?
## ADR-008 —— 用什么存储与表示来保存记录？

| | English | 中文 |
|---|---|---|
| **Chosen** | **Embedded SQLite, one synchronous connection, rollback-journal durability with `synchronous = FULL`, `WITHOUT ROWID` for the two privacy-critical records**, `BEGIN IMMEDIATE` transactions, no async suspension inside a transaction. | **内嵌 SQLite、单同步连接、rollback 日志配合 `synchronous = FULL`、两条隐私关键记录用 `WITHOUT ROWID`**、`BEGIN IMMEDIATE` 事务、事务内无异步挂起。 |
| **Rejected H1** | In-memory store with a periodic snapshot — loses committed ballots on an unclean stop, failing `FR-6`/`NFR-3`. | 内存存储加周期快照 —— 非干净停止时丢失已提交选票，不满足 `FR-6`/`NFR-3`。 |
| **Rejected H2** | Application-written JSON files — no real transactions; a partial write corrupts. | 应用自己写 JSON 文件 —— 没有真正的事务；部分写入即损坏。 |
| **Rejected H3** | SQLite in WAL mode, or a pooled asynchronous connection — either could allow a read to interleave, weakening the single-ballot decision. | WAL 模式的 SQLite，或池化的异步连接 —— 都可能允许读交错，削弱单票决定。 |
| **Rejected H4** | A server database or a document store — an external service the project does not have and cannot operate. | 服务器数据库或文档存储 —— 项目没有也无法运维的外部服务。 |

---

## ADR-009 — How do the five test arrangements exist without customer-visible controls?
## ADR-009 —— 五个测试安排如何在不加客户可见控件的前提下存在？

| | English | 中文 |
|---|---|---|
| **Chosen** | **Ports and adapters bound at composition, ordinary operations for known times, concurrent requests, and a durable store.** Nothing reachable through the delivered interface can select a test behaviour. | **在组合时绑定的端口与适配器、用普通操作制造已知时间、并发请求、真实持久存储。** 没有任何经交付接口可达的东西可以选择测试行为。 |
| **Rejected I1** | Test-only interface controls — would add customer-visible capability nobody required. | 仅测试用接口控件 —— 会加入没人要求过的客户可见能力。 |
| **Rejected I2** | No arrangements; tests use real time, real delivery and hope for overlap — tests that pass for the wrong reason. | 不做安排；测试用真实时间、真实投递并指望交错 —— 为错误理由而通过的测试。 |
| **Rejected I3** | Direct manipulation of stored records in tests — tests the fixture, not the system. | 测试中直接操纵存储记录 —— 测的是夹具，不是系统。 |

---

## ADR-010 — How long does a sign-in last, and how long does a code remain valid?
## ADR-010 —— 登录持续多久，验证码有效期多久？

| | English | 中文 |
|---|---|---|
| **Chosen** | **No timers: a code is single-use until replaced; a sign-in lasts for the browser session.** One code is current at a time; a correct code completes and is consumed; a wrong code does not consume it; a re-issue replaces it. | **不用计时器：验证码在被替换前单次可用；登录持续到浏览器会话结束。** 同时只有一个有效码；正确码完成并消耗；错误码不消耗；重发替换它。 |
| **Rejected J1 / J2** | Time-limited code and/or time-limited sign-in — every expiry needs a refusal code the specification does not define, which is new customer-visible behaviour. | 限时验证码 / 限时登录 —— 每个过期都需要一个规格未定义的拒绝码，那是新的客户可见行为。 |
| **Rejected J3** | In-memory sign-in state — a restart loses every sign-in. `FR-6` covers recorded ballots rather than sign-ins, so this is not a requirement failure; it lost because the system would then keep two durability models. | 内存中的登录态 —— 重启丢失所有登录。`FR-6` 管的是已记录选票而非登录，所以这不是违反需求；之所以被否，是因为那样系统里会有两套持久性模型。 |

---

## ADR-011 — How does a voter identify their account?
## ADR-011 —— 投票人如何识别自己的账户？

| | English | 中文 |
|---|---|---|
| **Chosen** | **The stored phone number, typed at sign-in, matched exactly.** No separate account reference and no name lookup; the number identifies the account within the sign-in step and is stored once, in the account record. | **账户上存的手机号，登录时输入，精确匹配。** 没有单独的账户引用、没有按姓名查找；号码**在登录步骤内**识别账户，且只存一次，在账户记录里。 |
| **Rejected K1** | The voter types their name — names are not unique and `CR-12` holds only name and number. | 投票人输入姓名 —— 姓名不唯一，而 `CR-12` 只持有姓名与号码。 |
| **Rejected K2** | A separately issued account reference — **new stored personal data**, which `CR-12` forbids. | 单独签发的账户引用 —— **新增存储的个人数据**，`CR-12` 禁止。 |
| **Rejected K3** | A new personal value such as an email address — the same objection, plus a delivery channel nobody asked for. | 新的个人值如邮箱 —— 同样的问题，外加一个没人要求的投递渠道。 |

---

## ADR-012 — How is administrator sign-in shaped, and how are accounts created?
## ADR-012 —— 管理员登录如何设计，账户如何创建？

| | English | 中文 |
|---|---|---|
| **Chosen** | **Separate administrator sign-in, one administrator provisioned out of band, voter accounts created by an administrator through the delivered operations.** Administrator sign-in takes an administrator secret; voter sign-in uses phone number and code; a completed administrator sign-in marks the sign-in subject as administrator. | **独立的管理员登录、一个由带外配置的管理员、投票人账户由管理员经交付操作创建。** 管理员登录用管理员密钥；投票人登录用手机号与验证码；完成的管理员登录把该登录主体标记为管理员。 |
| **Rejected L1** | One shared sign-in that recognises administrators — then the two subjects share one credential, and `CR-4`'s "administrator login" becomes a role check on a shared door. | 一个共享登录来识别管理员 —— 两种主体共用一个凭证，`CR-4` 的「管理员登录」退化为共享门上的角色检查。 |
| **Rejected L2** | Several administrators created through the interface — no requirement asks for it, and it adds account lifecycle nobody specified. | 通过界面创建多个管理员 —— 没有需求要求，且引入没人指定的账户生命周期。 |
| **Rejected L3** | An administrator as a flagged voter account — couples the two subjects and lets one credential cross the boundary. | 管理员做成打了标记的投票人账户 —— 把两种主体耦合起来，让一个凭证跨越边界。 |

---

## The two weakest records, as the design group itself judged them
## 设计组自评最弱的两份记录

| | English | 中文 |
|---|---|---|
| **ADR-004** | The record surface is genuinely clean, but the strict reading is met **for the defined records only**; I cannot claim the machine hides nothing. `T-2` is disclosed and the Customer must accept it or the representation changes. **This is the one place where a requirement is met at the record level but not at the machine level.** | 记录表面确实干净，但严格读法**只对已定义的记录**成立；我不能声称机器什么都藏得住。`T-2` 已披露，客户必须接受，否则表示要改。**这是唯一一处「记录层满足、机器层未满足」的地方。** |
| **ADR-006** | The most machinery-dependent boundary claim: the minting capability must never leak through a service's exports, and the behavioural check proves provenance only for the scenarios it drives. It is the right choice for `C-4` evidence and the part most exposed to a future path added outside the binder. | 最依赖机械装置的边界主张：铸造能力绝不能经服务导出泄漏，而行为检查只对它驱动的场景证明溯源。它是 `C-4` 证据的正确选择，也是最容易被「在登记器之外新增的路径」削弱的部分。 |
