CREATE TABLE `academic_profiles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`college` varchar(180) NOT NULL,
	`department` varchar(180) NOT NULL,
	`academicYear` varchar(80) NOT NULL,
	`semester` varchar(80) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `academic_profiles_id` PRIMARY KEY(`id`),
	CONSTRAINT `academic_profiles_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE TABLE `notification_preferences` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`focusEnabled` boolean NOT NULL DEFAULT false,
	`focusTime` varchar(5),
	`prayerEnabled` boolean NOT NULL DEFAULT false,
	`prayerMinutesBefore` int NOT NULL DEFAULT 10,
	`timezone` varchar(80) NOT NULL DEFAULT 'Africa/Cairo',
	`schedule_cron_task_uid` varchar(65),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `notification_preferences_id` PRIMARY KEY(`id`),
	CONSTRAINT `notification_preferences_userId_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
CREATE INDEX `notification_preferences_schedule_uid_idx` ON `notification_preferences` (`schedule_cron_task_uid`);