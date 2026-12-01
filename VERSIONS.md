# Versionning policy — Semantic Versioning 2.0.0

This project tags its software with **SemVer 2.0.0** and nothing else. A version number is a claim about what a user
can rely on, so the rules below say exactly what each part of the number means here.

---

## 1. The number

```
MAJOR . MINOR . PATCH  [ -PRERELEASE ]   e.g.  0.5.0-alpha.1
```

| Part | Bumped when | In this project |
|---|---|---|
| **MAJOR** | an incompatible change — someone who integrated the previous version must change their code | becomes **1** at acceptance; a breaking API change after that bumps it |
| **MINOR** | a **new capability** is delivered that users can rely on, without breaking the previous one | the interface becoming usable is `0.1 → 0.5`; closing the acceptance gaps is `0.5 → 0.9` |
| **PATCH** | a fix with no change to behaviour or interface | defect fixes between milestones |

**The leading zero is not decoration.** `0.y.z` means **the software is not stable and the interface may still
change**. Everything before acceptance lives in `0.y.z`. `1.0.0` is a promise, and this project does not make it until
the Group Leader accepts a round.

---

## 2. The pre-release ladder

A version under test is tagged with where it is in the ladder, because "is this finished?" is the question a reader
most needs answered and the number is the cheapest place to answer it.

| Tag | Meaning | What changes | Who may use it |
|---|---|---|---|
| **`-alpha.N`** | **incomplete** | features are still being added; interface may change without notice | the delivery team |
| **`-beta.N`** | **feature complete** | **no new features**; only fixes; the interface is frozen for review | the Group Leader, the reviewers |
| **`-rc.N`** | **release candidate** | only defects that would block acceptance | the Group Leader |
| *(no suffix)* | **released** | — | everyone |

The ladder is ordered: `alpha < beta < rc < release`. `N` starts at 1 and increments per published build at that
stage.

**The rule that gives the ladder meaning:** a `-beta` may not gain a feature. If a feature has to be added, the version
goes **back to `-alpha`** and the beta sequence restarts. An honest downgrade is worth more than a beta that keeps
growing, because the whole point of `beta` is that a reviewer knows what they are looking at will not move under them.

---

## 3. How a version is published

1. The delivered commit is tagged **annotated**, named `v<version>` — for example `v0.5.0-beta.1`.
2. `src/server/package.json`'s `version` field **equals the tag without the leading `v`** — `0.5.0-beta.1`.
3. The tag message says what the build is, what it is not, and what is known not to work.
4. The server prints its version at start-up, so "which build am I looking at" is answerable from the running system
   rather than from memory.
5. Tags are pushed. **A version that exists only on one machine is not published.**

---

## 4. What is *not* versioned this way

| Artefact | How it is identified | Why not SemVer |
|---|---|---|
| the requirements, the specification, the architecture, the data model, the system and software specifications, the UX design, the verification design | **revision number** — `docs/01` v4, `docs/02` v2.0, `docs/06` v1.1 | a document is *revised*, not *released*; there is no "interface" for a reader to be broken by |
| the decision records | **never renumbered** — `ADR-001` … `ADR-012`, amended in place | `ADR-008` gaining an amendment is the same decision maturing, not a new decision; renumbering it would break every cross-reference |
| process artefacts (journal, logs, round reports) | **append-only, by entry number** | they are a record of what happened, not a thing to be versioned |

---

## 5. The versions of this project

| Version | What it is | Requirements met? |
|---|---|---|
| `v0.1.0-alpha.1` | the server only, no interface: 14 operations, 8 tables, both boundary checks with recorded failing runs, 155 tests. **No interface.** | **No** — a person cannot vote |
| `v0.5.0-beta.1` | **delivered and tagged `prototype-1`** — the eleven-screen interface; this is the round-1 prototype | **yes, for the prototype** |
| `v0.6.0-beta.N` | **in progress** — the Vue client and the four accepted customer changes: `CR-16` self-registration, back navigation, the calling-code selector, the visual design | under verification |
| `v0.9.0-rc.N` | acceptance gaps closed, only blocking defects accepted | under review |
| **`v1.0.0`** | **accepted** | **yes** |

**`v0.1.0-alpha.1` is deliberately not `v0.1.0`.** The server is finished work, but the product is not: the
requirements are not met until a person can sign in, vote and see the result in a browser. Labelling it `v0.1.0` would
be a number claiming more than the build delivers.

---

## 6. Why this is written down

A version number is the cheapest claim a project makes and the easiest to make dishonestly. Writing the rules down
**before** the tempting moment — the moment a half-built thing could be called a release so the round can close — is
the only time they cost nothing to keep.
