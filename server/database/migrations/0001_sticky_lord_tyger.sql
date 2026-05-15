ALTER TABLE `todos` ADD `task_type` text DEFAULT 'small' NOT NULL;--> statement-breakpoint
ALTER TABLE `todos` ADD `notes` text;