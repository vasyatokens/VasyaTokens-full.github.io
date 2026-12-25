ALTER TABLE `accounts` ADD `extra_roles` text;--> statement-breakpoint
ALTER TABLE `accounts` ADD `verified` integer;--> statement-breakpoint
ALTER TABLE `accounts` ADD `role_version` integer DEFAULT 0 NOT NULL;