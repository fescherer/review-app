-- Numbered 006: some data folders already reached version 5 with an earlier (since removed) migration,
-- so a new "005" would be skipped there.
-- Extra files of a reference, next to its main file (which stays in refs). Stored in references/<ref id>/.
-- Same shape as the files of reviews / list items (images table), without the cover flag.

CREATE TABLE ref_files (
  id              TEXT PRIMARY KEY,
  ref_id          TEXT NOT NULL REFERENCES refs(id) ON DELETE CASCADE,
  path            TEXT NOT NULL,
  thumbnail_path  TEXT NOT NULL DEFAULT '',
  position        INTEGER NOT NULL DEFAULT 0,
  file_type       TEXT NOT NULL CHECK (file_type IN ('image', 'video', 'text', 'other')),
  file_name       TEXT,
  file_size       INTEGER
);

CREATE INDEX idx_ref_files_ref ON ref_files(ref_id);
