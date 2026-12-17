-- Run once as the MySQL root user:  mysql -u root -p < database/setup.sql
CREATE DATABASE IF NOT EXISTS financeflow
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'financeflow_user'@'localhost' IDENTIFIED BY 'change_me';
GRANT ALL PRIVILEGES ON financeflow.* TO 'financeflow_user'@'localhost';
FLUSH PRIVILEGES;
