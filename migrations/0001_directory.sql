CREATE TABLE directory_submissions (
  id TEXT PRIMARY KEY NOT NULL,
  account_id TEXT NOT NULL,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  website TEXT NOT NULL,
  domain TEXT NOT NULL,
  topic TEXT NOT NULL,
  summary TEXT NOT NULL,
  offer TEXT NOT NULL DEFAULT '',
  tier TEXT NOT NULL CHECK (tier IN ('standard', 'badge', 'featured')),
  status TEXT NOT NULL CHECK (status IN ('awaiting_payment','paid_featured_review','pending','approved','declined','withdrawn')),
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  paid_at INTEGER,
  approved_at INTEGER,
  verified_at INTEGER,
  badge_checked_at INTEGER,
  UNIQUE(account_id, domain)
);
CREATE UNIQUE INDEX submissions_purchase ON directory_submissions(account_id) WHERE tier = 'featured';
CREATE INDEX submissions_recent ON directory_submissions(account_id, created_at DESC);
CREATE INDEX submissions_review ON directory_submissions(status, created_at);
CREATE INDEX submissions_publish ON directory_submissions(status, tier, approved_at DESC);

CREATE TABLE discovery_runs (
  day TEXT PRIMARY KEY NOT NULL,
  started_at INTEGER NOT NULL,
  finished_at INTEGER,
  attempts INTEGER NOT NULL DEFAULT 1,
  result_count INTEGER
);

CREATE TABLE discovered_social_tools (
  slug TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  website TEXT UNIQUE NOT NULL,
  topic TEXT NOT NULL,
  stars INTEGER NOT NULL DEFAULT 0,
  source_updated_at TEXT NOT NULL,
  discovered_at INTEGER NOT NULL DEFAULT (unixepoch()),
  status TEXT NOT NULL DEFAULT 'auto_indexed' CHECK (status IN ('auto_indexed','hidden','reviewed'))
);
CREATE INDEX discovery_recent ON discovered_social_tools(status, discovered_at DESC, stars DESC);

CREATE TABLE analytics_visitors (
  visitor_id TEXT PRIMARY KEY NOT NULL,
  visit_count INTEGER NOT NULL DEFAULT 1,
  last_seen_at INTEGER NOT NULL DEFAULT (unixepoch())
);

CREATE TABLE analytics_events (
  id INTEGER PRIMARY KEY,
  event_name TEXT NOT NULL,
  target_slug TEXT NOT NULL DEFAULT '',
  entry_point TEXT NOT NULL DEFAULT '/',
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
CREATE INDEX events_group ON analytics_events(event_name, created_at);
CREATE INDEX events_retention ON analytics_events(created_at);
CREATE INDEX visitors_retention ON analytics_visitors(last_seen_at);

CREATE TABLE commercial_links (
  tool_slug TEXT PRIMARY KEY NOT NULL,
  target_url TEXT NOT NULL,
  agreement_ref TEXT NOT NULL,
  commission_note TEXT NOT NULL DEFAULT '',
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);
