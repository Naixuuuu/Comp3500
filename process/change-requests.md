# Change requests — recorded, not yet scoped

Raised by the Customer after the round that delivered `v0.5.0-beta.1` (the round-1 prototype). They are recorded
verbatim and **deliberately not implemented**, because the Customer asked for them to be written down before they were
forgotten and wants the Group Leader's view first.

**Nothing here is in scope.** A change request becomes a requirement only when it is accepted under the contract's
change procedure (`contract/02-contract-terms.md` §5); at that point it enters `docs/01-requirements.md`, gets an
acceptance criterion, and **increments M3**.

| | |
|---|---|
| **M3 today** | **2** (`CR-14`, `CR-15`) |
| **M3 if every draft is accepted as a new requirement** | **6** |
| **Status of all drafts** | **decided on 1 December 2026** — see §Rulings |
| **One of them reverses a confirmed decision** | **CR-D4** — see the warning below |

| # | Request | Size | Reverses a decision? |
|---|---|---|---|
| **CR-D1** | back navigation on the screens that lack it | small, client only | no |
| **CR-D2** | a country-code selector instead of free-text phone entry | medium, touches the data model | **amends `ADR-011`** |
| **CR-D3** | richer interface styling, possibly Vue | medium, adds a build step | changes a delivery property |
| **CR-D4** | voters create their own accounts | **large** | **reverses a confirmed out-of-scope item** |

---

## CR-D1 — Back navigation on the screens that lack it

**The Customer's words:** *"投完票后没有返回按钮"* — after voting there is no back button; and *"很多界面都没有返回按键"* —
many screens have no back button.

**What is true today.** The client is a hash router with ten screens. Some screens offer a way onward — the confirmation
screen has **"Refresh this voting form"** — but several have no control that returns anywhere: the cast confirmation does
not return to the list, and the administrator forms (create, manage, delete, create account, re-issue) end in states
whose only exits are the header, the browser's Back button, or typing an address.

**Restatement (draft).** Every screen offers a way back to the screen a person came from, or to a clearly named parent
screen, as a single keyboard-reachable control with an accessible name.

**Acceptance criterion (draft).** For each of the ten screens, from that screen, one control — reachable by keyboard and
with an accessible name — returns to the list of voting forms or to the screen the person arrived from.

**What it touches.** The client only. No new operation, no change to `docs/08-api.md`, **no contract check affected**.

**Why it matters more than it looks.** The screen that says "there is no receipt" is also the screen where a voter is
most likely to feel stranded: it tells them the ballot cannot be checked and currently offers no way onward. A dead end
on the one screen where the person has just done the most consequential thing is a usability defect with a requirement
attached, not a matter of taste.

---

## CR-D2 — A country-code selector for the phone number

**The Customer's words:** *"+852这些可以用列表选择"* — `+852` and similar could be chosen from a list.

**What is true today.** The phone number is typed as free text and matched **exactly**, character for character, with no
format rule — `docs/05` records no format rule and `ADR-011` records the decision: *"typed by the voter and matched as
exact text with no format rule"*. The interface shows a text field with `autocomplete="tel"` and a helper sentence
telling the person to type the number exactly as it was entered when the account was created.

**Restatement (draft).** The phone number is entered with a country-code selector: the person picks a calling code and
types the national number, rather than typing the whole string.

**Acceptance criterion (draft).** The screen that captures a phone number offers a country-code selector whose chosen
code is applied to the stored and the looked-up number, and a number entered with the selector matches the account
created with it.

**What it touches — and this is not client-only.**

| What | Why |
|---|---|
| `ADR-011` | the number stops being *arbitrary text matched exactly* and becomes *a calling code plus a national number* — that is a **format rule**, which `ADR-011` explicitly does not have |
| `docs/05` data model | whether the stored value is normalised or kept as typed, and what the `UNIQUE` constraint on the number then means |
| `FR-31`, `FR-32`, `FR-33` | creation, personal-data minimality and masking all read the number |
| **`FR-34` inspection** | its evidence is a recorded inspection of every use of the phone number; a format rule adds a use |

**Why it matters.** Exact-text matching is the current design's weakest usability edge: a person who types a space
differently from the administrator is told `account_not_found` and has no way to find out why. A selector removes that
class of failure — and in doing so makes the number a **structured value**, which is the part that needs a decision.

**Open questions.** (1) Does this amend `ADR-011` or change `CR-12`? If the former, M3 does not move. (2) Is the number
stored normalised or as typed? (3) Is the selector's list a fixed short list, or a full country list — a fixed list is
honest about scope, a full list is a data dependency nobody has asked for.

---

## CR-D3 — Richer interface styling, possibly with a framework such as Vue

**The Customer's words:** *"界面样式过于简单 可以考虑开始使用vue等了"* — the interface style is too simple; consider using Vue
and the like.

**What is true today.** The client is five files of plain HTML, CSS and JavaScript with **no framework and no build
step**: `index.html`, `styles.css`, `api.js`, `messages.js`, `app.js`. It is high-contrast, keyboard-usable and
measured for accessibility (29 of 33 checks pass), and it is **plain to look at**. `docs/06` §5 of the round report says
so in as many words: *"the interface is not pretty"*.

**Restatement (draft).** The interface is restyled to a higher visual standard, and the client may adopt a framework
such as Vue.

**Two separate requests are bundled here, and they should be decided separately.**

**CR-D3a — visual design.** Restyling is **inside the current architecture** and changes nothing structural. It touches
`styles.css` and the markup, and it must not regress the measured accessibility: the contrast values (lowest text pair
5.98:1) and the focus rings are the reasons 29 checks pass. **Recommendation: accept this; it is the cheapest
improvement on the list.**

**CR-D3b — the framework.** This is a delivery decision, not a styling one, and it has costs the request does not
mention:

| Cost | Detail |
|---|---|
| **a build step** | the project currently runs from a clone with `npm install` and `npm start` — no bundler, no transpile. A framework means a build artefact that must be produced and kept in step with the source |
| **the reproducibility claim** | `README.md` promises "no build step". That promise would have to be withdrawn or the framework used without one (Vue can be used from a standalone script tag, so this is **not** automatic) |
| **a second dependency tree** | the server has exactly one runtime dependency. A client framework adds a second, in a different `package.json` |
| **a decision record** | if adopted, it belongs in a record with its rejected alternative, because "we used Vue" is a decision and the project records decisions |

