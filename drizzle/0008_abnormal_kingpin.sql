CREATE TABLE `quran_wird_preferences` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`mode` enum('surah','juz','hizb') NOT NULL DEFAULT 'surah',
	`targetNumber` int NOT NULL DEFAULT 1,
	`reciter` enum('minshawi','husary','banna') NOT NULL DEFAULT 'minshawi',
	`openMushaf` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `quran_wird_preferences_id` PRIMARY KEY(`id`),
	CONSTRAINT `quran_wird_preferences_user_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
ALTER TABLE `quran_wird_preferences` ADD CONSTRAINT `quran_wird_preferences_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;