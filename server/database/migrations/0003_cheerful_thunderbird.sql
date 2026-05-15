CREATE TABLE `deleted_subtasks` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`deleted_todo_id` integer NOT NULL,
	`title` text NOT NULL,
	`order` integer NOT NULL,
	`estimated_minutes` integer NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	FOREIGN KEY (`deleted_todo_id`) REFERENCES `deleted_todos`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `deleted_todos` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`original_todo_id` integer NOT NULL,
	`title` text NOT NULL,
	`task_type` text DEFAULT 'small' NOT NULL,
	`notes` text,
	`estimated_minutes` integer,
	`scheduled_date` text NOT NULL,
	`deleted_at` integer NOT NULL
);