**Recommendation: accept CR-D3a now, and decide CR-D3b separately** — possibly using Vue from a script tag with no build
step, which would give the styling benefit while keeping the one-command promise. If a build step is wanted, it should be
a recorded decision, not a side effect.

**Open questions.** (1) Is the goal *visual quality* or *a framework*? They are different, and only one of them requires
a build step. (2) If a framework, is a no-build usage acceptable? (3) Who reviews the resulting contrast and focus
values, since 33 accessibility checks currently describe this client?

---

## CR-D4 — Voters create their own accounts

**The Customer's words:** *"管理界面为什么需要创建voter account用户账户不应该用户自己创建吗"* — why does the administrator
interface need to create voter accounts? Should users not create their own?

**This one is different from the others, and needs the Customer's explicit attention.**

**It reverses a decision the Customer already confirmed.** `docs/01-requirements.md` §4.3 lists, under out-of-scope:

> **No self-registration** — A voter cannot create an account; an administrator creates it (`CR-12`).

and the Customer **confirmed that out-of-scope list** in journal entry 006, answer 6, with the single deliberate exception
that accessibility is excluded as a *claim* but not as a *measurement*. Item 14 of the fourteen-operation catalogue —
*create a voter account*, administrator-only — exists because of that decision.

**Restatement (draft).** A voter can create their own account. `CR-12` still holds: one account per phone number, no
personal data beyond a name and that number.

**What it touches.**

| What | Why |
|---|---|
| `docs/01` §4.3 | the out-of-scope item is withdrawn, with the reason recorded — this is a **requirement change**, so **M3 + 1** |
| `FR-31` and operation 14 | "an administrator creates voter accounts" becomes "a voter creates their own"; operation 14 is either removed or kept as an administrative power |
| `docs/03` UC-7 | the use case changes actor from Administrator to Voter, which changes its place in the use case model |
| `docs/10` S8 | the create-account screen moves from the administrator's screens to the public ones |
| the sign-in flow | a person with no account currently gets `account_not_found`; they would need a route to create one |

### The cost the request does not mention, and the Customer should weigh

**The system does not verify the phone number.** `CR-10` and the Customer's own decision in journal 005 (D-SMS) say the
code proves the code was typed, not that the number belongs to the voter. Today an administrator gates account creation:
weak, but it is a **human decision about who has an account at all**.

Remove that gate and **anyone can create any number of accounts by typing any number of phone numbers, each of which can
cast one ballot per form.** The single-ballot rule (`FR-18`) is per **account**, and `CR-6` says so deliberately — but
today the number of accounts is at least bounded by an administrator's effort, and afterwards it is bounded by nothing.

**This is not an argument against the request.** Self-registration is a normal and reasonable thing for a voting system
to have. It is an argument that the request **changes the threat model**, and that the Customer should say so knowingly
rather than discover it after the fact.

**Options, so the decision is a real one:**

1. **Accept self-registration as asked**, and record the consequence plainly in the requirements: account creation is
   open, the phone is unverified, so the count of accounts is unbounded. `CR-6` is unchanged.
2. **Accept self-registration with a gate**: the account is created but **inactive until an administrator activates it**,
   or until a release-mode text message reaches a real number. This keeps the open door and restores a barrier, at the
   cost of a status on the account and an operation to change it.
3. **Keep administrator-created accounts** and improve that path's usability instead — the request may have been
   motivated by the friction of the current flow rather than by the model.

**Open questions.** (1) Does the Customer accept that account creation becomes open and unbounded? (2) If not, is a gate
wanted, and which one? (3) Is operation 14 removed, or kept as an administrative capability alongside self-registration?

---


---

## Rulings — 1 December 2026

The Customer answered all four. **All four are accepted.** One of them changes a requirement, which is the only thing
that moves M3.

| Request | Ruling | Effect on the record |
|---|---|---|
| **CR-D1** back navigation | **accepted — this round** | client only; no M3 |
| **CR-D2** country-code selector | **accepted — this round**, and the Customer ruled it **amends the decision record, not the requirement** | `ADR-011` amended; **M3 unchanged** |
| **CR-D3** styling **and** a framework | **accepted — both this round.** The Customer's words: *"既要好看也要用框架"* | the client is rebuilt on a framework; the "no build step" delivery property is replaced, deliberately |
| **CR-D4** self-registration | **accepted — this round.** The Customer's words: *"一个手机一个账户是允许的"* — one phone, one account, is permitted | **`docs/01` §4.3's out-of-scope item is withdrawn and becomes requirement `CR-16`. M3 becomes 3.** |

### What the CR-D4 ruling means, precisely

The Customer accepted **option A**: account creation becomes open, `CR-12` is unchanged (one account per phone number, no
personal data beyond a name and that number), and **the consequence recorded above is accepted knowingly** — because
the phone number is not verified, the number of accounts is no longer bounded by an administrator's effort.

**The risk is recorded, not removed.** It stays here and in the requirements so that a later reader cannot say it was
never raised. If it ever becomes unacceptable, the gated variant (option B) is the named reversal path.

### What the CR-D2 ruling means, precisely

The Customer ruled that a country-code selector **amends `ADR-011` rather than changing `CR-12`**. That is the cheaper
and, on the argument, the more accurate reading: `CR-12` constrains *how many* phone numbers an account has and *what
else is kept*, and says nothing about the number's internal form. So `ADR-011` gains the format rule it currently
refuses, and **M3 does not move**.

**A consequence the ruling creates and which must be decided inside the amendment:** if the number becomes *code plus
national number*, is it stored **normalised** or **as typed**? Exact-text matching was only tolerable because the person
had been told to type it exactly; with a selector, normalising is what makes the match reliable and makes the `UNIQUE`
constraint mean what it looks like it means. That is a data-model decision, and it belongs in the amendment.


---

## What happens next

**All four were accepted on 1 December 2026** and are now work items for the next round, with `CR-16` written into the
requirements first. The sequence that was followed is:

