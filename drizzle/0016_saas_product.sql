CREATE TABLE `subscription_orders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`planId` int NOT NULL,
	`discountId` int,
	`provider` enum('instapay','vodafone_cash') NOT NULL,
	`status` enum('pending','confirmed','rejected') NOT NULL DEFAULT 'pending',
	`amountCents` int NOT NULL,
	`currency` varchar(3) NOT NULL DEFAULT 'EGP',
	`transferReference` varchar(80) NOT NULL,
	`note` varchar(240),
	`reviewedBy` int,
	`reviewedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `subscription_orders_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `subscription_orders` ADD CONSTRAINT `subscription_orders_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE `subscription_orders` ADD CONSTRAINT `subscription_orders_planId_business_plans_id_fk` FOREIGN KEY (`planId`) REFERENCES `business_plans`(`id`) ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE `subscription_orders` ADD CONSTRAINT `subscription_orders_discountId_business_discounts_id_fk` FOREIGN KEY (`discountId`) REFERENCES `business_discounts`(`id`) ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE `subscription_orders` ADD CONSTRAINT `subscription_orders_reviewedBy_users_id_fk` FOREIGN KEY (`reviewedBy`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX `subscription_orders_user_status_idx` ON `subscription_orders` (`userId`,`status`);
--> statement-breakpoint
CREATE INDEX `subscription_orders_status_created_idx` ON `subscription_orders` (`status`,`createdAt`);
