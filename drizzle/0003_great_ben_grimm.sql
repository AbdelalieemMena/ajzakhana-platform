CREATE TABLE `canvas_cards` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`title` varchar(160) NOT NULL,
	`content` text,
	`cardType` varchar(20) NOT NULL DEFAULT 'note',
	`color` varchar(20) NOT NULL DEFAULT 'cream',
	`sortOrder` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `canvas_cards_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `daily_tasks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`title` varchar(220) NOT NULL,
	`dateKey` varchar(10) NOT NULL,
	`prayerAnchor` varchar(20) NOT NULL DEFAULT 'anytime',
	`isDone` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `daily_tasks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `daily_worship` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`dateKey` varchar(10) NOT NULL,
	`fajrDone` boolean NOT NULL DEFAULT false,
	`dhuhrDone` boolean NOT NULL DEFAULT false,
	`asrDone` boolean NOT NULL DEFAULT false,
	`maghribDone` boolean NOT NULL DEFAULT false,
	`ishaDone` boolean NOT NULL DEFAULT false,
	`wirdPages` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `daily_worship_id` PRIMARY KEY(`id`),
	CONSTRAINT `daily_worship_user_date_unique` UNIQUE(`userId`,`dateKey`)
);
--> statement-breakpoint
CREATE TABLE `focus_sessions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`subjectId` int,
	`subjectItemId` int,
	`goal` varchar(220) NOT NULL,
	`durationMinutes` int NOT NULL,
	`completedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `focus_sessions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `rest_selections` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`activityKey` varchar(50) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `rest_selections_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `subject_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`subjectId` int NOT NULL,
	`title` varchar(180) NOT NULL,
	`itemType` varchar(20) NOT NULL,
	`status` varchar(20) NOT NULL DEFAULT 'planned',
	`scheduledFor` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `subject_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `subjects` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`title` varchar(160) NOT NULL,
	`color` varchar(20) NOT NULL DEFAULT '#8e607c',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `subjects_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `canvas_cards_user_order_idx` ON `canvas_cards` (`userId`,`sortOrder`);--> statement-breakpoint
CREATE INDEX `daily_tasks_user_date_idx` ON `daily_tasks` (`userId`,`dateKey`);--> statement-breakpoint
CREATE INDEX `focus_sessions_user_completed_idx` ON `focus_sessions` (`userId`,`completedAt`);--> statement-breakpoint
CREATE INDEX `rest_selections_user_idx` ON `rest_selections` (`userId`);--> statement-breakpoint
CREATE INDEX `subject_items_subject_idx` ON `subject_items` (`subjectId`);--> statement-breakpoint
CREATE INDEX `subjects_user_idx` ON `subjects` (`userId`);