1. the Group Leader gives a view (**in scope now**, **later round**, or **not accepted**);
2. the Customer decides, since only the Customer can change a requirement;
3. an accepted draft is written into `docs/01-requirements.md` with an acceptance criterion, **increments M3**, and is
   scheduled into a round;
4. a rejected draft is recorded as rejected with its reason and stays here.

**Why this file exists.** A requirement remembered in a conversation and acted on later is a requirement whose origin
nobody can date. One written down the day it was raised can be traced to the person, the words, the size, and the round
it did **not** enter — and, in the case of CR-D4, to the decision it reverses and the risk that reversal carries.

---

# UX refinement round — 1 December 2026 (after `v0.6.0-beta.1`)

The Customer reviewed the rebuilt interface and returned five observations. **All five are accepted.** None of them
changes a requirement, so **M3 stays 3**.

| # | The Customer's words | What it is |
|---|---|---|
| **CR-D5** | 右上角的 sign in 应该默认是用户 sign in，点进去放个链接作为管理员登入入口 | the header's default is the **voter** entry; the administrator entry becomes a link **inside** it |
| **CR-D6** | 区号列表应该加入国旗 | a flag beside each calling code |
| **CR-D7** | 整体的 ux design 让我抓不住重点，网站缺少引导 或是引导性配色 | the interface has **no visual priority**: nothing tells a person what to do first |
| **CR-D8** | 过多的提示让增加了用户思考的负担 | **too many notes**, which add cognitive load |
| **CR-D9** | 功能差不多 但是整体没有做到好的 ux design | the verdict that the above four are symptoms of |

## CR-D5 — the header's default sign-in is the voter's

**What is true today.** The header carries two links of equal weight, **Voter sign-in** and **Administrator sign-in**, and
the home screen also carries *two* administrator sign-in shortcuts. **The most common actor and the rarest one look
identical**, which is the most direct possible violation of hierarchy: a voter arrives and is offered a choice they do not
need to make.

**Restatement (draft).** The header offers one **Sign in** whose destination is **voter** sign-in. The administrator entry
is a **link on the voter sign-in screen**, not a peer in the header.

**Acceptance criterion (draft).** On every screen, the header shows one sign-in control and it leads to voter sign-in; the
voter sign-in screen contains a link to administrator sign-in; no screen offers administrator sign-in as a peer of voter
sign-in in the header.

**Touches:** the client and `docs/10`. No operation changes.

## CR-D6 — flags in the calling-code list

**Restatement (draft).** Each entry in the calling-code selector shows the country's flag beside the code and the name.

**A design constraint that must be honoured, not negotiated away:** **a flag is not an accessible name.** The flag is
decorative; the option's accessible text remains the code and the country name. This matters because the selector is
keyboard-driven and screen-reader-read, and "🇭🇰" read aloud is either silence or a country name in the wrong language.

**Open question.** Where the flag images come from. Adding image assets adds a dependency and a licence question; **Unicode
regional-indicator pairs render as flags on most platforms and need no assets at all**, and they degrade to letter pairs
where they do not. The design should say which, and why — not leave it to the implementer.

## CR-D7 — visual priority and guidance

**This is the substantive one, and it is not "make it prettier".** The interface has an even visual texture: every panel
the same weight, every note the same prominence, every action the same button. **Nothing says what the next step is**, so
a person has to read the whole screen to find out.

**Restatement (draft).** The interface carries a **visual hierarchy with a stated primary action per screen**, a colour
system in which **one colour marks the action the screen exists for** and another marks a caution, and enough guidance that
a first-time person can tell where they are and what to do next without reading everything.

**Acceptance criterion (draft).** Each screen has **at most one** primary-styled action; the primary action is the one the
screen exists to perform; a person arriving with no context can state what to do next from the screen alone; and the
contrast of every new colour pairing is **measured**, not assumed.

## CR-D8 — fewer notes, and the line that cannot be crossed

**The Customer's words:** *"过多的提示让增加了用户思考的负担（虽然我知道咱们在测试）"* — too many notes increase cognitive
load, although they know some are there for the review.

**This request collides with requirements, and the collision has to be resolved in writing rather than by taste.** Four
statements on the interface are **not notes**; they are requirements that exist so the system cannot deceive:

| Statement | Why it cannot be cut |
|---|---|
| the phone is **not verified** | `FR-28` and the Customer's own decision: the system must never present the phone as verified |
| there is **no receipt** | the Customer's decision; the confirmation must not imply a verifiable record exists |
| the countdown is a **display** | `FR-16` and the customer decision that the server decides |
| there is **no "already voted" state** | `ADR-013`; the page must not pretend to know |

**Ruling: the four above stay, at their point of use, and everything else is fair game.** What goes:

- **instructions that restate the control** ("Type the number exactly as it was entered when your account was created") —
  obsolete now that a selector exists, and an instruction that describes an input the person can see is pure load;
- **repeated explanations** of the same fact on several screens;
- **defensive restatements** of what the system will do before it does it;
- **meta-commentary about the prototype**, where it repeats the footer;
- **peer-level prominence** for a note: a requirement statement may be present and quiet; it does not need a panel of its
  own on every screen.

**The test the design must satisfy:** a person can complete the main task **without reading any note**, and **cannot
complete it while believing something false.** That is the whole distinction — notes are cut for legibility, requirements
are kept for honesty, and a note that is only there because the system is a prototype belongs in the review material, not
on the screen.

**Touches:** `docs/10` and the client. **`FR-28` and the four statements are not negotiable** and the verification keeps
checking them at their points of use.

---

# Second UX review — 1 December 2026 (after `v0.6.0-beta.2`)

The Customer reviewed the restyled build and rejected the visual result again. Three observations, all accepted. **None
changes a requirement, so M3 stays 3** — except that `CR-D11` is a Customer ruling **about the interface**, and it is
recorded here because a decision to remove a disclosure must be traceable to the person who made it.

