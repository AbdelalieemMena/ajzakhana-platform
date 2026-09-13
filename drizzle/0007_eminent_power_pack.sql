CREATE TABLE `achievement_shares` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`achievementId` varchar(80) NOT NULL,
	`visibility` enum('private','link','public') NOT NULL DEFAULT 'private',
	`shareToken` varchar(64),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `achievement_shares_id` PRIMARY KEY(`id`),
	CONSTRAINT `achievement_shares_shareToken_unique` UNIQUE(`shareToken`),
	CONSTRAINT `achievement_share_user_achievement_unique` UNIQUE(`userId`,`achievementId`)
);
--> statement-breakpoint
CREATE TABLE `room_notification_events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`roomId` int NOT NULL,
	`sessionId` int,
	`recipientId` int NOT NULL,
	`kind` enum('session_started','goal_completed') NOT NULL,
	`title` varchar(180) NOT NULL,
	`content` text NOT NULL,
	`dedupeKey` varchar(180) NOT NULL,
	`seenAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `room_notification_events_id` PRIMARY KEY(`id`),
	CONSTRAINT `room_notification_events_dedupeKey_unique` UNIQUE(`dedupeKey`)
);
--> statement-breakpoint
ALTER TABLE `achievement_shares` ADD CONSTRAINT `achievement_shares_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `room_notification_events` ADD CONSTRAINT `room_notification_events_roomId_study_rooms_id_fk` FOREIGN KEY (`roomId`) REFERENCES `study_rooms`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `room_notification_events` ADD CONSTRAINT `room_notification_events_sessionId_study_room_sessions_id_fk` FOREIGN KEY (`sessionId`) REFERENCES `study_room_sessions`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `room_notification_events` ADD CONSTRAINT `room_notification_events_recipientId_users_id_fk` FOREIGN KEY (`recipientId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `achievement_share_visibility_idx` ON `achievement_shares` (`visibility`);--> statement-breakpoint
CREATE INDEX `room_notification_recipient_seen_idx` ON `room_notification_events` (`recipientId`,`seenAt`);--> statement-breakpoint
CREATE INDEX `room_notification_room_idx` ON `room_notification_events` (`roomId`);