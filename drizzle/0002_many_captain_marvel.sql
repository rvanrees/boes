CREATE TABLE `mail_limits` (
	`key` text PRIMARY KEY NOT NULL,
	`count` integer NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `mail_settings` (
	`id` integer PRIMARY KEY NOT NULL,
	`password` text NOT NULL,
	`verified` integer DEFAULT 0 NOT NULL
);
