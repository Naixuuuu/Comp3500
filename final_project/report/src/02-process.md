# 2 Process and Organisation

## 2.1 The process model: incremental development

The course presents three process models (Lecture 2, p.7); this project follows the second, **incremental development**: "Specification, development and validation are interleaved." The customer's statement of CR-1 to CR-6 was the specification activity; design, implementation and validation then ran as successive increments, each evaluation feeding back into design.

The first increment was written before the requirements were stated. Measuring it against the customer's words showed that forms, options, recorded ballots and administration existed, that a countdown did not, and that phone-based identity was only partly present. It also exposed a rule contradicting the project's own domain decision: one role could read a running count although results were publishable only as a complete count for a closed session. Those findings changed the design rather than prompting more code — the countdown became server-enforced, sign-in gained the phone factor, and live counts were separated from published results.

## 2.2 The organisation: functional project organisation

The team is organised **functionally**: work is grouped by function, and a project manager coordinates two separate groups instead of one self-organising team. The design group owns requirements, models and architecture; the development group implements, validates and documents; the customer sits outside both groups (Table 2.1).

**Table 2.1 — Roles in the functional project organisation**

| Role | Responsibility |
|---|---|
| Customer | States requirements, decides scope and evaluates increments. |
| Project manager | Plans increments, gives each piece of work one owner and accepts the result. |
| Design group | Produces requirements, models and architecture and revises them after rejection. |
| Development group | Implements the design, validates it and documents the result. |

The customer's role is decisive: they stated CR-1 to CR-6, withdrew CR-7 and judged the first increment superseded by a rewrite. The team does not overrule the customer on scope; unanswered questions are reported as such.

## 2.3 Why the other two models were rejected

**Waterfall.** Waterfall separates its phases and completes one before the next (Lecture 2, p.9), so there is no route from validation back into design. Here validation repeatedly changed design: the gap analysis of the first increment produced the rewrite, and defects found in validation changed rules such as who may read a count. A model that fixes requirements and design before implementation cannot describe what happened.

**Integration and configuration.** This model assembles the delivered system from existing configurable application systems (Lecture 2, p.7), which is *system-level* reuse, where entire application systems are reused (Lecture 7, p.42). We reused software, but not at that level: Express and the Node modules `node:crypto` and `node:sqlite` are object-level reuse, while the first increment supplied component-level reuse, carrying its objects and design decisions into the rewrite. Every rule the product implements — roll, single-vote transaction, voting window, tally and administration — is the team's own code, so the delivered system is not an assembly of existing applications.

## 2.4 The rewrite and the reused first increment

The first increment is kept in `legacy/`. It was not extended: the customer directed a rewrite, and the working system is now `app/`, with the server in `app/server`. The old code supplied components reused in the rewrite: the service/route split; the per-form roll; the single transaction that writes a ballot and consumes the right to vote; AES-256-GCM encryption with a per-form voter hash; the append-only audit trail; and the shape of the administrator service. Its tests and diagrams remain evidence. This is component-level reuse, not system-level reuse (Lecture 7, p.42).

## 2.5 What the team did not do

Requirements were not elicited before the first increment; the build came first and the requirements then forced a rewrite. No load or concurrency measurement was made, so no throughput figure is claimed. Real SMS delivery was not validated: development used a mock transport or the provider's `_test` mode, which validates a request without spending credit. No usability study with real voters was carried out.
