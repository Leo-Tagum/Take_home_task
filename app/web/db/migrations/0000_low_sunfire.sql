CREATE TABLE `activity_log` (
	`id` int AUTO_INCREMENT NOT NULL,
	`shop_id` int NOT NULL,
	`actor` varchar(255) NOT NULL,
	`action` varchar(20) NOT NULL,
	`entity_type` varchar(50) NOT NULL,
	`entity_id` varchar(255),
	`details` json,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `activity_log_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `persona_products` (
	`id` int AUTO_INCREMENT NOT NULL,
	`persona_id` int NOT NULL,
	`product_gid` varchar(255) NOT NULL,
	`product_title` varchar(500),
	`fit_note` text,
	CONSTRAINT `persona_products_id` PRIMARY KEY(`id`),
	CONSTRAINT `persona_product_unique` UNIQUE(`persona_id`,`product_gid`)
);
--> statement-breakpoint
CREATE TABLE `personas` (
	`id` int AUTO_INCREMENT NOT NULL,
	`shop_id` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`icon` varchar(32) NOT NULL DEFAULT '🧑',
	`description` text,
	`budget_min` int NOT NULL DEFAULT 0,
	`budget_max` int NOT NULL DEFAULT 0,
	`active` boolean NOT NULL DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `personas_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` varchar(255) NOT NULL,
	`shop` varchar(255) NOT NULL,
	`state` varchar(255),
	`is_online` boolean NOT NULL DEFAULT false,
	`expires` datetime,
	`access_token` text,
	`scope` text,
	CONSTRAINT `sessions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `shops` (
	`id` int AUTO_INCREMENT NOT NULL,
	`shop_domain` varchar(255) NOT NULL,
	`access_token` text NOT NULL,
	`installed_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `shops_id` PRIMARY KEY(`id`),
	CONSTRAINT `shops_shop_domain_unique` UNIQUE(`shop_domain`)
);
--> statement-breakpoint
CREATE TABLE `spec_translations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`shop_id` int NOT NULL,
	`product_gid` varchar(255) NOT NULL,
	`spec_field` varchar(100) NOT NULL,
	`technical_value` text,
	`plain_english` text,
	`synced_at` timestamp,
	CONSTRAINT `spec_translations_id` PRIMARY KEY(`id`),
	CONSTRAINT `spec_translation_unique` UNIQUE(`shop_id`,`product_gid`,`spec_field`)
);
--> statement-breakpoint
ALTER TABLE `activity_log` ADD CONSTRAINT `activity_log_shop_id_shops_id_fk` FOREIGN KEY (`shop_id`) REFERENCES `shops`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `persona_products` ADD CONSTRAINT `persona_products_persona_id_personas_id_fk` FOREIGN KEY (`persona_id`) REFERENCES `personas`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `personas` ADD CONSTRAINT `personas_shop_id_shops_id_fk` FOREIGN KEY (`shop_id`) REFERENCES `shops`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `spec_translations` ADD CONSTRAINT `spec_translations_shop_id_shops_id_fk` FOREIGN KEY (`shop_id`) REFERENCES `shops`(`id`) ON DELETE cascade ON UPDATE no action;