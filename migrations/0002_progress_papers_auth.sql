-- Apply after 0001_init.sql. This migration is additive and safe for an existing D1 database.
ALTER TABLE users ADD COLUMN phone TEXT;
ALTER TABLE users ADD COLUMN google_sub TEXT;
ALTER TABLE users ADD COLUMN auth_provider TEXT NOT NULL DEFAULT 'email';
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_phone ON users(phone) WHERE phone IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_google_sub ON users(google_sub) WHERE google_sub IS NOT NULL;

CREATE TABLE IF NOT EXISTS attempts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('mock-test', 'manual-score', 'imported-score')),
  title TEXT NOT NULL,
  score REAL NOT NULL,
  max_score REAL NOT NULL,
  correct INTEGER NOT NULL,
  wrong INTEGER NOT NULL,
  skipped INTEGER NOT NULL,
  accuracy REAL NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_attempts_user_date ON attempts(user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS paper_submissions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  exam_name TEXT NOT NULL,
  exam_date TEXT,
  exam_year INTEGER,
  shift TEXT,
  question_count INTEGER NOT NULL DEFAULT 0,
  object_key TEXT NOT NULL UNIQUE,
  consent_recorded INTEGER NOT NULL CHECK (consent_recorded IN (0, 1)),
  rights_attested INTEGER NOT NULL CHECK (rights_attested IN (0, 1)),
  rights_status TEXT NOT NULL DEFAULT 'pending_review' CHECK (rights_status IN ('pending_review', 'verified', 'rejected')),
  status TEXT NOT NULL DEFAULT 'review' CHECK (status IN ('review', 'approved', 'rejected')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_paper_submissions_status ON paper_submissions(status, exam_name, exam_year);

CREATE TABLE IF NOT EXISTS question_bank (
  id TEXT PRIMARY KEY,
  submission_id TEXT NOT NULL,
  exam_name TEXT NOT NULL,
  exam_year INTEGER,
  shift TEXT,
  question_no TEXT NOT NULL,
  question_id TEXT,
  question_text TEXT NOT NULL,
  options_json TEXT NOT NULL,
  correct_answer TEXT NOT NULL,
  section TEXT,
  source_language TEXT NOT NULL DEFAULT 'unknown',
  translation_status TEXT NOT NULL DEFAULT 'unverified' CHECK (translation_status IN ('unverified', 'verified')),
  rights_status TEXT NOT NULL DEFAULT 'pending_review' CHECK (rights_status IN ('pending_review', 'verified', 'rejected')),
  status TEXT NOT NULL DEFAULT 'review' CHECK (status IN ('review', 'approved', 'rejected')),
  created_at TEXT NOT NULL,
  FOREIGN KEY (submission_id) REFERENCES paper_submissions(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_question_bank_search ON question_bank(status, exam_name, exam_year, section);

-- Optional manually verified bilingual translations. Never auto-mark translated content verified.
ALTER TABLE question_bank ADD COLUMN question_hi TEXT;
ALTER TABLE question_bank ADD COLUMN question_en TEXT;
ALTER TABLE question_bank ADD COLUMN options_hi_json TEXT;
ALTER TABLE question_bank ADD COLUMN options_en_json TEXT;
ALTER TABLE question_bank ADD COLUMN explanation_hi TEXT;
ALTER TABLE question_bank ADD COLUMN explanation_en TEXT;

ALTER TABLE question_bank ADD COLUMN subject TEXT;
ALTER TABLE question_bank ADD COLUMN topic TEXT;
ALTER TABLE question_bank ADD COLUMN difficulty TEXT NOT NULL DEFAULT 'Medium';
ALTER TABLE paper_submissions ADD COLUMN review_note TEXT;
ALTER TABLE paper_submissions ADD COLUMN reviewed_by TEXT;
ALTER TABLE paper_submissions ADD COLUMN reviewed_at TEXT;
