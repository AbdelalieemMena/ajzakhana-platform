CREATE TABLE `study_room_members` (
	`id` int AUTO_INCREMENT NOT NULL,
	`roomId` int NOT NULL,
	`userId` int NOT NULL,
	`role` enum('owner','member') NOT NULL DEFAULT 'member',
	`joinedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `study_room_members_id` PRIMARY KEY(`id`),
	CONSTRAINT `study_room_members_room_user_unique` UNIQUE(`roomId`,`userId`)
);
--> statement-breakpoint
CREATE TABLE `study_rooms` (
	`id` int AUTO_INCREMENT NOT NULL,
	`ownerId` int NOT NULL,
	`subjectId` int NOT NULL,
	`title` varchar(160) NOT NULL,
	`goal` varchar(220) NOT NULL,
	`inviteCode` varchar(16) NOT NULL,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `study_rooms_id` PRIMARY KEY(`id`),
	CONSTRAINT `study_rooms_inviteCode_unique` UNIQUE(`inviteCode`)
);
--> statement-breakpoint
ALTER TABLE `study_room_members` ADD CONSTRAINT `study_room_members_roomId_study_rooms_id_fk` FOREIGN KEY (`roomId`) REFERENCES `study_rooms`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `study_room_members` ADD CONSTRAINT `study_room_members_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `study_rooms` ADD CONSTRAINT `study_rooms_ownerId_users_id_fk` FOREIGN KEY (`ownerId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `study_rooms` ADD CONSTRAINT `study_rooms_subject_owner_fk` FOREIGN KEY (`subjectId`,`ownerId`) REFERENCES `subjects`(`id`,`userId`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `study_room_members_user_idx` ON `study_room_members` (`userId`);--> statement-breakpoint
CREATE INDEX `study_rooms_owner_idx` ON `study_rooms` (`ownerId`);--> statement-breakpoint
CREATE INDEX `study_rooms_subject_idx` ON `study_rooms` (`subjectId`);