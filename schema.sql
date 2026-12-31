-- Reference schema for the Karira cloud sync API.
-- You do NOT need to run this: api.php creates the table automatically on
-- first save/load. Use it only if you prefer to set things up manually in
-- phpMyAdmin.

CREATE TABLE IF NOT EXISTS karira_workspace (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  payload LONGTEXT NOT NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