| # | The Customer's words | What it is |
|---|---|---|
| **CR-D10** | callingcode 的国旗呢 | the flags are **not in the list**; the request was never satisfied |
| **CR-D11** | [the phone-verification paragraph] 不要写这些 | the long honesty paragraph on the registration screen comes out |
| **CR-D12** | 整体缺少色彩 ux design 怎么回事 突出对比呢 我抓不到重点 | still **no colour, no contrast, no focal point** |

## CR-D10 — the flags, and whose mistake it was

**This one is a designer's error, and recording it as the Customer's observation would misplace the cause.** §13.2 placed
the flag **beside** the control, to keep it out of the accessible name. The result is that **the dropdown shows no flags at
all** — a person scrolling the list sees codes and country names, and the flag marks only whichever code is currently
selected.

**The requirement was "the list should have flags". A flag beside the list does not satisfy it, and the accessibility rule
that motivated the placement was satisfied at the cost of the thing that was asked for.** That trade was never put to the
Customer and should not have been made silently.

**Restatement.** Each row of the calling-code list shows its country's flag.

**Resolution.** A custom listbox: each option carries a **decorative** flag (`aria-hidden`) and an explicit `aria-label` of
code plus country. **Both requirements now hold at once** — the flag is visible on every row and absent from the accessible
name — and the earlier rule survives by construction rather than by omission. The cost is that **a native select gave
keyboard behaviour for free and a listbox must earn it**, which is why the amendment specifies the keys and names a
deliberately worse fallback if they cannot be made complete.

## CR-D11 — the honesty paragraph, and the Customer's ruling

**The Customer asked for this out:**

> *"The system does not verify that the phone number belongs to you. When you sign in, it checks the code, not who owns
> the phone. Anyone can create an account with any phone number, and the system cannot tell whether two accounts belong to
> the same person."*

**It contained two kinds of content and only one of them could go.**

| Content | Ruling |
|---|---|
| *"checks the code, not who owns the phone"* | **stays, in one clause.** `FR-28` requires the phone never be presented as verified; **silence reads as assurance**, which is the failure the requirement exists to prevent |
| *"anyone can create an account with any phone number… cannot tell whether two accounts belong to the same person"* | **CUT by Customer decision.** It is `CR-16`'s accepted consequence and belongs in the requirement, where the person deciding whether to accept it will read it — not printed at someone trying to create an account |

**Replacement, one clause: "The system checks the code, not who owns the phone."**

**This is a decision about the interface, not a weakening of `FR-28`**, and it is recorded as the Customer's so that a
later reader cannot conclude the disclosure was dropped for convenience.

## CR-D12 — the second return of the same complaint

**The same complaint arrived twice, which means the first attempt did not address the cause.** §9 and §13.3 set the type
scale, the spacing rhythm, one primary action per screen and five colour roles — and the result still reads as grey text
on white with a blue button.

**The cause, named rather than worked around: hierarchy was expressed in weights and spacing, and never in colour at page
scale.** A page whose header, cards, headings and body are all white-on-near-white has no anchor, so the eye has nowhere to
land however correct the type scale is.

**Restatement.** The interface carries colour as **structure**, not only as action: a filled header band, a tinted page
behind white cards, accent bars marking the actionable panel, colour-coded phase badges that keep their words, and
counts as the largest element in their panel.

**The acceptance test is the Customer's own sentence:** *a person looking at the screen for one second can say what the page
is for and what the main thing to do is.*

**Restated rule, because more colour creates a new way to fail:** the accent that marks **structure** is not the accent
that marks the **action**, or a header band and a button compete for the same signal.

---

# Third UX/product review — 1 December 2026 (after `v0.6.0-beta.4`)

Three observations. **Two are interface changes; the third adds a requirement and a fifteenth operation, so M3 becomes 4.**

| # | The Customer's words | What it is |
|---|---|---|
| **CR-D13** | `No account? Create your account` and `Administrator? Sign in as administrator` 的对比区别不大… admin 作为专业用户不应和普通用户的链接放的太近，可以放到右下角 | the administrator entry must **separate from the voter's**, and move to the **bottom right** |
| **CR-D14** | 整体挺好的了 但是主题是蓝色的链接也是蓝色的容易分不清 试着使用更多色彩 在不影响读者思考负担的前提下 | **the theme is blue and so are the links**, so hierarchy cannot be read; use more colour **without adding cognitive load** |
| **CR-D15** | 新增一个特性：在管理员没有填写短信 api 时 默认验证码为 000000 同时管理员也应该有修改短信 api 的界面 | **new feature**: with no SMS provider configured the code is **`000000`**, and the administrator gets a **settings screen** to edit the provider |

## CR-D13 — the administrator entry leaves the voter's neighbourhood

**What is true today.** S3 ends with two links of the same weight and the same accent colour, one above the other:
`No account? Create your account` and `Administrator? Sign in as administrator`. **The second is a different kind of
person doing a different kind of job**, and putting it in the same stack makes it read as a third option for a voter.

**Restatement.** The administrator entry is **visually and spatially separated** from the voter's path: it moves to the
**bottom right** of the screen, out of the voter's reading order, while remaining reachable and keyboard-accessible.

**Acceptance criterion (draft).** On the voter sign-in screen the administrator entry is not adjacent to the voter's
account links, is positioned at the bottom right of the screen's content, and is reachable by keyboard after the voter's
own path.

## CR-D14 — the theme is blue and the links are blue

**The Customer's words:** *"主题是蓝色的链接也是蓝色的容易分不清 试着使用更多色彩"* — the palette is monochrome blue, so a
link and a heading cannot be told apart, and the interface asks for more colour **without** adding load.

**The defect stated precisely.** §14.3 used **one accent for links, the primary action, the selected row, the count
numbers and the focus ring** — five different jobs on one hue. **A colour that means everything means nothing**, which is
why the eye still has no way to sort the page.

**Restatement.** Distinguish the roles by colour, not only by weight: **text links** get their own treatment, **the primary
action** keeps the accent, **structure** keeps the deep blue, and **state** keeps green/amber/neutral. Adding colour must
**not** add more things to read — the test is the same one-second test.

**A constraint that is not negotiable in pursuit of colour:** the measured floors do not move, and **colour still never
carries meaning alone** — a state keeps its words.

## CR-D15 — a default code and a settings screen, and the two consequences the Customer should know

