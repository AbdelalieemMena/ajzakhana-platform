CREATE TABLE `academic_exams` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`subjectId` int NOT NULL,
	`title` varchar(180) NOT NULL,
	`scheduledFor` timestamp NOT NULL,
	`status` varchar(20) NOT NULL DEFAULT 'planned',
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `academic_exams_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `academic_terms` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`title` varchar(120) NOT NULL,
	`startsAt` timestamp NOT NULL,
	`endsAt` timestamp NOT NULL,
	`isCurrent` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `academic_terms_id` PRIMARY KEY(`id`),
	CONSTRAINT `academic_terms_id_user_unique` UNIQUE(`id`,`userId`)
);
--> statement-breakpoint
CREATE TABLE `favorite_sources` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`subjectId` int,
	`name` varchar(160) NOT NULL,
	`sourceType` varchar(30) NOT NULL,
	`url` varchar(700) NOT NULL,
	`openCount` int NOT NULL DEFAULT 0,
	`lastOpenedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `favorite_sources_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `study_room_goals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`roomId` int NOT NULL,
	`createdBy` int NOT NULL,
	`title` varchar(220) NOT NULL,
	`isDone` boolean NOT NULL DEFAULT false,
	`completedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `study_room_goals_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `focus_sessions` ADD `activityType` varchar(30) DEFAULT 'study' NOT NULL;--> statement-breakpoint
ALTER TABLE `study_room_sessions` ADD `activityType` varchar(30) DEFAULT 'study' NOT NULL;--> statement-breakpoint
ALTER TABLE `study_room_sessions` ADD `meetingNotes` text;--> statement-breakpoint
ALTER TABLE `study_rooms` ADD `roomType` enum('course','capstone') DEFAULT 'course' NOT NULL;--> statement-breakpoint
ALTER TABLE `subjects` ADD `termId` int;--> statement-breakpoint
ALTER TABLE `academic_exams` ADD CONSTRAINT `academic_exams_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `academic_exams` ADD CONSTRAINT `academic_exams_subject_owner_fk` FOREIGN KEY (`subjectId`,`userId`) REFERENCES `subjects`(`id`,`userId`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `academic_terms` ADD CONSTRAINT `academic_terms_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `favorite_sources` ADD CONSTRAINT `favorite_sources_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `favorite_sources` ADD CONSTRAINT `favorite_sources_subjectId_subjects_id_fk` FOREIGN KEY (`subjectId`) REFERENCES `subjects`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `study_room_goals` ADD CONSTRAINT `study_room_goals_roomId_study_rooms_id_fk` FOREIGN KEY (`roomId`) REFERENCES `study_rooms`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `study_room_goals` ADD CONSTRAINT `study_room_goals_createdBy_users_id_fk` FOREIGN KEY (`createdBy`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `academic_exams_subject_date_idx` ON `academic_exams` (`subjectId`,`scheduledFor`);--> statement-breakpoint
CREATE INDEX `academic_terms_user_idx` ON `academic_terms` (`userId`);--> statement-breakpoint
CREATE INDEX `favorite_sources_user_idx` ON `favorite_sources` (`userId`);--> statement-breakpoint
CREATE INDEX `favorite_sources_subject_idx` ON `favorite_sources` (`subjectId`);--> statement-breakpoint
CREATE INDEX `study_room_goals_room_idx` ON `study_room_goals` (`roomId`);--> statement-breakpoint
ALTER TABLE `subjects` ADD CONSTRAINT `subjects_term_owner_fk` FOREIGN KEY (`termId`,`userId`) REFERENCES `academic_terms`(`id`,`userId`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `subjects_term_idx` ON `subjects` (`termId`);