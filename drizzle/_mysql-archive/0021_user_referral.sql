ALTER TABLE `users` ADD `referredByShareToken` varchar(64);
--> statement-breakpoint
CREATE INDEX `users_createdAt_idx` ON `users` (`createdAt`);
--> statement-breakpoint
CREATE INDEX `users_lastSignedIn_idx` ON `users` (`lastSignedIn`);
--> statement-breakpoint
CREATE INDEX `users_referredByShareToken_idx` ON `users` (`referredByShareToken`);