**The request.** When no SMS provider is configured, the sign-in code is **`000000`**, and the administrator gets a screen
to edit the SMS provider settings.

**This adds a fifteenth operation and a stored secret, so `M3` becomes 4.**

### Consequence 1 — `000000` is materially weaker than what the system does today, and this is the important one

Today, simulated delivery **shows a random code on the screen**: to use it, someone must **see the screen** of the person
signing in. With a fixed `000000`, **anyone who can reach the sign-in page can sign in as any account whose phone number
they know or guess** — the attacker no longer needs to be in the room.

**The single-ballot rule is per account (`FR-18`, `CR-6`), so this is a ballot-casting capability for someone else's
account**, not merely a nuisance. It applies only while no provider is configured, which for this project is until
release.

**The Customer asked for it, and the Customer may have it — but it is recorded here, in its own section, so that it cannot
later be described as an oversight.** The interface must say it plainly where it applies: **when no provider is
configured, the screen states that anyone who knows a phone number can sign in to it.** That is one clause, not a
paragraph, and it is the `FR-28` pattern: a weak mechanism is disclosed rather than presented as normal.

### Consequence 2 — the SMS credentials become data at rest, and the current design says they are not

`README.md` and `docs/08` currently say, in as many words, *"No secret is ever stored in the repository. Release delivery
settings come only from the environment."* A settings screen **inverts that**: the provider's account identifier and
**auth token** must be stored, and the only store this system has is **the same SQLite file that holds the ballots**.

**This is a real security property being given up, not a formality**, and it needs a recorded decision:

| Option | What it costs |
|---|---|
| **store the token in the store** | anyone with the database file has the provider account; the same file that must be protected for ballot secrecy now also holds a third-party credential |
| store only non-secret settings in the store, keep the token in the environment | the settings screen can edit the sender number and the mode but not the credential, which is **half of what was asked for** |
| store the token encrypted with an operator-supplied key from the environment | one secret in the store and one in the environment; more moving parts, and a key the administrator must keep |

**Recommendation, for the Customer to accept or overrule:** **store in the store, and record the consequence** — it is what
the request asked for, the project is a prototype with one operator and one database file, and a settings screen whose
credential cannot be set is not the feature requested. **The decision record names the exposure and its reversal condition**
(the release build must move the token out of the store, or encrypt it).

**What is not negotiable:** the token is **never returned by an operation**, is shown **masked** after it is set, and the
store is not readable by any operation — the setting screen reads back only whether a token is present.

### What the fifteenth operation has to be, and what it breaks

- **A read and a write**, because a settings screen must show the current state and change it: **`GET` and `PUT` on one
  path** count as **two operations**, taking the catalogue to **sixteen**, or **one operation with two methods** taking it
  to **fifteen**. **This is a design decision and it must be made explicitly**, because `TST-37` reads the operation list
  from `docs/08` and asserts the catalogue, the manifest and the live Express stack are equal — **a fifteenth route changes
  that assertion and the contract evidence with it.**
- **Administrator-only**, so the `not_administrator` refusal applies to it again, and the ordered refusal list has to be
  written.
- The delivery behaviour changes: **`simulated` becomes "no provider configured → code `000000` shown on screen"**, which
  replaces the random-code-and-show-it behaviour, and the honesty statement about simulated delivery has to be restated.

---

## CR-D22 — the two disclosures are removed, and this is the final version

**The Customer's words:** *"嗯很好了 The system checks the code, not who owns the phone. 还有 000000 的提示不要写出来 这是最终版本"* —
good, but remove the phone-verification clause and the `000000` warning; this is the final version.

**Ruling: both are removed.** Two sentences leave the interface:

1. **"The system checks the code, not who owns the phone."** — the `FR-28` disclosure, present since `CR-D11`.
2. **"No text-message provider is set, so the code is 000000 — anyone who knows a phone number can sign in to it."** and its
   stored-but-inactive variant — the `CR-D15` disclosure, present since the settings screen was built.

### What this does to `FR-28`, checked against the requirement's own text

**`FR-28` says the system never *presents* the phone as verified** — "the sign-in code step confirms that the correct code
was presented; it does not verify that the phone number belongs to the person", and **AC-28.1 is a prohibition on
claiming**, not a duty to disclose. **Removing a disclosure does not breach AC-28.1**, because the interface still makes no
verification claim, and that is now what the test asserts and all it asserts.

**What was removed was a safeguard beyond the requirement's letter.** It is removed by the Customer's decision, and the
decision is recorded here rather than left in the code, so that **no later reader can conclude the disclosure was dropped
for convenience.**

### What a person can now believe, and the reversal condition

| | Before | Now |
|---|---|---|
| the phone number | the screen said the code is checked, not ownership | **the screen says nothing about ownership**: a person may believe the number was verified |
| the `000000` code | the screen warned that anyone knowing a number could sign in | **the screen shows the code with no explanation**: a person may not realise the code is a public constant |

**The reversal condition, written before the decision is accepted:** **restore both statements before this system is used
by anyone outside the project** — a release build, a real pilot, or any deployment where a voter is not already told these
facts by other means. The requirement and the accepted consequence remain in `docs/01` `CR-10` and `CR-15`/`CR-16`; they
are no longer repeated on the screen.

### What did not change

- **`CR-D15`'s behaviour is unchanged**: with no provider active the code is still `000000`, and when a provider is active
  the code is random and never shown.
- **`FR-28` is unchanged and still tested** — the negative assertion that no screen claims verification is intact and is
  the requirement's actual criterion.
- **The remaining required statements stay**: no receipt, the countdown note, the no-"already-voted" statement.

---

## CR-D23 — "show me what I chose", and the requirement it collides with

**The Customer's words:** *"用户选完刷新后需要能看到自己选了什么"* — after casting, a refresh should show what they picked.

**The collision, stated before the solution.** `CR-13` says **a recorded ballot must not be connectable to the account that
cast it**, and it permits only *"a separate record of which accounts [cast a ballot]"* — **not which option.** Storing the
chosen option against the account would break `CR-13` and `ADR-004`, and `T-2` is a named, accepted limitation that would
stop being the only one.

