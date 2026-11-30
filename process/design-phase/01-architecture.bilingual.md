# 04 — Architecture: bilingual reading edition
# 04 — 架构：中英对照阅读版

**Authoritative document** | **权威文档**: `docs/04-architecture.md` (80.8 KB, English).
**This file** is a **thematic digest**, not a section-for-section edition: it covers the structure, the rules, the boundaries and the checks, and it omits the full enforcement table, the operation catalogue, the seven refusal-order lists and the test arrangements, which exist only in the English original. It is a bilingual digest of the settled design — the structure, the rules, the boundaries and the
checks. Where this digest and the authoritative document differ, the authoritative document governs.
**本文件**是定稿设计的双语摘要 —— 结构、规则、边界与检查。若与权威文档不一致，以权威文档为准。

---

## 1. The separation: eight parts, one-way dependencies
## 一、分离方式：八个部分，单向依赖

The system is **layered MVC with an application-service layer**: Express is confined to an HTTP edge, the
model is split into a pure domain part and a persistence part, and a composition root wires them.
系统是**带应用服务层的分层 MVC**：Express 只做 HTTP 边缘，模型拆成纯领域部分与持久化部分，由组合根装配。

| Part | 部分 | Responsible for (EN) | 负责（中文） |
|---|---|---|---|
| **HTTP edge** | **HTTP 边缘** | Owning Express: the application, the route table, transport middleware (JSON bodies, cookies, request context), the terminal not-found handler and the error-handling middleware. Runs the per-operation handler — the controller role. | 拥有 Express：应用、路由表、传输中间件（JSON 体、cookie、请求上下文）、终结性非失败错误处理。执行每操作的处理器 —— 即控制器角色。 |
| **Views** | **视图** | The response representation: the single place that maps a typed result (safe view model, or a **verified** refusal) to an HTTP status and body. | 响应表示：**唯一**把类型化结果（安全视图模型，或**已校验**的拒绝）映射为 HTTP 状态与响应体的地方。 |
| **Identity and sign-in state** | **身份与登录态** | Administrator sign-in; voter sign-in start (lookup by phone number, code generation, delivery), completion, re-issue; `resolveRequester(opaqueSignInReference)`. | 管理员登录；投票人登录开始（按手机号查找、生成验证码、投递）、完成、重发；`resolveRequester(不透明登录引用)`。 |
| **Application services** | **应用服务** | One operation per command. Resolve the requester through identity **first**, then apply the operation's ordered rules, then write through one transaction. | 每个命令一个操作。**先**经身份部分解析请求者，再应用该操作的有序规则，然后经一个事务写入。 |
| **Domain** | **领域** | Pure rules and values: the one phase function; ballot-validation predicates and their order; count-availability rules; the refusal-minting capability; the masked-phone value type. | 纯规则与值：唯一的阶段函数；选票校验谓词及其顺序；计数可用性规则；**拒绝铸造能力**；掩码手机号值类型。 |
| **Persistence** | **持久化** | The stored records and schema; constraints that always hold (unique, referential, append-only); repository reads and writes; **transaction boundaries**. | 存储记录与 schema；恒成约束（唯一、引用、只追加）；仓储读写；**事务边界**。 |
| **Ports and adapters** | **端口与适配器** | Definitions of clock, random source, code delivery and credential-verifier ports; release adapters and test adapters. | 时钟、随机源、验证码投递、凭证校验端口的定义；发布适配器与测试适配器。 |
| **Composition root** | **组合根** | Building the store, adapters, identity and services; distributing the refusal-minting capability; binding the release or test composition. | 构建存储、适配器、身份与服务；分发拒绝铸造能力；绑定发布或测试组合。 |

**The one-way dependency rule** | **单向依赖规则**: a part may depend only on parts below it; earlier parts may not reach the stored records directly, and **Express may be imported only by the HTTP edge** (the composition root must not import it — `ADR-005`).
各层只能依赖它下方的层；靠前的层**不得直接访问存储记录**，**Express 只能被 HTTP 边缘与组合根 import**。

---

## 2. Where every rule is decided
## 二、每条规则在哪被决定

One table covers **all 36 functional requirements and all 5 non-functional requirements**, naming for each the
**one place that decides** and the **second line of defence** (or an explicit "none").
一张表覆盖 **36 条功能需求 + 5 条非功能需求**，逐条写出**唯一的决定点**与**第二道防线**（或明确写"无"）。

| Rule cluster | 规则簇 | Decided by | 决定者 |
|---|---|---|---|
| The first refusal condition **where the operation leads with entitlement** | **以资格为首个条件的那些操作**的拒绝顺序第一项 | **Identity** | **身份部分** |
| Admission and refusal order of the other conditions | 其余条件的准入与拒绝顺序 | **Application services** | **应用服务** |
| All-or-nothing transitions across records | 跨记录的全有或全无转换 | **Application services** — one transaction per **writing** operation | **应用服务** —— 每操作一个事务 |
| Properties of the stored records, including **absences and order** | 存储记录的属性，**含"不存什么"与顺序** | **Persistence** record definitions | **持久化**的记录定义 |
| Derived values and phase rules | 派生值与阶段规则 | **Domain** pure functions | **领域**纯函数 |

**The single-ballot rule.** `FR-18`/`FR-19`: the cast operation is one transaction, and the **insert of the
FR-36 record** (keyed by form + account) is the deciding step — its uniqueness rejection **is** the
`already_voted` path. There is **no pre-read**. Under serialisation, two open transactions, or contention
retries, no read can decide before the constraint is consulted.
**单票规则。** 「投票」是一个事务，**FR-36 记录（表单+账户为主键）的插入**是决定性步骤 —— 它的唯一约束拒绝**就是**
`already_voted` 路径。**没有预读**。在串行化、两个开事务、或竞争重试下，没有任何读能在约束被咨询之前作出决定。

