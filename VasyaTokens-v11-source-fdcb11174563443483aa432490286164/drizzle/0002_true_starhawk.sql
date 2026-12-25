CREATE TABLE `accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`login` text,
	`name` text NOT NULL,
	`method` text NOT NULL,
	`salt` text,
	`hash` text,
	`created` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `accounts_login_unique` ON `accounts` (`login`);--> statement-breakpoint
CREATE TABLE `challenges` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`value` text NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `challenges_expiry` ON `challenges` (`expires`);--> statement-breakpoint
CREATE TABLE `flights` (
	`user` text NOT NULL,
	`id` text NOT NULL,
	`stake` integer NOT NULL,
	`created` integer NOT NULL,
	`start` integer NOT NULL,
	`crash` integer NOT NULL,
	`target` integer NOT NULL,
	`auto` integer NOT NULL,
	`ended` integer,
	`multiplier` integer,
	`payout` integer,
	PRIMARY KEY(`user`, `id`)
);
--> statement-breakpoint
CREATE INDEX `user_flights` ON `flights` (`user`,`ended`,`created`);--> statement-breakpoint
CREATE TABLE `passkeys` (
	`id` text PRIMARY KEY NOT NULL,
	`user` text NOT NULL,
	`key` text NOT NULL,
	`counter` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`token` text PRIMARY KEY NOT NULL,
	`user` text NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `sessions_expiry` ON `sessions` (`expires`);--> statement-breakpoint
ALTER TABLE `events` ADD `resolved` integer;