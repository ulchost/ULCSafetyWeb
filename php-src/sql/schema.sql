-- ULC İŞ GÜVENLİĞİ - MySQL 8.0 / MariaDB Shared Hosting Schema (InnoDB UTF8MB4)
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE TABLE IF NOT EXISTS `settings` (
  `key_name` VARCHAR(64) NOT NULL,
  `value_json` LONGTEXT NOT NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`key_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(80) NOT NULL,
  `email` VARCHAR(160) NOT NULL,
  `full_name` VARCHAR(160) NOT NULL,
  `phone` VARCHAR(32) DEFAULT '',
  `company_name` VARCHAR(180) DEFAULT '',
  `tax_office` VARCHAR(120) DEFAULT '',
  `tax_no` VARCHAR(32) DEFAULT '',
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('super_admin','admin','staff','customer') NOT NULL DEFAULT 'customer',
  `two_factor_enabled` TINYINT(1) NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_users_username` (`username`),
  UNIQUE KEY `uniq_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `customer_addresses` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `label` VARCHAR(80) NOT NULL,
  `full_name` VARCHAR(160) NOT NULL,
  `phone` VARCHAR(32) NOT NULL,
  `address` TEXT NOT NULL,
  `city` VARCHAR(80) NOT NULL,
  `district` VARCHAR(80) NOT NULL,
  `is_default` TINYINT(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_addr_user` (`user_id`),
  CONSTRAINT `fk_addr_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `cms_pages` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(200) NOT NULL,
  `slug` VARCHAR(180) NOT NULL,
  `menu_label` VARCHAR(120) NOT NULL,
  `show_in_menu` TINYINT(1) NOT NULL DEFAULT 1,
  `sort_order` INT NOT NULL DEFAULT 0,
  `section_type` VARCHAR(40) NOT NULL DEFAULT 'corporate',
  `summary` TEXT,
  `content` LONGTEXT NOT NULL,
  `seo_title` VARCHAR(200) DEFAULT '',
  `seo_description` VARCHAR(320) DEFAULT '',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_pages_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `legislation_articles` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(220) NOT NULL,
  `slug` VARCHAR(180) NOT NULL,
  `category` VARCHAR(80) NOT NULL,
  `law_no` VARCHAR(80) NOT NULL,
  `law_date` VARCHAR(80) NOT NULL,
  `summary` TEXT NOT NULL,
  `key_articles` TEXT NOT NULL,
  `official_source_name` VARCHAR(160) NOT NULL,
  `official_source_url` VARCHAR(255) NOT NULL,
  `last_verified_date` DATE NOT NULL,
  `seo_title` VARCHAR(200) DEFAULT '',
  `seo_description` VARCHAR(320) DEFAULT '',
  `sort_order` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_leg_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `categories` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(160) NOT NULL,
  `slug` VARCHAR(160) NOT NULL,
  `parent_id` INT UNSIGNED DEFAULT NULL,
  `description` TEXT,
  `sort_order` INT NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_cat_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `products` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(200) NOT NULL,
  `code` VARCHAR(64) NOT NULL,
  `sku` VARCHAR(64) NOT NULL,
  `barcode` VARCHAR(64) DEFAULT '',
  `category_id` INT UNSIGNED NOT NULL,
  `sub_category` VARCHAR(120) DEFAULT '',
  `description` TEXT NOT NULL,
  `specs_json` LONGTEXT NOT NULL,
  `image_url` VARCHAR(255) DEFAULT '',
  `price` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `discount_price` DECIMAL(12,2) DEFAULT NULL,
  `vat_rate` DECIMAL(5,2) NOT NULL DEFAULT 20.00,
  `stock_qty` INT NOT NULL DEFAULT 0,
  `track_stock` TINYINT(1) NOT NULL DEFAULT 1,
  `dimensions` VARCHAR(100) DEFAULT '',
  `material` VARCHAR(120) DEFAULT '',
  `color` VARCHAR(80) DEFAULT '',
  `options_json` TEXT NOT NULL,
  `variants_json` TEXT,
  `lead_time` VARCHAR(80) DEFAULT '1-3 İş Günü',
  `seo_title` VARCHAR(200) DEFAULT '',
  `seo_description` VARCHAR(320) DEFAULT '',
  `slug` VARCHAR(180) NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_prod_sku` (`sku`),
  UNIQUE KEY `uniq_prod_slug` (`slug`),
  KEY `idx_prod_cat` (`category_id`),
  CONSTRAINT `fk_prod_cat` FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `customers` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `customer_code` VARCHAR(40) NOT NULL,
  `customer_type` ENUM('individual','corporate') NOT NULL DEFAULT 'individual',
  `full_name` VARCHAR(160) NOT NULL,
  `company_name` VARCHAR(180) DEFAULT '',
  `phone` VARCHAR(32) NOT NULL,
  `email` VARCHAR(160) DEFAULT '',
  `address` TEXT,
  `city` VARCHAR(80) DEFAULT 'Adıyaman',
  `district` VARCHAR(80) DEFAULT 'Merkez',
  `tax_office` VARCHAR(120) DEFAULT '',
  `tax_no` VARCHAR(32) DEFAULT '',
  `tc_no_masked` VARCHAR(20) DEFAULT '',
  `notes` TEXT,
  `user_id` INT UNSIGNED DEFAULT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_cust_code` (`customer_code`),
  KEY `idx_cust_phone` (`phone`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `orders` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_code` VARCHAR(40) NOT NULL,
  `tracking_token` VARCHAR(32) NOT NULL,
  `customer_id` INT UNSIGNED DEFAULT NULL,
  `user_id` INT UNSIGNED DEFAULT NULL,
  `is_guest` TINYINT(1) NOT NULL DEFAULT 1,
  `full_name` VARCHAR(160) NOT NULL,
  `company_name` VARCHAR(180) DEFAULT '',
  `phone` VARCHAR(32) NOT NULL,
  `email` VARCHAR(160) NOT NULL,
  `address` TEXT NOT NULL,
  `city` VARCHAR(80) NOT NULL,
  `district` VARCHAR(80) NOT NULL,
  `tax_office` VARCHAR(120) DEFAULT '',
  `tax_no` VARCHAR(32) DEFAULT '',
  `order_note` TEXT,
  `items_json` LONGTEXT NOT NULL,
  `subtotal` DECIMAL(12,2) NOT NULL,
  `vat_total` DECIMAL(12,2) NOT NULL,
  `shipping_cost` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `discount_total` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `grand_total` DECIMAL(12,2) NOT NULL,
  `payment_method` VARCHAR(40) NOT NULL,
  `payment_status` VARCHAR(40) NOT NULL DEFAULT 'pending',
  `order_status` VARCHAR(40) NOT NULL DEFAULT 'pending_payment',
  `cargo_company` VARCHAR(120) DEFAULT '',
  `cargo_tracking_no` VARCHAR(80) DEFAULT '',
  `cargo_tracking_url` VARCHAR(255) DEFAULT '',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_order_code` (`order_code`),
  UNIQUE KEY `uniq_order_token` (`tracking_token`),
  KEY `idx_order_cust` (`customer_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `quotes` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `quote_code` VARCHAR(40) NOT NULL,
  `full_name` VARCHAR(160) NOT NULL,
  `company_name` VARCHAR(180) DEFAULT '',
  `phone` VARCHAR(32) NOT NULL,
  `email` VARCHAR(160) DEFAULT '',
  `service_type` VARCHAR(160) NOT NULL,
  `product_interest` VARCHAR(200) DEFAULT '',
  `description` TEXT NOT NULL,
  `attachment_name` VARCHAR(200) DEFAULT '',
  `contact_preference` VARCHAR(40) DEFAULT 'Telefon',
  `status` VARCHAR(40) NOT NULL DEFAULT 'new',
  `converted_job_id` INT UNSIGNED DEFAULT NULL,
  `converted_sale_id` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_quote_code` (`quote_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `jobs` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `job_code` VARCHAR(40) NOT NULL,
  `customer_id` INT UNSIGNED NOT NULL,
  `company_name` VARCHAR(180) DEFAULT '',
  `title` VARCHAR(200) NOT NULL,
  `category` VARCHAR(120) NOT NULL,
  `created_date` DATE NOT NULL,
  `planned_delivery_date` DATE DEFAULT NULL,
  `completed_date` DATE DEFAULT NULL,
  `status` VARCHAR(64) NOT NULL DEFAULT 'Yeni İş',
  `description` TEXT,
  `notes` TEXT,
  `items_json` LONGTEXT,
  `services_json` LONGTEXT,
  `expenses_total` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `total_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `paid_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `files_json` LONGTEXT,
  `delivery_info` TEXT,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_job_code` (`job_code`),
  KEY `idx_job_cust` (`customer_id`),
  CONSTRAINT `fk_job_cust` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `cash_bank_accounts` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(140) NOT NULL,
  `account_type` ENUM('cash','bank') NOT NULL DEFAULT 'cash',
  `bank_name` VARCHAR(140) DEFAULT '',
  `iban` VARCHAR(50) DEFAULT '',
  `balance` DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `sales` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `sale_code` VARCHAR(40) NOT NULL,
  `sale_type` VARCHAR(32) NOT NULL DEFAULT 'product',
  `customer_id` INT UNSIGNED DEFAULT NULL,
  `customer_name` VARCHAR(180) NOT NULL,
  `job_id` INT UNSIGNED DEFAULT NULL,
  `order_id` INT UNSIGNED DEFAULT NULL,
  `sale_date` DATE NOT NULL,
  `items_json` LONGTEXT,
  `subtotal` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `vat_total` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `discount_total` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `total_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `paid_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `payment_method` VARCHAR(40) NOT NULL DEFAULT 'bank_transfer',
  `description` TEXT,
  `status` ENUM('active','reversed') NOT NULL DEFAULT 'active',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_sale_code` (`sale_code`),
  KEY `idx_sale_cust` (`customer_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `collections` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `collection_code` VARCHAR(40) NOT NULL,
  `customer_id` INT UNSIGNED DEFAULT NULL,
  `sale_id` INT UNSIGNED DEFAULT NULL,
  `job_id` INT UNSIGNED DEFAULT NULL,
  `amount` DECIMAL(12,2) NOT NULL,
  `method` VARCHAR(40) NOT NULL DEFAULT 'cash',
  `account_id` INT UNSIGNED NOT NULL,
  `collection_date` DATE NOT NULL,
  `notes` TEXT,
  `status` ENUM('active','reversed') NOT NULL DEFAULT 'active',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_col_code` (`collection_code`),
  KEY `idx_col_cust` (`customer_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `expenses` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `expense_code` VARCHAR(40) NOT NULL,
  `title` VARCHAR(180) NOT NULL,
  `category` VARCHAR(100) NOT NULL,
  `expense_date` DATE NOT NULL,
  `amount` DECIMAL(12,2) NOT NULL,
  `vat_amount` DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  `payment_method` VARCHAR(40) NOT NULL DEFAULT 'cash',
  `account_id` INT UNSIGNED NOT NULL,
  `description` TEXT,
  `document_name` VARCHAR(180) DEFAULT '',
  `job_id` INT UNSIGNED DEFAULT NULL,
  `customer_id` INT UNSIGNED DEFAULT NULL,
  `status` ENUM('active','reversed') NOT NULL DEFAULT 'active',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_exp_code` (`expense_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `account_transactions` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `account_id` INT UNSIGNED NOT NULL,
  `tx_type` VARCHAR(32) NOT NULL,
  `amount` DECIMAL(12,2) NOT NULL,
  `reference_type` VARCHAR(40) DEFAULT '',
  `reference_id` INT UNSIGNED DEFAULT NULL,
  `description` TEXT,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_tx_acc` (`account_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `notification_templates` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `channel` VARCHAR(20) NOT NULL,
  `template_key` VARCHAR(80) NOT NULL,
  `name` VARCHAR(140) NOT NULL,
  `subject` VARCHAR(200) DEFAULT '',
  `body` TEXT NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_tpl_key` (`template_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `notification_logs` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `channel` VARCHAR(20) NOT NULL,
  `recipient` VARCHAR(160) NOT NULL,
  `template_key` VARCHAR(80) DEFAULT '',
  `subject` VARCHAR(200) DEFAULT '',
  `body` TEXT NOT NULL,
  `status` VARCHAR(40) NOT NULL DEFAULT 'logged',
  `error_message` TEXT,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `actor_username` VARCHAR(80) NOT NULL,
  `action` VARCHAR(80) NOT NULL,
  `entity_type` VARCHAR(60) NOT NULL,
  `entity_id` VARCHAR(60) DEFAULT '',
  `details` TEXT,
  `ip_address` VARCHAR(64) DEFAULT '',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
