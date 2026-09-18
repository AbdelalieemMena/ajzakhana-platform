ALTER TABLE `subjects` DROP FOREIGN KEY `subjects_term_owner_fk`;
--> statement-breakpoint
ALTER TABLE `subjects` ADD CONSTRAINT `subjects_term_owner_fk` FOREIGN KEY (`termId`,`userId`) REFERENCES `academic_terms`(`id`,`userId`) ON DELETE no action ON UPDATE no action;