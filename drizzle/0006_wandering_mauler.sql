CREATE TABLE `study_room_sessions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`roomId` int NOT NULL,
	`createdBy` int NOT NULL,
	`goal` varchar(220) NOT NULL,
	`durationSeconds` int NOT NULL,
	`elapsedSeconds` int NOT NULL DEFAULT 0,
	`status` enum('running','paused','completed') NOT NULL DEFAULT 'paused',
	`startedAt` timestamp,
	`completedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `study_room_sessions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `study_room_sessions` ADD CONSTRAINT `study_room_sessions_roomId_study_rooms_id_fk` FOREIGN KEY (`roomId`) REFERENCES `study_rooms`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `study_room_sessions` ADD CONSTRAINT `study_room_sessions_createdBy_users_id_fk` FOREIGN KEY (`createdBy`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `study_room_sessions_room_status_idx` ON `study_room_sessions` (`roomId`,`status`);--> statement-breakpoint
CREATE INDEX `study_room_sessions_creator_idx` ON `study_room_sessions` (`createdBy`);