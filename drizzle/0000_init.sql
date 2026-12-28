CREATE TABLE hq_meta (
  owner_id TEXT PRIMARY KEY NOT NULL,
  updated_at TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE hq_projects (
  owner_id TEXT NOT NULL,
  id TEXT NOT NULL,
  name TEXT NOT NULL,
  updated_at TEXT,
  PRIMARY KEY (owner_id,id)
);
--> statement-breakpoint
CREATE TABLE hq_agents (
  owner_id TEXT NOT NULL,
  id TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'unknown',
  current_task_id TEXT,
  updated_at TEXT,
  PRIMARY KEY (owner_id,id)
);
--> statement-breakpoint
CREATE TABLE hq_tasks (
  owner_id TEXT NOT NULL,
  id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  project_id TEXT,
  project TEXT,
  status TEXT NOT NULL CHECK (status IN ('queued','working','review','needs_input','done','blocked','paused')),
  priority TEXT NOT NULL CHECK (priority IN ('low','normal','high','urgent')),
  user_priority TEXT CHECK (user_priority IS NULL OR user_priority IN ('low','normal','high','urgent')),
  agent_id TEXT,
  agent TEXT,
  updated_at TEXT,
  source_updated_at TEXT,
  decision_at TEXT,
  due_at TEXT,
  scheduled_at TEXT,
  result TEXT,
  source_url TEXT,
  steps_json TEXT NOT NULL DEFAULT '[]',
  origin TEXT NOT NULL DEFAULT 'sync' CHECK (origin IN ('user','sync')),
  PRIMARY KEY (owner_id,id)
);
--> statement-breakpoint
CREATE TABLE hq_automations (
  owner_id TEXT NOT NULL,
  id TEXT NOT NULL,
  title TEXT NOT NULL,
  state TEXT NOT NULL,
  next_run_at TEXT,
  last_run_at TEXT,
  summary TEXT,
  source_url TEXT,
  updated_at TEXT,
  PRIMARY KEY (owner_id,id)
);
--> statement-breakpoint
CREATE TABLE hq_events (
  owner_id TEXT NOT NULL,
  id TEXT NOT NULL,
  task_id TEXT,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  detail TEXT,
  created_at TEXT NOT NULL,
  result_url TEXT,
  PRIMARY KEY (owner_id,id)
);
--> statement-breakpoint
CREATE INDEX hq_task_owner_status ON hq_tasks(owner_id,status,updated_at);
--> statement-breakpoint
CREATE INDEX hq_event_owner_time ON hq_events(owner_id,created_at);
--> statement-breakpoint
CREATE INDEX hq_automation_owner_next ON hq_automations(owner_id,next_run_at);
