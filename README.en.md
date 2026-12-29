[Русский](README.md) · [English](README.en.md)

# Dot Task Dashboard

**AI agent task dashboard with an animated team office.** A reusable V5.0 template displaying reported, confirmed progress instead of simulated work. Designed for desktop and mobile browsers.

## Features

- Command center: seven stable roles and customizable characters, animations linked to observed agent states, compact task summary, and actual progress based on completed steps.
- Tasks: list and Kanban, search and filters, four priority levels, a dependency graph, review and rework.
- Projects: counts by state, completion percentage, attention indicators, assignees.
- Schedule: observed automation details and links to the configured source. History: audit events with resolved actors.
- Appearance: original forest and slate-blue styles, local vector character settings, and custom WebP theme packs with a palette and eight poses. A character can represent multiple roles without altering data or assignees.
- API and MCP: read and synchronize confirmed records, create tasks, atomically claim the next eligible user task, and report outcomes. Owner-scoped isolation.

## Run locally

Use **Node.js 22.13+** for built-in SQLite (Node 24 LTS recommended). No third-party npm dependencies are required.

```sh
npm run build
npm run validate
npm test
npm run dev
```

Open `http://127.0.0.1:3000`. For a different port use `npm run dev -- --port 3001`. The in-memory demo contains **synthetic fixtures** and resets on restart. This is not an internet-facing production server: its identity is simulated, and it binds only to loopback. Do not expose the preview through tunnels.

## Bring your own theme and characters

The classic theme is always available. Import the original neutral sample:

```sh
npm run theme:import -- ./examples/neutral-theme
npm run build
npm run dev
```

Select **Neutral Studio** in the theme picker. For a custom pack, copy `examples/neutral-theme` into a new folder, edit `theme.json`, and replace the images. Then run `npm run theme:import -- ./my-theme` with your folder path.

- `theme.json` defines `schema_version: 1`, a unique ASCII slug `id`, `name`, all `palette` tokens as `#RRGGBB`, and 1–7 `characters`. Reserved IDs: `classic`, `forest`, `slate`.
- Each character has `id`, `name`, `agents`, and `effect` (one of `navigation`, `gear`, `science`, `check`, `dots`, `scan`). Each stable role must be represented exactly once: `orchestrator`, `hq-architecture`, `hq-interface`, `hq-testing`, `hq-marketing`, `hq-copy`, `hq-analysis`. Multiple roles can share a character.
- In `assets/<character-id>/`, provide eight WebP files: `idle.webp`, `think.webp`, `search.webp`, `work.webp`, `verify.webp`, `done.webp`, `neutral.webp`, `avatar.webp`. Recommended scene size is 640×448, with a square avatar. Limits: 512,000 bytes per file, 3 MB per pack, 4.5 MB combined installed theme images.
- The importer validates the schema, palette, roles, and files; it refuses to overwrite an existing theme. It installs into `worker/themes/<id>/`. Rebuild and, for a connected Site, deploy through the supported workflow.
- Themes change presentation and character labels only. Tasks, stable IDs, actual roles, step results, audit history and permissions are unchanged. Use your own or appropriately licensed artwork. Do not include personal data or third-party characters without permission.

## Deploy with ChatGPT Sites

Requires access to Sites with Server Worker, D1 and Site MCP capabilities. This source template is not a registered or deployed Site.

1. Create **your own new private Site**, with a Worker ESM project based on this source. Never reuse someone else's identifiers, access or data.
2. Use the supported Sites tooling to assign the new Site's project ID to `.openai/hosting.json`, bind D1 to `DB`, and enable the `mcp` capability (see `.openai/hosting.example.json`). The real configuration is intentionally excluded from Git.
3. Build and run the tests. Deploy `dist/server/index.js`, `dist/drizzle/`, and the new project's configuration through the supported Sites workflow. Run migrations through the host's supported process, not at request time.
4. Keep access private. If the host provisions the Site App / MCP plugin, connect it to your assistant using the supported connection flow.
5. Confirm the browser and MCP use the same owner Site identity, unauthorized accounts cannot see records, and MCP tools genuinely work. Only then enable live synchronization.

Sites and plugin availability depends on your account and platform. The local demo is available independently. An alternative production host requires trusted authentication, a D1-compatible data layer, and deployment-specific integration; the preview is not meant for that purpose.

## Connect real data

See the [API and MCP contract](worker/API.md). `/api/snapshot` reads owner records and `/api/tasks` creates queue entries. Site MCP exposes tools including `get_snapshot`, `sync_snapshot`, `update_task`, `claim_next_task`, and `set_owner_name`. Provide stable ASCII identifiers, verified states, UTC timestamps, steps, dependencies, assignees and optional result links. Dates are displayed in the browser timezone.

Typical flow:

1. Connect a trusted executor to the Site MCP server.
2. Call `sync_snapshot` with observed facts from your own source.
3. Create a task in the UI; on a separately scheduled check, the executor atomically calls `claim_next_task` with a unique stable check ID.
4. The executor performs the real work under normal approval policies; report verified steps and results using `update_task`. Handle interrupted execution deliberately rather than automatically repeating an action.
5. Never synchronize private transcripts, credentials, sensitive content, or data belonging to other users.

**Updates:** the open visible page polls the database every 30 seconds while no dialog is open. Active observations older than 15 minutes are not animated as current work, but confirmed waiting, review and completion states persist with the age of the last observation. Overall snapshot freshness is tracked separately. Database polling itself does not call an LLM or consume model tokens.

**Limitations:** the dashboard cannot see internal assistant sessions, tokens or telemetry, and is not an AI execution engine. It is not real-time telemetry; displayed states reflect the last reported observation. Creating a queue entry does not automatically run an agent. Real autonomous execution needs accessible MCP tools, a separately configured trusted executor or schedule, appropriate permission and verification. No LLM API or subscription quota is included. Demo data must never be seeded in production. Do not commit real user data, secrets, private links, personal profiles, project IDs, or audit history.

## Structure

- `worker/ui.html`: interface and task management.
- `worker/mascots.js`, `worker/mascots.css`, `worker/assets/rooms.webp`: original vector characters and room artwork.
- `worker/theme-runtime.js`, `worker/theme.css`, `scripts/theme-import.mjs`: WebP theme presentation and importing.
- `worker/preferences.*`: theme and local personalization.
- `worker/api.mjs`, `worker/index.js`: Worker, browser API and MCP.
- `drizzle/`: D1 migrations; `scripts/`: build tools; `tests/`: offline tests.

All artwork is local, with no CDN or third-party packages. See [ASSETS.md](ASSETS.md) before reuse. The project code, documentation, and original artwork are provided under the [MIT License](LICENSE), to the extent the copyright holder has rights: use, modify, and distribute them, including commercially, while preserving the copyright and license notice. No rights to third-party products, trademarks or services are granted.

[Русская документация](README.md)
