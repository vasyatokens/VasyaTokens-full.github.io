CREATE TABLE `appearance` (
	`user` text PRIMARY KEY NOT NULL,
	`settings` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `inventory` (
	`user` text NOT NULL,
	`id` text NOT NULL,
	`item` integer NOT NULL,
	`updated` integer NOT NULL,
	PRIMARY KEY(`user`, `id`)
);
--> statement-breakpoint
CREATE INDEX `inventory_active` ON `inventory` (`user`,`item`);--> statement-breakpoint
CREATE TABLE `promos` (
	`key` text PRIMARY KEY NOT NULL,
	`code` text NOT NULL,
	`source` text NOT NULL,
	`amount` integer NOT NULL,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `promos_source_unique` ON `promos` (`source`);