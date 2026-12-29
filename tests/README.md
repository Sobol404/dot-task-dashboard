# Dot Task Dashboard acceptance
Independent smoke and integration tests. Tests use only synthetic data in Node.js / SQLite memory; no live credentials, external services, or publication. Do not run as a hosted migration.

`node --test tests/acceptance.mjs`

Browser acceptance checklist (when managed Sites preview is available):
- 360×800 and 393×852: no horizontal page overflow; bottom navigation reachable; office is collapsible; no large empty hero or tiny text.
- Штаб: actual counts derived from records; empty snapshot never creates demo values; stale agents distinguish "Статус не обновлён" from running.
- Tasks: list/board, query/filter, creation, priority modification, review/return, task description and task detail. Each write survives reload and appears in the server readback.
- Complex task detail: dependencies graph with actual edges/steps, assignees and state; simple detail doesn't pretend progress. Cycle/missing-node data cannot crash view.
- Проекты: actual group counts; Расписание: next execution UTC shown in owner's zone, read-only; История: who, when, output/verification links.
- Keyboard tab, Escape/dialog, visible focus, label controls; touch targets; reduced-motion.
- Failure paths: offline/fetch error, no optimistic success; pending write prevents duplicate submissions; unsafe input renders as text.
- Authentication negative test: unauthenticated data access and write requests denied; cross-origin browser writes denied, even when spoofing user identity in body; no arbitrary external requests.


For detailed V3.1 visual acceptance see [v3-browser.md](v3-browser.md).

V5 adds `freshness-v5.mjs` for distinct snapshot/active observation freshness and `theme-v4.mjs` for original sample pack import, rejection of invalid themes, serving asset bytes and role identity. Run `npm run build && npm run validate && npm test` on a clean checkout.
