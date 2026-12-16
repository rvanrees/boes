CREATE TABLE `cms_availability` (
	`id` integer PRIMARY KEY NOT NULL,
	`online` integer DEFAULT 0 NOT NULL,
	`revision` integer DEFAULT 0 NOT NULL
);
