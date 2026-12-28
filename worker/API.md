# Dot Task Dashboard data contract

This private Site displays the last confirmed records from actual reported work.
The Site itself does not run agents or read their internal sessions, and creating
a task only creates a queue record.

## Access

Sites authenticates visitors and MCP callers. The backend uses the
`oai-authenticated-user-id` Site-scoped header as the database owner key for
every operation. No caller can supply an owner ID in body parameters.
Browser mutations also require JSON content and same-origin Origin. Site
access must remain private. Anonymous MCP discovery/listing reveals only
schemas; tool calls require the identity header. Hosted verification must
confirm browser and MCP see the same owner scope.

## Browser API

- GET `/api/snapshot`: owner records as JSON.
- POST `/api/tasks`: `{title, description?, project_id?, priority?, request_id?}`.
  Stable request_id makes retries idempotent. Creates queued status, not a run.
- PATCH `/api/tasks/{id}`: `{priority?, action?: "approve"|"rework", request_id?}`.
  Approve/rework requires review/needs_input/done. Rework moves back to queue.
  Other task mutations are unavailable from the browser.
- Writes return `{task, verified:true}` after readback, failures `{error}` and
  appropriate 4xx/5xx status. Updates reject concurrent stale versions.

Snapshot arrays: `projects`, `agents`, `tasks`, `automations`, `events`;
`meta.updated_at` is time of the last successful write/check, not heartbeat for
all agents. Each record's `updated_at` is actual supplied observation timestamp,
or null if unavailable. UI must show stale/unknown rather than simulate work.

## MCP

Stateless JSON-RPC POST /mcp, standard server/discover, tools/list, tools/call.
Tool results contain text JSON and structuredContent. Tools:

- `get_snapshot {}` read owner records.
- `create_task {title, description?, project_id?, priority?, request_id?, id?, due_at?, scheduled_at?}` creates queue record.
- `update_task {id, ...fields}` or `{id, patch:{...fields}, actor?, action?, detail?, result_url?, event?}`.
  Explicit verified status updates acknowledge owner decisions. Appends audit event.
  Omitted patch fields preserved.
- `sync_snapshot {projects?, agents?, tasks?, automations?, events?}`: bulk upsert
  stable external IDs; never delete records, skip existing tasks created by user;
  older/unknown timestamps cannot overwrite known newer timestamps.
  Browser priority overrides preserved. Approve/rework status remains until
  explicit update_task status acknowledgment. Event IDs deduplicated.
  Returns `{verified:true,upserted,snapshot}`, where upserted counts attempted
  records which are confirmed to exist (not number of changed rows).
- `upsert_project`, `upsert_agent`, `upsert_automation`, `append_event`:
  equivalent single-record sync operations.

Record shape used by sync_snapshot:

```json
{
  "projects": [{"id":"project-demo","name":"Example","updated_at":"2026-12-28T00:00:00Z"}],
  "agents": [{"id":"agent-demo","name":"Оркестратор","role":"Координатор","status":"working","current_task_id":"task-demo","updated_at":"2026-12-28T00:00:00Z"}],
  "tasks": [{"id":"task-demo","title":"Example","description":"Example","project_id":"project-demo","project":"Example","status":"review","priority":"normal","agent_id":"agent-demo","agent":"Оркестратор","updated_at":"2026-12-28T00:00:00Z","due_at":null,"scheduled_at":null,"result":null,"source_url":null,"steps":[{"id":"step-a","title":"Example","state":"done","assignee":"Оркестратор","depends_on":[]}]}],
  "automations":[{"id":"automation-demo","title":"Example","state":"scheduled","next_run_at":"2026-12-29T00:00:00Z","last_run_at":null,"summary":null,"source_url":null,"updated_at":"2026-12-28T00:00:00Z"}],
  "events":[{"id":"event-demo","task_id":"task-demo","actor":"Оркестратор","action":"updated","detail":"Example","created_at":"2026-12-28T00:00:00Z","result_url":null}]
}
```

Examples above document schema only; do not seed invented records into hosted Site.
IDs are stable ASCII, no spaces, max 180 chars. All times ISO-8601 with timezone,
normalized UTC. Optional times may be omitted or null; event created_at mandatory
for sync. Task states: queued, working, review, needs_input, done, blocked, paused.
Priority: low, normal, high, urgent. Agent states: idle, working, waiting, done,
blocked, offline, unknown, review, paused. Automation state: scheduled, running,
completed, failed, paused, disabled, unknown, active, finished, no_update.
Steps state uses task status values, depends_on is a list of existing IDs within
that task; DAG validation rejects self-dependency, missing IDs, cycles.
Task snapshot additionally includes `origin` (user/sync), `source_updated_at`
and `decision_at`; these identify imported vs user-created records and latest
acknowledged source updates.

Do not send personal records, credentials, secret links, or private transcripts.

## V3 queue and owner settings

Migration `0001_queue_identity.sql` adds owner_name, queue-request/claim markers,
immutable original request_text and optional automation detail fields. Existing
records remain; only the already queued tasks whose historical creator event
explicitly records a browser owner creation are backfilled as launchable.
`demo-nonlaunchable` and its user-prefixed counterpart are excluded.

- Browser POST `/api/tasks`: a single `description` field can contain the complete
  owner request (maximum 12000 characters, not silently shortened). Optional
  title is a caption; if omitted, the first line becomes a caption up to 240
  characters. The original content is stored as `description` and immutable
  `request_text`. MCP update_task can later update title/project/steps/results
  but cannot replace the original browser request text.
- Browser rework explicitly requests another run, including for an imported
  reviewed task. Other imported queued tasks and MCP-created records do not
  become launchable solely by sync or MCP create. Browser approve clears the
  launch marker. No action may bypass ordinary approval for external effects.
- Native MCP `claim_next_task {request_id,agent_id?}`: request_id is a fresh,
  stable ASCII identifier (up to 150 chars) for one real automation wake.
  One atomic D1 batch performs selection, CAS, and creation of a durable
  `claimed` audit event. Priority urgent > high > normal > low, older tasks
  first within same priority; future scheduled/paused/blocked and test tasks
  excluded. Optional agent_id must exist for this owner. Successful result
  `{verified:true,task}` gives the existing task set to working. Empty
  `{verified:true,task:null}` means no eligible work. Repeated used request_id
  returns no executable task and `already_claimed:true`. Never re-run a task
  on retries; do not automatically recycle old working tasks. If a wake
  crashes after claim, review/resolve the record deliberately rather than
  assume execution. A claim does not itself run code or cause external effects.
- Use existing MCP `update_task` for observed steps/status, result or needs_input.
  The agent should update the same task ID and verify result. Source sync
  cannot clobber a pending owner rework or in-flight claim.
- `set_owner_name {name}`: authenticated MCP fallback; read it as
  `meta.owner_name` in snapshot. An explicit saved owner name takes precedence. Otherwise use the Site's documented verified full-name
  request header, when present, decoding percent-encoded UTF-8
  only if its declared encoding matches. History records the resolved actor
  at the moment of action; prior historical actor strings are not rewritten.
- Optional automation fields `schedule_text` and `last_result` carry factual
  schedule/result; omitted values preserve existing detail. Optional step
  `result` and `result_url` carry actual result text/link (HTTP/S only).

- Agent `current_action` is optional factual observed action text (maximum 1000 characters). Omitted or null on a newer agent status upsert clears the field to avoid displaying a stale phase; rejected older updates leave newer facts unchanged.
