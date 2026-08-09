CREATE TABLE `activity_log` (
	`id` int AUTO_INCREMENT NOT NULL,
	`shop_id` varchar(255) NOT NULL,
	`rule_id` int,
	`rule_snapshot_label` varchar(200),
	`action` enum('create','update','delete') NOT NULL,
	`previous_value` json,
	`new_value` json,
	`actor` varchar(255),
	`changed_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `activity_log_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `rules` (
	`id` int AUTO_INCREMENT NOT NULL,
	`shop_id` varchar(255) NOT NULL,
	`use_case_slug` varchar(100) NOT NULL,
	`use_case_label` varchar(150) NOT NULL,
	`track` enum('creative','engineering','gaming','business','general') NOT NULL,
	`spec_tier` enum('starter','balanced','performance','pro') NOT NULL,
	`reason_plain` text NOT NULL,
	`spec_summary` json NOT NULL,
	`product_tag` varchar(100) NOT NULL,
	`software_recommendations` json NOT NULL,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `rules_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `shops` (
	`id` varchar(255) NOT NULL,
	`shop` varchar(255) NOT NULL,
	`state` varchar(255) NOT NULL,
	`isOnline` boolean NOT NULL DEFAULT false,
	`scope` varchar(1024),
	`accessToken` varchar(255),
	`expires` bigint,
	`onlineAccessInfo` bigint,
	`installed_at` timestamp NOT NULL DEFAULT (now()),
	`uninstalled_at` timestamp,
	CONSTRAINT `shops_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `activity_log` ADD CONSTRAINT `activity_log_shop_id_shops_id_fk` FOREIGN KEY (`shop_id`) REFERENCES `shops`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `activity_log` ADD CONSTRAINT `activity_log_rule_id_rules_id_fk` FOREIGN KEY (`rule_id`) REFERENCES `rules`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `rules` ADD CONSTRAINT `rules_shop_id_shops_id_fk` FOREIGN KEY (`shop_id`) REFERENCES `shops`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `activity_log_shop_changed_idx` ON `activity_log` (`shop_id`,`changed_at`);--> statement-breakpoint
CREATE INDEX `rules_shop_use_case_idx` ON `rules` (`shop_id`,`use_case_slug`);--> statement-breakpoint
CREATE INDEX `shops_shop_idx` ON `shops` (`shop`);