**So the request is met without the system learning it.** The choice is remembered **in the browser** (`localStorage`, per
form), read only by the client, never sent to the server, never in the audit log, and never in a ballot or account record.
**The system's unlinkability property is untouched** — which is the point: the person gets their memory back and the
record keeps its guarantee.

**The wording is constrained by a statement that already exists.** The interface says **there is no receipt**. A line
reading "your vote" or "your ballot" would contradict that, so the line is **"In this browser, you chose: <label>."** —
three words that make its scope unmistakable.

**Limitations, recorded and not put on the screen:** it is per browser, so another device shows nothing; clearing site data
loses it; and anyone using the same browser profile can read it. **The voter's own device is the boundary**, and it is the
voter who chose to keep the memory.

**Touches:** the client only. **No operation, no table, no column, no server file.**

## CR-D24 — sign out, and a statement that becomes false

**The Customer's words:** *"右上角需要有登出的功能"* — there must be a sign-out in the top right.

**The interface currently says, in as many words: *"You stay signed in until you close the browser. There is no sign-out."***
That statement was true and is about to stop being true, so **it is deleted rather than softened** — and every test that
asserts it is deleted with it. **A document that keeps a statement the system has outgrown is the same class of error as a
screen that makes a false claim**, which this project has already had to fix twice.

**Restatement.** When anyone is signed in, the top-right carries **Sign out** beside the signed-in state; when nobody is, it
carries **Sign in**.

**The constraint that makes it real rather than cosmetic:** sign out must **end the session on the server**, not merely
clear the client's memory. **A control that says "sign out" and leaves a live session is a lie**, and it is exactly the kind
of lie this project's honesty rules exist to prevent. If ending a session requires a **seventeenth operation**, it is added,
and `TST-37`'s catalogue count moves with it.

**What it must not break:** `FR-27`/`FR-28`, the administrator `not_administrator` behaviour, the audit log, or the
unlinkability tests. **What it must do:** clear client memory, clear the cookie, land on S1 with the header showing Sign in.

**This is a requirement change** — "no account lifecycle" was an out-of-scope item — so **M3 becomes 5.**

---

# Fifth review — 1 December 2026 (after `v0.9.0-rc.2`)

Five requests. **The first one closes a defect this project recorded rather than hid**, and it needs an eighteenth operation.

| # | The Customer's words | What it is |
|---|---|---|
| **CR-D25** | 刷新后不要登出 保持登录 | a refresh must keep the session — **the client must be able to read its own sign-in state** |
| **CR-D26** | 用户也必须能看到自己给谁投了票 | the remembered choice must be **unmissable**, and must survive a closed form |
| **CR-D27** | 计时结束后每条下面显示一个百分比和多少人投了的进度条 | **results per option**: a percentage, a count, a bar, after the countdown ends |
| **CR-D28** | 右上角那个 sign out 白底蓝字吧 | the sign-out control becomes **white fill, blue text** |
| **CR-D29** | 多余的信息不用给用户看 | remove what repeats what another element already says |

## CR-D25 — the header must not claim a person is signed out while they are signed in

**This was `docs/09` §8.15's recorded limitation**: the client had no way to read the session, so after a reload the header
showed **Sign in** while the cookie was live, and the cast card invited a ballot the server would refuse. **The Customer has
now met it and asked for the fix, which is the right outcome for a defect that was written down instead of hidden.**

**Restatement.** A refresh keeps the person signed in: the header shows the signed-in state, and the page knows whether the
next action will be accepted.

**The mechanism** is a **session-state read** — **operation 18**, `GET /api/session`, audience anyone, answering
`signed_in: false` rather than refusing. **It exposes the masked phone at most**, never an option, a ballot or a full number.

**And the two counts diverge again, on purpose:** **eighteen operations, sixteen refusal codes.** Operation 18, like
operation 17, is **not an entitlement decision** — refusing an anonymous request would be a worse answer than telling it the
truth. **The API document states the divergence, because "the numbers should match" is exactly the tidy-looking change that
would break both.**

## CR-D26 — the person must be able to see who they voted for

**Already true, and it must stay true under two conditions the first version did not cover:** after a **refresh** (which now
keeps the session, so the line must not flicker out) and after the form has **closed** (a person's memory does not expire
because the form did).

**The wording stays "In this browser, you chose: …"** — `CR-13` still forbids the system holding the choice, and **no
persuasiveness argument moves it to the server.** The line moves **directly under the heading**, above the phase card, so it
cannot be missed.

## CR-D27 — results per option once the countdown ends

**On a closed form, each option shows its result:** a bar, a **whole-number percentage**, and the **count of people**.

**Three rules that make it honest rather than decorative:**

1. **The percentage and the count are text.** The bar is decoration; a screen-reader user loses nothing without it.
2. **The displayed percentages add to 100** when the total is not zero. Rounding must not produce 99% or 101% — the remainder
   goes to the largest count. **A results display whose parts do not sum to the whole is a counting error shown to the
   person as a fact.**
3. **A zero total shows `0%` and `(0 votes)`**, never a division by zero and never a blank bar pretending to be data.

**The source is the existing final-count operation (`13`) — no new operation.** **Only after the form closes**: while it is
open, `CR-11` still gives an administrator the live count and a voter nothing.

## CR-D28 — the sign-out control

**White fill, blue text.** It is a **filled** control on the navy band, measured like every other pairing.

## CR-D29 — the screen says each thing once

**The rule: a statement that repeats what another element already says is removed.** Guidance strips and the honesty
statements stay — **those were asked for and they are not repetition.**

| removed | why |
|---|---|
| the phase **sentence** — *"Voting on this form is open."* | the badge beside it already says **Open for voting** |
| **Opening time** and **Closing time** as two labelled rows | one line: *"Opens 19:59 · Closes 21:00"* |
| the separate **Options** card where the ballot already lists the options | one list, not two |
| any label that repeats its own value | it is its own explanation |

**This is the third pass on the same question and the distinction is now stable:** the notes audit removed *explanations*,
the guidance work added *orientation*, and this removes *repetition*. **Three different jobs; three different answers.**

---

# Sixth review — 1 December 2026 (after `v0.9.0-rc.3`)

