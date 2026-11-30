# Design phase record — three internal iterations, and a fourth on the descriptions
# 设计阶段记录 —— 三次内部迭代，以及对描述产物的第四次

| | |
|---|---|
| **What this directory is** | The recorded output of the design group's three internal iterations, and a bilingual reading edition of the settled design. The three passes were run by the team alone: the Customer delegated them (journal entry 016) and does not participate. |
| **本目录是什么** | 设计组三次内部迭代的产出记录，以及定稿设计的中英对照阅读版。三轮由团队独立完成：客户已授权委派（journal 第 016 条），不参与过程。 |
| **Authoritative language** | **English.** The full documents are `docs/04-architecture.md`, `docs/05-data-model.md` and `decisions/ADR-001…012`. The Chinese in this directory is a reading aid, not a second source of truth. Where the two could be read as different, the English governs. |
| **权威语言** | **英文。** 完整文档是 `docs/04-architecture.md`、`docs/05-data-model.md` 和 `decisions/ADR-001…012`。本目录的中文是阅读辅助，不是第二真相源；若两处读来不一致，以英文为准。 |
| **Date** | 30 November 2026 |
| **A fourth iteration was added later** | The three passes settled the design. They did not produce the models a contract is signed against — no context model, no use case diagram, no sequences, no class model, no state machine, no activity model, no system or software specification. Those were written afterwards by the project manager and then reviewed by the design group, which found **63 defects in them: 44 fixed, 19 reported**. See journal entry 018. |
| **后来加了第四次迭代** | 三轮把设计定了下来，但**没有产出签合同要用的模型** —— 没有上下文模型、用例图、时序图、类图、状态机、活动图，也没有系统规格和软件规格。这些是之后由项目经理补写、再交设计组评审的，评审**共找出 63 处缺陷：修掉 44 处，上报 19 处**。见 journal 第 018 条。 |

---

## 1. The three passes
## 一、三次迭代

| Pass | Who | Produced | What it is evidence of |
|---|---|---|---|
| **1** | `dg-design` | a structural proposal, one rejected alternative at depth, and **three weaknesses it named against itself** | that the proposer will criticise its own work rather than defend it |
| **2** | `design-critic` (did **not** write pass 1), then `dg-design` | 11 findings — 3 blocking — then a revised proposal answering all eleven: **10 accepted, 1 accepted in part, 0 silently refused** | that an independent critic with nothing invested finds what the proposer missed |
| **3** | `dg-design` | the settled architecture, the data model, **12 decision records**, and `TST-37`/`TST-38` defined with their failure modes | that the settlement answers the weaknesses it inherited instead of deferring them |

| 轮次 | 谁 | 产出 | 它是何事的证据 |
|---|---|---|---|
| **第 1 轮** | `dg-design` | 结构提案、一个有深度的被否备选、以及**它自己指出的三个弱点** | 提案人**愿意批评自己**，而不是辩护 |
| **第 2 轮** | `design-critic`（**没有**参与第 1 轮），然后 `dg-design` | 11 条发现（3 条阻断）→ 修订提案逐条答复：**10 接受、1 部分接受、0 静默拒绝** | 无投入的独立批评者**找到了提案人漏掉的东西** |
| **第 3 轮** | `dg-design` | 定稿架构、数据模型、**12 份决策记录**、`TST-37`/`TST-38` 及其失败方式 | 定稿**回答了继承来的弱点**，而不是推给下一轮 |

### Why three passes and not one
### 为什么是三轮而不是一轮

| | |
|---|---|
| A floor was set by the Customer (journal 014): the design phase iterates **at least three times**. "As many as needed" is satisfied by one, because the deliverer decides when it is needed. | 客户设了下限（journal 014）：设计阶段**至少三轮**。"需要多少就多少"用一轮就能交差，因为判断者就是交付者自己。 |
| Pass 2 is performed by an agent that did **not** write pass 1. A person asked to find the flaws in their own proposal finds the flaws they already know about. | 第 2 轮由**没有**参与第 1 轮的 agent 执行。让人找自己提案的毛病，只会找到他本来就承认的那些。 |
| Pass 1 must hand pass 2 its own weaknesses. **A pass that produces no criticism of the previous one has not iterated — it has re-typed.** | 第 1 轮必须把自身弱点交给第 2 轮。**一个不批评上一轮的轮次，不是迭代，是把同样的话重打了一遍。** |

---

## 2. The change that justified the whole exercise
## 二、让整个过程值得的那一处改动

