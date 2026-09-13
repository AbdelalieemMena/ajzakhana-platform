CREATE TABLE `cms_field_overrides` (
	`id` int AUTO_INCREMENT NOT NULL,
	`pageKey` varchar(64) NOT NULL,
	`fieldKey` varchar(120) NOT NULL,
	`value` text,
	`visible` boolean NOT NULL DEFAULT true,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `cms_field_overrides_id` PRIMARY KEY(`id`),
	CONSTRAINT `cms_field_overrides_page_field_unique` UNIQUE(`pageKey`,`fieldKey`)
);
--> statement-breakpoint
CREATE TABLE `cms_page_seo` (
	`id` int AUTO_INCREMENT NOT NULL,
	`pageKey` varchar(64) NOT NULL,
	`title` varchar(180) NOT NULL,
	`description` varchar(360) NOT NULL,
	`keywords` varchar(360) NOT NULL,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `cms_page_seo_id` PRIMARY KEY(`id`),
	CONSTRAINT `cms_page_seo_pageKey_unique` UNIQUE(`pageKey`)
);
--> statement-breakpoint
CREATE TABLE `cms_page_views` (
	`id` int AUTO_INCREMENT NOT NULL,
	`path` varchar(240) NOT NULL,
	`visitorId` varchar(64) NOT NULL,
	`referrer` varchar(320),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `cms_page_views_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `cms_field_overrides_page_idx` ON `cms_field_overrides` (`pageKey`);
--> statement-breakpoint
CREATE INDEX `cms_page_views_path_idx` ON `cms_page_views` (`path`);
--> statement-breakpoint
CREATE INDEX `cms_page_views_visitor_idx` ON `cms_page_views` (`visitorId`);
--> statement-breakpoint
CREATE INDEX `cms_page_views_created_idx` ON `cms_page_views` (`createdAt`);
