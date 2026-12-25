CREATE TABLE `attempts` (
	`user` text PRIMARY KEY NOT NULL,
	`start` integer NOT NULL,
	`count` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `bets` (
	`user` text NOT NULL,
	`event` text NOT NULL,
	`choice` integer NOT NULL,
	`stake` integer NOT NULL,
	`payout` integer NOT NULL,
	`created` integer NOT NULL,
	PRIMARY KEY(`user`, `event`),
	FOREIGN KEY (`event`) REFERENCES `events`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `bets_event` ON `bets` (`event`);--> statement-breakpoint
CREATE TABLE `events` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`category` text NOT NULL,
	`deadline` integer NOT NULL,
	`options` text NOT NULL,
	`rules` text NOT NULL,
	`image` integer NOT NULL,
	`created` integer NOT NULL,
	`result` integer
);
--> statement-breakpoint
CREATE TABLE `saved` (
	`user` text NOT NULL,
	`event` text NOT NULL,
	PRIMARY KEY(`user`, `event`),
	FOREIGN KEY (`event`) REFERENCES `events`(`id`) ON UPDATE no action ON DELETE no action
);
