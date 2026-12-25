CREATE TABLE `openings` (
	`user` text NOT NULL,
	`id` text NOT NULL,
	`box` integer NOT NULL,
	`prize` integer NOT NULL,
	`instance` text NOT NULL,
	`created` integer NOT NULL,
	PRIMARY KEY(`user`, `id`)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `openings_instance_unique` ON `openings` (`instance`);--> statement-breakpoint
CREATE INDEX `opened_by_box` ON `openings` (`user`,`box`);--> statement-breakpoint
ALTER TABLE `accounts` ADD `nick_style` text;