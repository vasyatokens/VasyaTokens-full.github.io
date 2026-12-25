CREATE TABLE `rewards` (
	`user` text NOT NULL,
	`source` text NOT NULL,
	`amount` integer NOT NULL,
	`created` integer NOT NULL,
	PRIMARY KEY(`user`, `source`)
);
--> statement-breakpoint
CREATE TABLE `rounds` (
	`user` text NOT NULL,
	`game` text NOT NULL,
	`id` text NOT NULL,
	`answer` text NOT NULL,
	`expires` integer NOT NULL,
	PRIMARY KEY(`user`, `game`)
);