| # | The Customer's words | What it is |
|---|---|---|
| **CR-D30** | 注册时也应该要验证码 | **registration must verify the phone number** before the account exists |
| **CR-D31** | 那个 000000 的提示后面说一句提醒管理员配置 api 链接（用红色的字） | the `000000` line returns, **followed by a red reminder for the administrator** |
| **CR-D32** | 右上角 `You are signed in to the account ending +************90` 换成用户名字 | the header names the person |
| **CR-D33** | 初始也要有一个 voting 的表单 | **a voting form exists at first start** |

## CR-D30 — the account does not exist until the number is proved

**This closes a gap `CR-16` left open.** `CR-16` made account creation public and the Customer accepted that the phone is
not verified — **but it accepted that as a *limitation*, not as a design goal.** With the code step in registration, **the
person must control the number before the account exists**, which is what the code has always proved for sign-in.

**The mechanism is the existing one, not a new one:** a **pending registration** holding name and canonical phone and a code;
**operation 19** starts it, **operation 14 changes** to complete it with the code. **`000000` while no provider is active, a
texted random code when one is** — **the same code path, and the same single-use and expiry property** as a started sign-in.
A pending registration is consumed once and cannot be replayed.

**No new refusal code is expected.** A wrong code reuses `wrong_sign_in_code`; a taken number is still `phone_taken` at
start. **If the implementation believes a new code is needed it must say so before adding one**, because the refusal count is
a contract number and every addition moves it.

**The catalogue becomes nineteen.** `TST-37` and `TST-38` Check B move with it, and **Check B must bind operation 19** —
an operation the recording view never sees is an operation the check has stopped covering.

**What this does not change:** the account still does not sign the person in (`CR-16`), and `FR-32` still holds — the only
personal data is a name and one phone number.

## CR-D31 — the reminder, and a colour that is not the delete red

**The `000000` line comes back**, followed by one red line addressed to the administrator:
**"Administrator: set the text-message API in Delivery settings."**

**Two things are being traded here and both are recorded.**

1. **The third-party warning stays removed** (`CR-D22`). What returns is the **fact** that no provider is set, not the
   sentence about who could sign in — **the Customer removed that one and has not asked for it back.**
2. **Red is the destruction colour**, and this is not destruction. The reminder therefore gets a **dedicated attention
   colour**, measured on its surface, and **the delete confirmation keeps the only red**. **A palette with one colour doing
   two jobs is what produced the green-titles defect; the same mistake with red would be worse.**

**This is the only line on a voter's screen addressed to the administrator.** It is acceptable because it is
**instructional, not a claim** — but it must not look like an error or a refusal, and it disappears the moment a provider
is configured.

## CR-D32 — the header says the person's name

**`"You are signed in to the account ending +************90"` → `"You are signed in as Alice Example."`**

**Operation 18's read model gains `name`** for a voter session. **`FR-32` is untouched**: the name is already held, it is the
person's own, and it is shown to that person only. **Long names must not break the header** — visual truncation with the
full value available to assistive technology.

**The masked phone is retained in the model even if the header stops showing it**, because it is the only identifier the
person has and the sign-in screens still use it.

## CR-D33 — a form exists at first start

**A fresh store starts empty, and the first thing a visitor sees is nothing to vote on.** One **demo** form is seeded
**the first time the store is opened**, and the seeding must be:

- **idempotent** — never duplicated;
- **non-destructive** — never re-created if the operator deleted it;
- **inert on a populated store** — never seeded when forms already exist;
- **obviously demo content** — its name must make that unmistakable in a screenshot, because a form called like a real
  election is the sort of thing that ends up in a demo labelled as real data.

**Recorded in `docs/05` and `README.md`**, because a store that seeds itself is a behaviour an operator must know about.

---

# Seventh review — 1 December 2026 (after `v0.9.0-rc.4`)

| # | The Customer's words | What it is |
|---|---|---|
| **CR-D34** | 管理员不需要有 create a voter account 这种功能 | **the administrator's account-creation screen is removed** |
| **CR-D35** | 这个 demo 我没登录没看到投票统计信息啊 | **the demo must show a result without a sign-in** |
| **CR-D36** | — (implied by the above) | **the final count is public once the form has closed** |

## CR-D34 — registration is the public screen only

**The administrator has no "create a voter account" screen, no route and no entry.** It was a convenience route to the
same public operation, and the Customer has decided the convenience is not wanted. **The operation itself is unchanged** —
registration stays public (operations 19 and 14), and the administrator can still register through the same public screen
if they ever need to.

**The screen set drops to eleven.** `TST-37`, the accessibility measurement and the screenshot pack all captured S8 and were
updated; the A33 field-audit floor moved with it, **with a comment saying the floor follows the screen set and is not a
product requirement**.

## CR-D35 / CR-D36 — the demo, and the result without a sign-in

**Two things were wrong and only one of them was the seed.**

1. **The seeded demo could not show a result at all.** One form, open, no ballots. **The seed now creates two:** one open
   for voting and one **closed with six sample ballots**, so the result bars — the thing the Customer wanted to see — are
   there the moment the page loads.
2. **Reading the final count required a sign-in.** That was `CR-11`'s rule as specified. **The Customer asked to see the
   result without signing in, so the rule changes:** the **final count is public once the form has closed**; the **live
   count stays administrator-only**. A closed form's result is a published outcome; an open form's count is a running
   tally that could influence a voter who has not cast yet, and that distinction is why one became public and the other
   did not.

**`AC-30.3` is restated**, and the ordered refusal list for operation 8 loses `not_signed_in` first, because the entitlement
no longer exists: the first thing an anonymous caller can meet is `form_not_found`.

### The bug behind the "broken" demo, recorded because it was real and it was mine

**The seed wrote ISO strings into `opens_at` and `closes_at`, which the schema declares as `INTEGER` epoch milliseconds.**
`phaseOf` compares numbers; a TEXT instant makes every comparison `NaN`, so the phase rule returned `open` for a form that
closed two days earlier and the countdown showed `00:00:00`. **The form was closed, looked open, and produced no result —
three symptoms, one cause, and the cause was a seed that did not match the schema it was writing to.**

