CREATE TABLE `business_audit_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`actorUserId` int NOT NULL,
	`action` varchar(80) NOT NULL,
	`targetType` varchar(80) NOT NULL,
	`targetId` int,
	`metadata` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `business_audit_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `business_discounts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`code` varchar(40) NOT NULL,
	`name` varchar(120) NOT NULL,
	`discountType` enum('percent','fixed') NOT NULL,
	`value` int NOT NULL,
	`startsAt` timestamp NOT NULL,
	`endsAt` timestamp NOT NULL,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `business_discounts_id` PRIMARY KEY(`id`),
	CONSTRAINT `business_discounts_code_unique` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `business_payment_methods` (
	`id` int AUTO_INCREMENT NOT NULL,
	`provider` enum('instapay','vodafone_cash') NOT NULL,
	`displayName` varchar(80) NOT NULL,
	`accountNumber` varchar(32) NOT NULL,
	`isEnabled` boolean NOT NULL DEFAULT false,
	`notes` varchar(240),
	`updatedBy` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `business_payment_methods_id` PRIMARY KEY(`id`),
	CONSTRAINT `business_payment_methods_provider_unique` UNIQUE(`provider`)
);
--> statement-breakpoint
CREATE TABLE `business_plans` (
	`id` int AUTO_INCREMENT NOT NULL,
	`slug` varchar(80) NOT NULL,
	`name` varchar(120) NOT NULL,
	`description` varchar(240),
	`priceCents` int NOT NULL DEFAULT 0,
	`currency` varchar(3) NOT NULL DEFAULT 'EGP',
	`durationDays` int NOT NULL DEFAULT 30,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `business_plans_id` PRIMARY KEY(`id`),
	CONSTRAINT `business_plans_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `user_access_grants` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`planId` int,
	`startsAt` timestamp NOT NULL,
	`expiresAt` timestamp NOT NULL,
	`isRevoked` boolean NOT NULL DEFAULT false,
	`note` varchar(240),
	`createdBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `user_access_grants_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `user_settings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`theme` enum('light','dark') NOT NULL DEFAULT 'light',
	`soundEnabled` boolean NOT NULL DEFAULT true,
	`soundVolume` int NOT NULL DEFAULT 70,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `user_settings_id` PRIMARY KEY(`id`),
	CONSTRAINT `user_settings_user_unique` UNIQUE(`userId`)
);
--> statement-breakpoint
ALTER TABLE `business_audit_logs` ADD CONSTRAINT `business_audit_logs_actorUserId_users_id_fk` FOREIGN KEY (`actorUserId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `business_discounts` ADD CONSTRAINT `business_discounts_createdBy_users_id_fk` FOREIGN KEY (`createdBy`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `business_payment_methods` ADD CONSTRAINT `business_payment_methods_updatedBy_users_id_fk` FOREIGN KEY (`updatedBy`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `user_access_grants` ADD CONSTRAINT `user_access_grants_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `user_access_grants` ADD CONSTRAINT `user_access_grants_planId_business_plans_id_fk` FOREIGN KEY (`planId`) REFERENCES `business_plans`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `user_access_grants` ADD CONSTRAINT `user_access_grants_createdBy_users_id_fk` FOREIGN KEY (`createdBy`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `user_settings` ADD CONSTRAINT `user_settings_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `business_audit_actor_created_idx` ON `business_audit_logs` (`actorUserId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `business_audit_target_idx` ON `business_audit_logs` (`targetType`,`targetId`);--> statement-breakpoint
CREATE INDEX `business_discounts_active_window_idx` ON `business_discounts` (`isActive`,`startsAt`,`endsAt`);--> statement-breakpoint
CREATE INDEX `business_plans_active_idx` ON `business_plans` (`isActive`);--> statement-breakpoint
CREATE INDEX `user_access_grants_user_expiry_idx` ON `user_access_grants` (`userId`,`expiresAt`);--> statement-breakpoint
CREATE INDEX `user_access_grants_active_idx` ON `user_access_grants` (`isRevoked`,`expiresAt`);