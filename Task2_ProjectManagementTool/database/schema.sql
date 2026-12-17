-- CodeAlpha Project Management Tool (TeamTrack) - database schema
-- Works on MySQL 8 and MariaDB 10.4+. Import in phpMyAdmin or: mysql -u root -p < database/schema.sql

DROP DATABASE IF EXISTS codealpha_pm;
CREATE DATABASE codealpha_pm CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE codealpha_pm;

CREATE TABLE users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB;

CREATE TABLE projects (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  owner_id    INT UNSIGNED NOT NULL,
  name        VARCHAR(100) NOT NULL,
  description TEXT         NULL,
  status      ENUM('active','on_hold','completed') NOT NULL DEFAULT 'active',
  deadline    DATE         NULL,
  created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_projects_owner FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE,
  KEY idx_projects_owner (owner_id),
  KEY idx_projects_status (status)
) ENGINE=InnoDB;

-- Team membership. The owner also has a row here (role = 'owner').
CREATE TABLE project_members (
  project_id INT UNSIGNED NOT NULL,
  user_id    INT UNSIGNED NOT NULL,
  role       ENUM('owner','member') NOT NULL DEFAULT 'member',
  joined_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (project_id, user_id),
  CONSTRAINT fk_pm_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_pm_user    FOREIGN KEY (user_id)    REFERENCES users(id)    ON DELETE CASCADE,
  KEY idx_pm_user (user_id)
) ENGINE=InnoDB;

CREATE TABLE tasks (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id   INT UNSIGNED NOT NULL,
  created_by   INT UNSIGNED NOT NULL,
  assignee_id  INT UNSIGNED NULL,
  title        VARCHAR(150) NOT NULL,
  description  TEXT         NULL,
  priority     ENUM('low','medium','high') NOT NULL DEFAULT 'medium',
  status       ENUM('pending','in_progress','completed') NOT NULL DEFAULT 'pending',
  due_date     DATE         NULL,
  completed_at TIMESTAMP    NULL,
  created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_tasks_project  FOREIGN KEY (project_id)  REFERENCES projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_tasks_creator  FOREIGN KEY (created_by)  REFERENCES users(id)    ON DELETE CASCADE,
  CONSTRAINT fk_tasks_assignee FOREIGN KEY (assignee_id) REFERENCES users(id)    ON DELETE SET NULL,
  KEY idx_tasks_project_status (project_id, status),
  KEY idx_tasks_assignee (assignee_id),
  KEY idx_tasks_due (due_date)
) ENGINE=InnoDB;
