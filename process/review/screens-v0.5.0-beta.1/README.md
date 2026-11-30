# Screenshots of `v0.5.0-beta.1`

The delivered browser client, captured from the delivered server by `tests/browser/capture-screens.mjs`
in a real Chromium browser. **Reproduce with** `node tests/browser/capture-screens.mjs` — nothing here is
hand-taken, so the pack can be regenerated at any commit and compared.

These are kept because the paper compares this project's first usable version against the first version
produced by wishing at a single agent, on **functional completeness**. That comparison is only worth anything
if the evidence for it is reproducible and dates to a known build.

| File | Screen | What it shows |
|---|---|---|
| `01-s1-voting-forms.png` | the public home | the public home: every form with its phase |
| `02-s2-form-open.png` | an open form | an open form: phase, countdown, options, and the sign-in route |
| `03-s2-form-not-open.png` | a form whose opening instant is in the future | a form whose opening instant is in the future |
| `04-s2-form-closed.png` | a closed form | a closed form: no cast control, no countdown running |
| `05-s4-administrator-signin-success.png` | administrator signed in, header remembers it | administrator signed in, header remembers it |
| `06-s3-voter-signin-step1.png` | step one | step one: the phone number, with the not-verified statement |
| `07-s3-voter-signin-step2-code.png` | step two | step two: the simulated code on screen, with its statement |
| `08-s2-cast-recorded.png` | the confirmation | the confirmation: recorded, and no receipt and no confirmation number |
| `09-s2-refusal-already-voted.png` | the second attempt refused, while the page cannot say who voted | the second attempt refused, while the page cannot say who voted |
| `10-s2-live-count-administrator.png` | the same form as administrator | the same form as administrator: the live count section |
| `11-s5-create-form.png` | creating a form | creating a form: name, opening, closing, ordered options |
| `12-s6-manage-form.png` | managing an open form | managing an open form: options frozen, closing time still editable |
| `13-s7-delete-form.png` | the delete confirmation states the ballot protection first | the delete confirmation states the ballot protection first |
| `14-s8-create-account.png` | creating an account | creating an account: a name and exactly one phone number |
| `15-s9-reissue.png` | the re-issue screen says there is no list and no code shown | the re-issue screen says there is no list and no code shown |
| `16-s10-problem.png` | the problem page | the problem page |
