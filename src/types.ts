/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Core Data Models
export interface Team {
  id: string;
  name: string;
  fifa_rank: number;
  elo_rating: number;
  market_value: number; // in millions of EUR
  continent: string;
  group?: string; // e.g. 'A', 'B', etc.
  group_id?: string; // Synonymous with database constraint for validation
  flag_url?: string;
  logoUrl?: string; // Optional custom SVG
}

export interface Player {
  id: string;
  team_id: string;
  name: string;
  position: 'Goleiro' | 'Defensor' | 'Meio-Campista' | 'Atacante';
  age: number;
  market_value: number; // in millions of EUR
  goals: number;
  assists: number;
  injured: boolean;
  rating?: number; // FIFA rating 1-99
}

export interface Match {
  id: string;
  date: string;
  home_team: string; // Team ID
  away_team: string; // Team ID
  home_goals?: number;
  away_goals?: number;
  competition: string;
  phase: 'Group' | 'Round of 32' | 'Round of 16' | 'Quarter-Finals' | 'Semi-Finals' | 'Third-Place' | 'Final';
  group?: string; // e.g., 'A', 'B', etc.
  played: boolean;
  winner_id?: string; // For knockout stages in case of penalty shootouts
}

export interface Prediction {
  id: string;
  team: string; // Team ID or name
  title_probability: number;
  final_probability: number;
  semi_probability: number;
  quarter_probability: number;
}

// User & Authentication Models
export interface User {
  id: string;
  username: string;
  email: string;
  token?: string;
  saved_bracket?: any;
}

// Simulation Results Models
export interface GroupStandingRow {
  team_id: string;
  team_name: string;
  points: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goals_for: number;
  goals_against: number;
  goal_difference: number;
  elo_rating: number;
  fifa_rank: number;
  market_value: number;
}

export interface GroupStandings {
  group_letter: string;
  standings: GroupStandingRow[];
}

export interface TournamentPhaseProbabilities {
  team_id: string;
  team_name: string;
  continent: string;
  fifa_rank: number;
  elo_rating: number;
  group_stage: number; // chance of group stage play
  round_of_32: number; // chance of making Round of 32
  round_of_16: number; // chance of making Round of 16
  quarter_final: number; // chance of making Quarter-Finals
  semi_final: number; // chance of making Semi-Finals
  finalist: number; // chance of making Final
  champion: number; // chance of winning the Title
}

export interface SimulationSummary {
  champions: { team_name: string; team_id: string; count: number; prob: number }[];
  finalists: { team_name: string; team_id: string; count: number; prob: number }[];
  semiFinalists: { team_name: string; team_id: string; count: number; prob: number }[];
  quarterFinalists: { team_name: string; team_id: string; count: number; prob: number }[];
  bestAttack: string;
  bestDefense: string;
  iterations: number;
  processingTimeMs: number;
}

export interface KnockoutBracketState {
  r32: Match[];
  r16: Match[];
  qf: Match[];
  sf: Match[];
  final: Match;
  thirdPlace?: Match;
}
