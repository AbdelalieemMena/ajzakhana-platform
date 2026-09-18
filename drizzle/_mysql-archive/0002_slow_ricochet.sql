CREATE TABLE `reminder_events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`preferenceId` int NOT NULL,
	`kind` varchar(30) NOT NULL,
	`title` varchar(180) NOT NULL,
	`content` text NOT NULL,
	`dedupeKey` varchar(180) NOT NULL,
	`scheduledFor` timestamp NOT NULL,
	`seenAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `reminder_events_id` PRIMARY KEY(`id`),
	CONSTRAINT `reminder_events_dedupeKey_unique` UNIQUE(`dedupeKey`)
);
--> statement-breakpoint
ALTER TABLE `notification_preferences` ADD `locationCity` varchar(120);--> statement-breakpoint
ALTER TABLE `notification_preferences` ADD `locationCountry` varchar(120);--> statement-breakpoint
CREATE INDEX `reminder_events_user_seen_idx` ON `reminder_events` (`userId`,`seenAt`);