---

## 3. The boundary and the two executable checks
## 三、边界与两个可执行检查

| Boundary | 边界 | What it says | 内容 | Checked by |
|---|---|---|---|---|
| **B-1a** | Data access is confined to the rule parts | Only identity, services and persistence may import the persistence part or the storage driver | `TST-38` Check A (static) |
| **B-1b** | Every refusal in a response was **minted by a rule part** | The domain owns a refusal-minting capability; the emitter verifies provenance before the view maps the code | `TST-38` Check B (behavioural) |
| **B-2** | Express is an edge, not a core | Express may be imported only by the HTTP edge (not by the composition root) | `TST-38` Check A (static) |

**Check A — structural.** Classifies every delivered source file into exactly one part (fails on unclassified),
parses and resolves every import (fails closed on dynamic/unresolvable), enforces the one-way rule (Express only
in the edge; persistence only reachable by identity/services/persistence; no cycles), and requires that **only the
emitter module contains response-writing calls**.
**检查 A —— 结构性。** 每个源文件归入唯一部分（未分类即失败），解析并解析所有 import（动态/无法解析即 fail
closed），强制单向规则（Express 只在边缘；持久化只可达于身份/服务/持久化；无环），并要求**只有发射器模块包含写
响应的调用**。

**Check B — behavioural.** The route manifest covers every catalogued operation exactly once and equals the Express
route stack; every operation is driven through a success and through every refusal condition the acceptance criteria
name; **every emitted refusal must carry a verifier-accepted provenance marker**; a patched handler returning a
hand-built refusal **must be classified as a fault and make the check fail**.
**检查 B —— 行为性。** 路由清单恰好覆盖每个目录操作一次，且与 Express 路由栈相等；每个操作都被驱动一次成功与每条验收
标准点名的拒绝条件；**每个发出的拒绝必须携带校验器认可的溯源标记**；若某个被改动的处理器返回手工构造的拒绝，**必须被
判定为故障并让检查失败**。

**The rule both checks exist to serve** | **两个检查共同服务的那条规则**:
> A check that cannot fail is not a check. Each of these has a named, recorded negative run — the build is broken
> on purpose and the check must catch it.
> **一个不能失败的检查不是检查。** 两者各有一个具名记录的反向运行 —— 故意破坏构建，检查必须抓到。

---

## 4. Rejected alternatives
## 四、被否的备选方案

| Alternative / 备选 | Why it lost / 为什么输 |
|---|---|---|
| **Classic active-record MVC** — controllers call model classes that own their own persistence | **经典 active-record MVC** —— 控制器调用拥有自身持久化的模型类 | It has **no layer that owns a transaction across records** and **no layer that owns the refusal order** — which is exactly where `FR-19` and the observable precedence live. It would satisfy each requirement locally and hold them only by convention. |
| **Business rules as an Express middleware pipeline** / **业务规则做成 Express 中间件流水线** | Middleware registration order would become the refusal order; the transaction would span `next()` boundaries; response writing would be scattered. / 中间件注册顺序会变成拒绝顺序；事务要跨 `next()` 边界；响应写出会散落各处。 |

---

## 5. Accepted trade-offs and the one limitation the Customer must decide
## 五、接受的权衡，以及一处必须由客户决定的限制

| ID | Trade-off / limitation | 权衡 / 限制 |
|---|---|---|
| **T-2** | **The record surface is clean; the machine is not.** No value, no order column, no exposed row identifier, `WITHOUT ROWID` tables keyed by a random 128-bit nonce and by (form, account). But raw database-file internals (page allocation, the rollback journal during a transaction, file metadata) could still reveal that a ballot row and a who-voted row were written together. **It is a disclosed limitation awaiting the Customer's acceptance at the gate; it is not an open design question.** | **记录表面是干净的；机器不是。** 无值列、无顺序列、无暴露 rowid，`WITHOUT ROWID` 表以随机 128 位 nonce 与 (表单, 账户) 为主键。但**原始数据库文件内部**（页分配、事务期间的 rollback 日志、文件元数据）仍可能显示某张选票行与某条投票权行是一起写入的。**这是已披露的限制，等客户在门禁上接受；它不是待决的设计问题。** |
| **T-14** | The refusal-provenance boundary is the most machinery-dependent claim: the minting capability must never leak through a service's exports, and Check B proves provenance only for the scenarios it drives. Recorded in `ADR-006` rather than hidden. | 拒绝溯源边界是**最依赖机械装置**的主张：铸造能力绝不能经服务的导出泄漏，而检查 B 只对它所驱动的场景证明溯源。记在 `ADR-006`，没有隐藏。 |

---

## 6. What is specified but not yet built
## 六、已规定但尚未建造的部分

| | English | 中文 |
|---|---|---|
| `TST-37` | The platform evidence for `C-3`: the documented start command runs on Node.js, Express is a declared runtime dependency, every documented operation is registered on an Express route and answered through the Express application, and no hand-rolled dispatch layer exists. | `C-3` 的平台证据：文档化启动命令在 Node.js 上运行；Express 是声明的运行时依赖；每个文档化操作注册在 Express 路由上并经 Express 应用应答；不存在自造分发层。 |
| `TST-38` | The boundary check for `C-4`: Check A and Check B above, each with its recorded failing run. | `C-4` 的边界检查：上述检查 A 与检查 B，各带记录在案的失败运行。 |
| **Status** | **Specified, not implemented.** They are the verification group's next phase, and `C-4` is satisfied only when the failing runs exist. | **只被规定，尚未实现。** 它们是验证组的下一步；`C-4` 只有在失败运行存在后才算满足。 |
