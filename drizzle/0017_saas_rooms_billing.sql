ALTER TABLE `business_plans` ADD `kind` enum('individual','organization') NOT NULL DEFAULT 'individual';
--> statement-breakpoint
ALTER TABLE `business_plans` ADD `seatLimit` int NOT NULL DEFAULT 1;
--> statement-breakpoint
CREATE TABLE `organizations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(160) NOT NULL,
	`ownerUserId` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `organizations_id` PRIMARY KEY(`id`),
	CONSTRAINT `organizations_owner_unique` UNIQUE(`ownerUserId`)
);
--> statement-breakpoint
CREATE TABLE `organization_members` (
	`id` int AUTO_INCREMENT NOT NULL,
	`organizationId` int NOT NULL,
	`userId` int NOT NULL,
	`role` enum('owner','member') NOT NULL DEFAULT 'member',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `organization_members_id` PRIMARY KEY(`id`),
	CONSTRAINT `organization_members_org_user_unique` UNIQUE(`organizationId`,`userId`)
);
--> statement-breakpoint
ALTER TABLE `user_access_grants` ADD `organizationId` int;
--> statement-breakpoint
ALTER TABLE `user_access_grants` ADD `source` enum('paid','grant','org') NOT NULL DEFAULT 'grant';
--> statement-breakpoint
ALTER TABLE `organizations` ADD CONSTRAINT `organizations_ownerUserId_users_id_fk` FOREIGN KEY (`ownerUserId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE `organization_members` ADD CONSTRAINT `organization_members_organizationId_organizations_id_fk` FOREIGN KEY (`organizationId`) REFERENCES `organizations`(`id`) ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE `organization_members` ADD CONSTRAINT `organization_members_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE `user_access_grants` ADD CONSTRAINT `user_access_grants_organizationId_organizations_id_fk` FOREIGN KEY (`organizationId`) REFERENCES `organizations`(`id`) ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX `organizations_owner_idx` ON `organizations` (`ownerUserId`);
--> statement-breakpoint
CREATE INDEX `organization_members_user_idx` ON `organization_members` (`userId`);
--> statement-breakpoint
CREATE INDEX `user_access_grants_org_idx` ON `user_access_grants` (`organizationId`);
