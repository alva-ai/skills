# feat(alva): confirm the directions Alva was unsure of before publishing a Thesis

## 1. Background and current state

PRD thesis 36689 ("我看好小米汽车业务的增长潜力…") was published by the Agent with 1810.HK stored as no direction. Alva's direction judgment had answered `none` at confidence 0.31 and 0.52, and the skill published `returnPreview.stances` without knowing the answer was a guess. alva-backend (`2026-12-15-thesis-direction-confirm.md`) now reports such answers. alva-gateway exposes them as `returnPreview.uncertainAssetIds` from `alva thesis asset-candidates`.

## 2. Behavior

The Thesis reference documents `uncertainAssetIds`. The preview marks each uncertain stance “（方向待确认）” / "(direction to confirm)" and asks the author. Publication waits until the author confirms the preview or corrects the direction through the existing correction rule. A missing or empty list means every stance is confident, so older backends behave as before.

## 3. Decisions

This is guidance only. The CLI passes the field through unchanged, so Toolkit does not change.

## 4. Change

- `skills/alva/references/thesis.md`: one `returnPreview` bullet.
- `evals/alva-skill-docs/cases.json`: `target.thesis-create-preview-card` asserts it.
- `evals/alva-skill-docs/final-report.md`: regenerated.

## 5. Verification

- `node evals/alva-skill-docs/skill-doc-eval.mjs --skill-dir skills/alva --out evals/alva-skill-docs/final-report.md`: 74/74 cases, 1317/1317 checks.
- `node --test evals/alva-skill-docs/durable-agent.test.mjs`: 5/5.
- `node evals/alva-skill-docs/mutation-smoke.mjs --skill-dir skills/alva`: 250/250.

## 6. Human decisions

The owner approved it on 2026-12-15.

## 7. Outcome

See the PR.

## 8. Remaining work

Ship as a hotfix on the PRD line (v1.56.1 + this change) after the alva-backend and alva-gateway releases.
