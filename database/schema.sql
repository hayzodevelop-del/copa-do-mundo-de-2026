-- 
-- WORLD CUP 2026 AI PREDICTOR - PostgreSQL Schema Blueprint
-- Production-ready schema for relational database persistence
-- 

-- Enable extensions if needed
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Table: Teams
CREATE TABLE IF NOT EXISTS teams (
    id VARCHAR(10) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    fifa_rank INTEGER NOT NULL,
    elo_rating INTEGER NOT NULL,
    market_value NUMERIC(12,2) NOT NULL, -- in Millions of EUR
    continent VARCHAR(100) NOT NULL,
    group_id CHAR(1) NOT NULL CHECK (group_id IN ('A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table: Players
CREATE TABLE IF NOT EXISTS players (
    id VARCHAR(50) PRIMARY KEY DEFAULT uuid_generate_v4()::text,
    team_id VARCHAR(10) REFERENCES teams(id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    position VARCHAR(50) CHECK (position IN ('Goleiro', 'Defensor', 'Meio-Campista', 'Atacante')),
    age INTEGER NOT NULL,
    market_value NUMERIC(12,2) NOT NULL, -- in millions
    goals INTEGER DEFAULT 0,
    assists INTEGER DEFAULT 0,
    injured BOOLEAN DEFAULT FALSE,
    rating INTEGER CHECK (rating BETWEEN 1 AND 99),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table: Matches
CREATE TABLE IF NOT EXISTS matches (
    id VARCHAR(50) PRIMARY KEY DEFAULT uuid_generate_v4()::text,
    date DATE NOT NULL,
    home_team VARCHAR(10) REFERENCES teams(id) ON DELETE RESTRICT,
    away_team VARCHAR(10) REFERENCES teams(id) ON DELETE RESTRICT,
    home_goals INTEGER,
    away_goals INTEGER,
    competition VARCHAR(150) DEFAULT 'Copa do Mundo FIFA 2026',
    phase VARCHAR(50) CHECK (phase IN ('Group', 'Round of 32', 'Round of 16', 'Quarter-Finals', 'Semi-Finals', 'Third-Place', 'Final')),
    group_letter CHAR(1),
    played BOOLEAN DEFAULT FALSE,
    winner_id VARCHAR(10) REFERENCES teams(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table: Predictions
CREATE TABLE IF NOT EXISTS predictions (
    id VARCHAR(50) PRIMARY KEY DEFAULT uuid_generate_v4()::text,
    team_id VARCHAR(10) REFERENCES teams(id) ON DELETE CASCADE,
    title_probability NUMERIC(5,4) NOT NULL,
    final_probability NUMERIC(5,4) NOT NULL,
    semi_probability NUMERIC(5,4) NOT NULL,
    quarter_probability NUMERIC(5,4) NOT NULL,
    round_16_probability NUMERIC(5,4) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Table: Users (with password encryption details)
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(50) PRIMARY KEY DEFAULT uuid_generate_v4()::text,
    username VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    saved_bracket JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for lightning fast queries
CREATE INDEX IF NOT EXISTS idx_players_team_id ON players(team_id);
CREATE INDEX IF NOT EXISTS idx_matches_teams ON matches(home_team, away_team);
CREATE INDEX IF NOT EXISTS idx_predictions_probs ON predictions(title_probability DESC);

-- Automatic Updated_At Trigger Function
CREATE OR REPLACE FUNCTION update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_teams_modtime BEFORE UPDATE ON teams FOR EACH ROW EXECUTE PROCEDURE update_modified_column();
CREATE TRIGGER update_players_modtime BEFORE UPDATE ON players FOR EACH ROW EXECUTE PROCEDURE update_modified_column();
CREATE TRIGGER update_users_modtime BEFORE UPDATE ON users FOR EACH ROW EXECUTE PROCEDURE update_modified_column();