| | English | 中文 |
|---|---|---|
| **Before** | Pass 1 put the single-ballot guard's enforcement at a unique constraint, but its cast path **pre-read** the record and returned `already_voted` first. On a serialised store the constraint could **never** be the deciding step, and the test arrangement manufactured the only interleaving in which it could act. | 第 1 轮把单票守卫放在唯一约束上，但投票路径**先预读**记录并先返回 `already_voted`。在串行化存储上，约束**永远不可能**是决定性的那一步，而测试安排**制造了唯一能让它起作用的交错**。 |
| **Finding** | The independent critic called it **blocking** and said it would stake its credibility on it. | 独立批评者判定这是**阻断级**，并表示愿意拿信誉担保。 |
| **After** | Pass 2 removed the pre-read; the **insert's uniqueness rejection is now the deciding step**; the test-only transaction seam was **withdrawn entirely**. The removal diagnostic is: drop the constraint, re-run, observe a second recorded ballot — it now fails for the right reason. | 第 2 轮删掉了预读；**插入的唯一约束拒绝现在是决定性步骤**；测试专用事务缝**全部撤销**。移除诊断变为：删掉约束、重跑、观察到第二张被记录的选票 —— 现在它**为正确的理由失败**。 |
| **Why it matters** | This is the difference between `FR-19`/`NFR-1` being **met** and being **described**. Without three passes it would have shipped as a guard that was described rather than enforced. | 这就是 `FR-19`/`NFR-1`「**真的满足**」和「**只是被描述**」的分界。没有三轮，它会作为一个"被描述而不是被执行"的守卫上线。 |

---

## 3. Gate result
## 三、门禁结果

Nine checks against the specification, all passing. | 对照规格的十项检查，全部通过。

| Check | 检查 | Result |
|---|---|---|
| All 36 functional requirements covered | 36 条功能需求全覆盖 | OK |
| All 5 non-functional requirements covered | 5 条非功能需求全覆盖 | OK |
| Constraints `C-3` and `C-4` covered | 约束 `C-3`、`C-4` 覆盖 | OK |
| Boundaries `B-1a`, `B-1b`, `B-2` defined | 边界 `B-1a`/`B-1b`/`B-2` 已定义 | OK |
| `TST-37` and `TST-38` defined with their failure modes | `TST-37`/`TST-38` 及其失败方式已定义 | OK |
| Ordered refusal list for all 14 operations | 14 个操作的有序拒绝表 | OK |
| Data model states what it does not store | 数据模型声明它不存什么 | OK |
| The machine-level limitation `T-2` disclosed | 机器层限制 `T-2` 已披露 | OK |
| **12 of 12 decision records** carry a rejected alternative and a checkable reversal condition | **12/12 决策记录**含被否备选与可检验翻盘条件 | OK |

---

## 4. What is not done, and who it belongs to
## 四、未完成的部分，以及属于谁

| | English | 中文 |
|---|---|---|
| **`TST-37` and `TST-38` are specified, not implemented** | They are the verification group's next phase. `C-4` is satisfied **only when their recorded failing runs exist.** A boundary check never observed to fail is a sentence with a filename. | 它们是验证组的下一步。`C-4` **只有在失败运行被记录下来之后**才算满足。**一个从未被观察到失败的边界检查，只是一句话配一个文件名。** |
| **`T-2` is the Customer's decision** | The record surface meets the strict unlinkability reading, but raw database-file internals (page allocation, the rollback journal during a transaction, file metadata) could still reveal that a ballot row and a who-voted row were written together. That is a **machine-level** gap, not a record-level one. `ADR-004` carries the reversal condition. | 记录表面满足严格不可关联，但**原始数据库文件内部**（页分配、事务期间的 rollback 日志、文件元数据）**仍可能显示某张选票行与某条投票权行是一起写入的**。这是**机器层**空隙，不是记录层。`ADR-004` 载有翻盘条件。 |

---

## 5. Files
## 五、文件清单

| File | Language | Contents |
|---|---|---|
| `00-RECORD.md` | EN / 中文 | this record | 
| `01-architecture.bilingual.md` | EN / 中文 | the settled architecture, bilingual reading edition |
| `02-data-model.bilingual.md` | EN / 中文 | the data model, bilingual reading edition |
| `03-decisions.bilingual.md` | EN / 中文 | all twelve decision records, bilingual reading edition |

Authoritative originals | 权威原件: `docs/04-architecture.md`, `docs/05-data-model.md`, `decisions/ADR-001…012`.
Superseded passes kept as process record | 作为过程记录保留的过期轮次: `docs/04-architecture-pass1.md`, `docs/04-architecture-pass2.md`, `docs/04-architecture-pass2-critique.md`.
