-- Users
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  avatar TEXT,
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
);

-- Characters
CREATE TABLE IF NOT EXISTS characters (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  race TEXT NOT NULL,
  class TEXT NOT NULL,
  level INTEGER NOT NULL DEFAULT 1,
  experience INTEGER NOT NULL DEFAULT 0,

  -- Stats (stored as JSON)
  stats TEXT NOT NULL,

  current_hp INTEGER NOT NULL,
  max_hp INTEGER NOT NULL,

  -- JSON fields
  inventory TEXT NOT NULL DEFAULT '[]',
  abilities TEXT NOT NULL DEFAULT '[]',

  background TEXT,
  personality TEXT,
  goals TEXT,

  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_characters_user_id ON characters(user_id);

-- Games
CREATE TABLE IF NOT EXISTS games (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  creator_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'setup',

  current_scene TEXT,
  game_state TEXT NOT NULL DEFAULT '{}',

  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  last_activity_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),

  FOREIGN KEY (creator_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_games_status ON games(status);
CREATE INDEX IF NOT EXISTS idx_games_last_activity ON games(last_activity_at);

-- Game Players
CREATE TABLE IF NOT EXISTS game_players (
  game_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  character_id TEXT NOT NULL,
  joined_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  is_active INTEGER NOT NULL DEFAULT 1,

  PRIMARY KEY (game_id, user_id),
  FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (character_id) REFERENCES characters(id) ON DELETE CASCADE
);

-- NPCs
CREATE TABLE IF NOT EXISTS npcs (
  id TEXT PRIMARY KEY,
  game_id TEXT NOT NULL,
  name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  description TEXT NOT NULL,
  personality TEXT NOT NULL,

  player2_id TEXT,
  system_prompt TEXT NOT NULL,

  stats TEXT,
  current_hp INTEGER,
  max_hp INTEGER,

  is_hostile INTEGER NOT NULL DEFAULT 0,
  faction TEXT,

  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),

  FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_npcs_game_id ON npcs(game_id);
CREATE INDEX IF NOT EXISTS idx_npcs_player2_id ON npcs(player2_id);

-- Chat Messages
CREATE TABLE IF NOT EXISTS chat_messages (
  id TEXT PRIMARY KEY,
  game_id TEXT NOT NULL,
  type TEXT NOT NULL,

  sender_id TEXT,
  sender_name TEXT NOT NULL,

  content TEXT NOT NULL,

  dice_roll TEXT,
  action_result TEXT,

  timestamp INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),

  FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_chat_game_id ON chat_messages(game_id);
CREATE INDEX IF NOT EXISTS idx_chat_timestamp ON chat_messages(timestamp);

-- Game Memory
CREATE TABLE IF NOT EXISTS game_memory (
  game_id TEXT PRIMARY KEY,

  short_term TEXT NOT NULL DEFAULT '[]',
  long_term TEXT NOT NULL DEFAULT '[]',
  relationships TEXT NOT NULL DEFAULT '{}',
  discoveries TEXT NOT NULL DEFAULT '[]',

  updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),

  FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
);

-- Encounters
CREATE TABLE IF NOT EXISTS encounters (
  id TEXT PRIMARY KEY,
  game_id TEXT NOT NULL,
  type TEXT NOT NULL,

  participants TEXT NOT NULL DEFAULT '[]',
  turn_order TEXT NOT NULL DEFAULT '[]',
  current_turn_index INTEGER NOT NULL DEFAULT 0,

  round INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'active',

  started_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  completed_at INTEGER,

  FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_encounters_game_id ON encounters(game_id);
CREATE INDEX IF NOT EXISTS idx_encounters_status ON encounters(status);
