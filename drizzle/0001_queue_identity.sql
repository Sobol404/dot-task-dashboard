ALTER TABLE hq_meta ADD COLUMN owner_name TEXT;
--> statement-breakpoint
ALTER TABLE hq_agents ADD COLUMN current_action TEXT;
--> statement-breakpoint
ALTER TABLE hq_tasks ADD COLUMN launch_requested INTEGER NOT NULL DEFAULT 0 CHECK (launch_requested IN (0,1));
--> statement-breakpoint
ALTER TABLE hq_tasks ADD COLUMN claim_id TEXT;
--> statement-breakpoint
ALTER TABLE hq_tasks ADD COLUMN request_text TEXT;
--> statement-breakpoint
ALTER TABLE hq_automations ADD COLUMN schedule_text TEXT;
--> statement-breakpoint
ALTER TABLE hq_automations ADD COLUMN last_result TEXT;
--> statement-breakpoint
UPDATE hq_tasks SET launch_requested=CASE WHEN status='queued' AND id NOT IN ('demo-nonlaunchable','user:demo-nonlaunchable') THEN 1 ELSE 0 END,request_text=CASE WHEN description='' THEN title ELSE description END
WHERE origin='user'
AND EXISTS (SELECT 1 FROM hq_events e WHERE e.owner_id=hq_tasks.owner_id AND e.task_id=hq_tasks.id AND e.action='created' AND e.actor='Владелец');
--> statement-breakpoint
CREATE INDEX hq_task_claim_queue ON hq_tasks(owner_id,launch_requested,status,scheduled_at);
