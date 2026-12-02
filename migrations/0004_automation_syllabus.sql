-- Run once after 0003_guest_question_submissions.sql
ALTER TABLE current_affairs ADD COLUMN one_liner_hi TEXT;
ALTER TABLE current_affairs ADD COLUMN one_liner_en TEXT;
ALTER TABLE current_affairs ADD COLUMN month_key TEXT;

CREATE INDEX IF NOT EXISTS idx_ca_month_key ON current_affairs(month_key, status);

CREATE TABLE IF NOT EXISTS official_feed_log (
  id TEXT PRIMARY KEY,
  exam_name TEXT NOT NULL,
  portal_url TEXT NOT NULL,
  headline TEXT NOT NULL,
  published_at TEXT NOT NULL
);
