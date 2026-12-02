-- Allow score-calculator visitors to contribute anonymized question data without creating an account.
-- Run once after 0002_progress_papers_auth.sql.
-- Existing submissions are preserved; user_id becomes nullable for new guest submissions.
PRAGMA foreign_keys = OFF;

CREATE TABLE paper_submissions_new (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  exam_name TEXT NOT NULL,
  exam_date TEXT,
  exam_year INTEGER,
  shift TEXT,
  question_count INTEGER NOT NULL DEFAULT 0,
  object_key TEXT NOT NULL UNIQUE,
  consent_recorded INTEGER NOT NULL CHECK (consent_recorded IN (0, 1)),
  rights_attested INTEGER NOT NULL CHECK (rights_attested IN (0, 1)),
  consent_version TEXT NOT NULL DEFAULT 'examgati-question-bank-v1',
  rights_status TEXT NOT NULL DEFAULT 'pending_review' CHECK (rights_status IN ('pending_review', 'verified', 'rejected')),
  status TEXT NOT NULL DEFAULT 'review' CHECK (status IN ('review', 'approved', 'rejected')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  review_note TEXT,
  reviewed_by TEXT,
  reviewed_at TEXT,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

INSERT INTO paper_submissions_new (
  id,user_id,exam_name,exam_date,exam_year,shift,question_count,object_key,
  consent_recorded,rights_attested,consent_version,rights_status,status,
  created_at,updated_at,review_note,reviewed_by,reviewed_at
)
SELECT
  id,user_id,exam_name,exam_date,exam_year,shift,question_count,object_key,
  consent_recorded,rights_attested,'legacy-before-v1',rights_status,status,
  created_at,updated_at,review_note,reviewed_by,reviewed_at
FROM paper_submissions;

DROP TABLE paper_submissions;
ALTER TABLE paper_submissions_new RENAME TO paper_submissions;
CREATE INDEX IF NOT EXISTS idx_paper_submissions_status ON paper_submissions(status, exam_name, exam_year);

CREATE TABLE IF NOT EXISTS paper_submission_rate_limits (
  ip_hash TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL DEFAULT 0,
  window_started_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

PRAGMA foreign_keys = ON;
