-- Numbered 007 (after 006_reference_files.sql).
-- List items can be tagged with the same free-form tags as references (ref_tags).

CREATE TABLE list_item_tag_links (
  item_id  TEXT NOT NULL REFERENCES list_items(id) ON DELETE CASCADE,
  tag_id   TEXT NOT NULL REFERENCES ref_tags(id) ON DELETE CASCADE,
  PRIMARY KEY (item_id, tag_id)
);

CREATE INDEX idx_list_item_tag_links_tag ON list_item_tag_links(tag_id);
