CREATE TABLE `study_room_board_pages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`roomId` int NOT NULL,
	`title` varchar(160) NOT NULL,
	`kind` enum('lecture','exam','project') NOT NULL DEFAULT 'lecture',
	`sortOrder` int NOT NULL DEFAULT 0,
	`blocksJson` text NOT NULL,
	`updatedBy` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `study_room_board_pages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `study_room_board_presence` (
	`id` int AUTO_INCREMENT NOT NULL,
	`roomId` int NOT NULL,
	`userId` int NOT NULL,
	`pageId` int,
	`seenAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `study_room_board_presence_id` PRIMARY KEY(`id`),
	CONSTRAINT `study_room_board_presence_room_user_unique` UNIQUE(`roomId`,`userId`)
);
--> statement-breakpoint
ALTER TABLE `study_room_board_pages` ADD CONSTRAINT `study_room_board_pages_roomId_study_rooms_id_fk` FOREIGN KEY (`roomId`) REFERENCES `study_rooms`(`id`) ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE `study_room_board_pages` ADD CONSTRAINT `study_room_board_pages_updatedBy_users_id_fk` FOREIGN KEY (`updatedBy`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE `study_room_board_presence` ADD CONSTRAINT `study_room_board_presence_roomId_study_rooms_id_fk` FOREIGN KEY (`roomId`) REFERENCES `study_rooms`(`id`) ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE `study_room_board_presence` ADD CONSTRAINT `study_room_board_presence_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE `study_room_board_presence` ADD CONSTRAINT `study_room_board_presence_pageId_study_room_board_pages_id_fk` FOREIGN KEY (`pageId`) REFERENCES `study_room_board_pages`(`id`) ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX `study_room_board_pages_room_idx` ON `study_room_board_pages` (`roomId`,`sortOrder`);
--> statement-breakpoint
CREATE INDEX `study_room_board_presence_seen_idx` ON `study_room_board_presence` (`roomId`,`seenAt`);
