-- 
-- WORLD CUP 2026 - Official FIFA Group Structure Migration
-- Adds group_id to teams and locks the assignment constraint (A-L).
-- 

-- 1. Add group_id column to the teams table
ALTER TABLE teams ADD COLUMN group_id CHAR(1);

-- 2. Add constraint to restrict values to official FIFA groups A-L
ALTER TABLE teams ADD CONSTRAINT chk_teams_group_id CHECK (group_id IN ('A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'));

-- 3. Assign all 48 qualified countries to their official groups
-- Group A
UPDATE teams SET group_id = 'A' WHERE id IN ('MEX', 'COL', 'MLI', 'NZL');

-- Group B
UPDATE teams SET group_id = 'B' WHERE id IN ('CAN', 'ECU', 'NGA', 'IRQ');

-- Group C
UPDATE teams SET group_id = 'C' WHERE id IN ('ARG', 'URU', 'MAR', 'AUS');

-- Group D
UPDATE teams SET group_id = 'D' WHERE id IN ('USA', 'DEN', 'EGY', 'JAM');

-- Group E
UPDATE teams SET group_id = 'E' WHERE id IN ('BRA', 'POL', 'CMR', 'UZB');

-- Group F
UPDATE teams SET group_id = 'F' WHERE id IN ('FRA', 'CRO', 'TUN', 'KSA');

-- Group G
UPDATE teams SET group_id = 'G' WHERE id IN ('ESP', 'SUI', 'ALG', 'PAN');

-- Group H
UPDATE teams SET group_id = 'H' WHERE id IN ('ENG', 'SWE', 'GHA', 'UAE');

-- Group I
UPDATE teams SET group_id = 'I' WHERE id IN ('POR', 'PER', 'SEN', 'KOR');

-- Group J
UPDATE teams SET group_id = 'J' WHERE id IN ('GER', 'UKR', 'RSA', 'JPN');

-- Group K
UPDATE teams SET group_id = 'K' WHERE id IN ('BEL', 'AUT', 'CRC', 'IRN');

-- Group L
UPDATE teams SET group_id = 'L' WHERE id IN ('NED', 'WAL', 'CIV', 'QAT');

-- 4. Set the column to NOT NULL to enforce group assignment for all teams
ALTER TABLE teams ALTER COLUMN group_id SET NOT NULL;
