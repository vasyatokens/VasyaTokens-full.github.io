ALTER TABLE `accounts` ADD `email` text;--> statement-breakpoint
ALTER TABLE `accounts` ADD `role` text DEFAULT 'player' NOT NULL;--> statement-breakpoint
ALTER TABLE `accounts` ADD `renamed` integer;--> statement-breakpoint
ALTER TABLE `accounts` ADD `opening` integer DEFAULT 10000 NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `accounts_email_unique` ON `accounts` (`email`);