**Tests did not catch it because every other form in every test is created through the API**, which writes numbers. **The
seed was the only writer that skipped the API, and it was also the only writer nobody asserted a phase for.**

---

## CR-D37 / CR-D38 — the choice is marked in the list, and it survives the deadline

**The Customer:** *"用户投完要能看到自己投了哪个 同时再点进去访问时也能看到 即便截止了也能看到自己之前选的哪个 用户选了哪个就高亮哪个"* — after
voting, on coming back, and even after the deadline, the person must see which option they chose, **and the row they
chose must be highlighted**.

**What already existed:** the line *"In this browser, you chose: <label>"*, in the browser's `localStorage`, surviving a
refresh and a closed form (`CR-D23`, `CR-D26`).

**What was missing is the marking.** The row is now marked in **both** places a person meets their own choice:

| where | how it is marked |
|---|---|
| the ballot list, before the form closes | the row gets an accent border and the words **"your choice"** |
| the final-count rows, after it closes | the same border on the result row, and the same words |

**The mark is not colour alone**: a border, a word, and the row's own accessible text. A person who cannot distinguish the
accent still reads **"your choice"** on the row, and a screen reader reads it as part of the row.

**The ballot card also says it in words**: *"This browser remembers casting a ballot on this form. The option you chose is
marked below."* — **"in this browser"** for the same reason the memory line has it: `CR-13` forbids the system holding the
choice, and a sentence implying a record would contradict the no-receipt statement two lines below.

**And one duplication removed while looking at it:** the closed form showed **"Options" and "Final count" listing the same
options twice**. `CR-D29` had already suppressed that for a signed-in reader; `CR-D36` made the final count public, so the
duplicate was there for everyone. The Options card is now hidden whenever the final-count rows carry the options.

---

## CR-D39 — after voting, the ballot control looks the way the record really is

**The Customer:** *"投完票后 your choice 前面的圆圈也该选上 同时不能再点别的圆圈 也不该能再点 cast ballot（变成灰色）"* — after voting, the
radio beside **your choice** must be selected, the other radios must not be selectable, and **Cast ballot must be disabled
and grey**.

**Two of the three were real inconsistencies between what the page showed and what the system would do.**

| the page before | the system would have |
|---|---|
| **no radio selected** under a row marked "your choice" | the account has already voted; a second ballot is refused |
| **other radios selectable** | pressing cast would be refused `already_voted` |
| **Cast ballot enabled** | the same refusal |

**A marked row above an unchecked circle reads as "maybe".** The page was advertising three choices and a live button for a
decision that was already final, and the server was the only thing that knew it — which is exactly the asymmetry `CR-D25`
fixed for the header and this fixes for the ballot.

**The rule, now stated once for both places:** **once this browser records a ballot, the ballot control takes the shape of
the record** — the remembered option is **selected**, every option is **disabled**, and the action is **disabled and grey**.
It is not a hint and not a preference: the control stops offering what the system will not accept.

**And it is still the browser's knowledge, not the system's.** `CR-13` forbids the server knowing the choice, so the
disabled state is derived from the same `localStorage` memory as the marking (`CR-D38`). **On a device that did not cast,
the form stays live and the server still decides** — which is why `already_voted` remains a real refusal and is still
tested.

---

## CR-D40 — the date, everywhere, in one format

**The Customer:** *"Opens 19:39 · Closes 20:39 写清年月日"* — write the year, month and day.

**`CR-D29` folded two labelled rows into one line and lost the date doing it.** A line reading `Opens 19:39` cannot tell a
person whether that is today, tomorrow or last month, and on a form that opens in two days it is actively misleading.

**The fix is one formatter for the whole interface**, not a patch on one line:

```
Opens 1 Dec 2026, 20:54 · Closes 2 Dec 2026, 21:54
Closing time: 2 Dec 2026, 21:54 (Asia/Shanghai)
```

**And it closes a defect that had been recorded and not fixed since the second round.** `localTime` used
`Intl.DateTimeFormat(undefined, …)`, which follows the **operating system's locale** — so a Chinese Windows install rendered
`2026年12月1日 21:00` **inside an English interface**, and `docs/09` had carried it as a known cosmetic inconsistency. The
format is now **explicit** (`en-GB`, day/month-short/year, 24-hour) and identical on every machine.

**A locale-derived format is not a neutral default; it is a decision made by the machine the page happens to run on**, and
this interface had been making that decision differently on different machines since the interface existed.

---

## CR-D41 / CR-D42 — the form window was never checked, and the administrator landed on a door

**The Customer:** *"Opens 4 Dec 2026, 23:03 · Closes 1 Dec 2026, 23:03 时间有问题不能有这种"* and *"admin 登入后要直接跳转到 vote form
主界面"*.

### CR-D41 — a form whose closing instant is before its opening instant existed

**The interface displayed `Opens 4 Dec 2026, 23:03 · Closes 1 Dec 2026, 23:03` because the system created exactly that form.**
Nothing anywhere checked the two instants against each other: not the request shape, not the service, not the schema.
**`G-6` in the design had noticed the value and decided the phase rule would treat it as "never opens" — and then the design
invented no rule for it, which is why a form that can never open was allowed to exist and then displayed backwards.**

**Now refused at both places it can be introduced:**

| where | check | answer |
|---|---|---|
| **create** a voting form | the request shape compares the two instants | `400 input_error`, detail `body.closes_at: closing_time_not_after_opening` |
| **change the closing time** | the service compares the new value with the **stored** opening instant | refusal **`closing_time_not_after_opening`** (409) |

**The new refusal takes the code count from sixteen to seventeen**, and the client says which field is wrong rather than
"one of the values", because **the window is the one value a person is most likely to get wrong and the generic message
leaves them to guess.**

**A store written by an earlier build may still contain such a form.** The remedy is to fix the closing time through the
administrator screen; the refusal prevents new ones, not old ones.

### CR-D42 — signing in is a door, not a destination

The administrator used to land on a *"You are signed in as administrator"* screen with a **Continue** button. **A screen
whose only content is confirmation and one button is a room between two rooms.** Signing in now navigates straight to the
voting forms list, and the header carries the state text — which is where a person expects to find it.

