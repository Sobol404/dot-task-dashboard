# V3 independent manual acceptance
Managed local Sites preview, synthetic D1, no production secrets or mutations.

- [ ] 360/393/430/1280 CSS widths: document scroll width <= client width, no card clipping, all five navigation targets usable.
- [ ] Synthetic owner name and seven role cards; fresh working vs idle vs stale; animation only appropriate to observed state, reduced-motion override. Agent progress ring uses actual assigned steps, unknown = —; stale pointer does not expose old work as current. Shared task 2/3 total vs own ring 2/2. No-step task has no invented progress. Avatar click opens correct agent details.
- [ ] Compact status segments baseline counts correspond to synthetic snapshot; click filters by correct statuses; expand/collapse does not change counts.
- [ ] Tasks tabs 5, search, expandable project/priority filter panel, combined search and filters, list/Kanban and status counts. Clear/reset works; no overflow outside local board scroller.
- [ ] New Task single text entry; raw multiline/cyrillic text and whitespace preserved exactly as title/description defined by backend contract. Priority defaults normal. No hidden artificial extraction. Saved task seen on another frame after refresh.
- [ ] Priority click/swipe autosaves; controls reflect D1 readback; no duplicate request after retry. Simulated preview failure: old priority remains or explicit failure appears, never optimistic success if API fails.
- [ ] Project progress derived from actual tasks/steps and empty project no fictional progress. Review/attention/blocked visuals distinct and labeled, clickable target not implied by glow alone.
- [ ] DAG graph exact node count and edges, selectable node reveals its own title/assignee/status/dependency facts only, correct distinction from aggregate progress.
- [ ] Automation internal detail modal, external edit link only if valid existing source_url, no invented edit controls for internal automations. No external navigation necessary in QA.
- [ ] Review approve and return/rework actual persisted state + audit. History localized. Queue/claimed state reflects actual agent CAS claim, not browser-created working status.
- [ ] Error path explicit; stale observations not refreshed or silently faked. Modal closure, keyboard focus and scroll behavior.


## V3.1 regression
- [ ] Tasks at 606 CSS px: five status tabs + project/priority selectors; no «Точный статус» or select#status-filter, exact segment filters retained only when explicitly reached from expanded HQ summary; clear via any tab. Verify counts for attention group (4), precise review (2), and then tab attention again.
- [ ] HQ at 360/393/696/1280 CSS px: collapsed summary initially compact; click obvious expand control, confirm exact statuses; collapse; repeat; Enter/Space keyboard; refresh and return to HQ, state/control consistent. aria-expanded matches visual state; no navigation or unrelated click.
- [ ] Projects avatars at 360/393/696/1280: pointer hover and keyboard focus display compact tooltip with only name/role, safe positioning; tap/click opens tooltip only, not modal or navigation; click outside dismisses; project card click navigates task list. Rightmost/leftmost tooltip stays in viewport, no body overflow. Test click/focus Escape as applicable.
- [ ] 29 regression tests; quick task creation/priority/detail controls smoke, preview only.


## Release preferences
- [ ] Settings available on mobile and desktop. Theme choice updates the palette and persists across reload.
- [ ] Configure each character name and appearance; no change to the server's agent ID, actual status, or audit history.
- [ ] Custom labels render as text, not markup; hostile storage values are normalized.
