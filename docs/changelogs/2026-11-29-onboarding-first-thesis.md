# feat(alva): first-Thesis onboarding rules in the thesis reference (v1.38.0)

本地记录。主记录：mono-meta `docs/changelogs/2026-11-29-thesis-first-onboarding.md`（D4、D12）。
配套改动：alva-ai/alva-backend（onboarding 在 Alva Agent 频道进行；从 onboarding 页发出的
消息带 `first_thesis_onboarding`，后端给这一轮加固定的 system reminder）。

## 改了什么

- `references/thesis.md` 新增一节 "Onboarding first Thesis"，只对 onboarding 的那一轮生效：
  用户消息带后端加的 system reminder（说明这条消息来自 App 的第一条 Thesis onboarding 页）。
  同一个对话里不带 reminder 的轮次就是普通轮次（以后在 Alva 页签接着聊也一样），不套用本节。规则来自产品（Zet，2026-11-29）：
  - 求快：按用户的话起草；用户没要求就不先查资料；没核实的前提写进 Notes；最多问一个问题。
  - 聊偏了拉回来：简短回答后拉回这条 Thesis。
  - 用户点 "Start from one of the examples" 时：用 `alva thesis get` 读 App 展示的参考
    Thesis，帮用户选一条改成他自己的观点，不把别人的正文当作用户的发出去。
  - 预览：以 “要我发布吗，还是再改改？” / "Want me to publish it, or change
    anything?" 结尾，按钮 “发布” / "Publish" 和 “再改改” / "Change something"
    （替代 "Publish this version" / "Edit"）。固定文案按本文件惯例中英成对给出。
  - 发布后：先说 “已发布。我已经开始为它阅读资料，模拟收益从今天开始计算。” /
    "Published. I'm already reading sources for it, and its simulated return
    starts today."（只有收益跟踪为 `ON` 时才说模拟收益那半句；`OFF`，或没有多空标的
    的 `UNSET`，都去掉），再出 Thesis 卡片；
    不提下一步、不给其他建议、不给 `open_url` 按钮。
  - 发布失败：一两句话说明原因，重新给出预览。
- 原有两处规则写明例外：预览按钮那段之后加一句 onboarding 用本节的按钮文字；
  Created Thesis preview 的 `open_url` 写明 onboarding 轮次除外。原句保留，现有
  变异用例 `thesis-actions-scoped-to-preview` 不用改。
- 版本 v1.37.1 → v1.38.0（`SKILL.md` 与 `cases.json` 的 mainline 版本断言一起改）。
- 评测：新增用例 `target.thesis-onboarding-first-thesis`；新增变异
  `thesis-onboarding-offers-open-url`（onboarding 规则改成给 `open_url` 时，新用例应失败）
  、`thesis-onboarding-sticks-to-the-conversation`（规则改成"对话里出现过 onboarding 就一直沿用"时，新用例应失败）
  和 `thesis-onboarding-return-clause-unless-off`（模拟收益那半句改成“只要不是 `OFF`
  就说”时，新用例应失败）。

## 验证

- `node evals/alva-skill-docs/skill-doc-eval.mjs --skill-dir skills/alva`：无失败用例
  （139/139 cases、1789/1789 checks），新用例 PASS。
- `node evals/alva-skill-docs/mutation-smoke.mjs --skill-dir skills/alva`：131 PASS，退出码 0。
- `node --test evals/alva-skill-docs/durable-agent.test.mjs`：通过。

## 上线

先发 sandbox-agent-ts（叠加层），再发这个 skill 版本并经 sdk-monorepo 同步、推 PRD、
更新 PRD 的 `CUBESANDBOX_SKILL_RELEASE`。叠加层没上之前，本节不会被触发。
