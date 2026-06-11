CREATE TABLE `automations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`metaTokenId` int NOT NULL,
	`googleTokenId` int NOT NULL,
	`leadFormId` varchar(255) NOT NULL,
	`leadFormName` varchar(255),
	`spreadsheetId` varchar(255) NOT NULL,
	`spreadsheetName` varchar(255),
	`worksheetId` varchar(255) NOT NULL,
	`worksheetName` varchar(255) NOT NULL,
	`webhookUrl` varchar(500),
	`webhookVerified` boolean DEFAULT false,
	`isActive` boolean DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `automations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `error_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`automationId` int NOT NULL,
	`errorMessage` text NOT NULL,
	`errorStack` longtext,
	`rawPayload` longtext,
	`leadId` varchar(255),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `error_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `field_mappings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`automationId` int NOT NULL,
	`metaFieldName` varchar(255) NOT NULL,
	`metaFieldLabel` varchar(255),
	`sheetColumnName` varchar(255) NOT NULL,
	`isCustom` boolean DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `field_mappings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `google_oauth_tokens` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`accessToken` longtext NOT NULL,
	`refreshToken` longtext,
	`expiresAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `google_oauth_tokens_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `meta_oauth_tokens` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`accessToken` longtext NOT NULL,
	`refreshToken` text,
	`expiresAt` timestamp,
	`pageId` varchar(255) NOT NULL,
	`pageName` varchar(255),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `meta_oauth_tokens_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `synced_leads` (
	`id` int AUTO_INCREMENT NOT NULL,
	`automationId` int NOT NULL,
	`leadId` varchar(255) NOT NULL,
	`leadData` json,
	`sheetRowIndex` int,
	`status` varchar(50) DEFAULT 'New',
	`temperature` varchar(50) DEFAULT 'Cold',
	`submissionDate` timestamp,
	`syncedAt` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `synced_leads_id` PRIMARY KEY(`id`)
);
