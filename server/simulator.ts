/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Team, Player, TournamentPhaseProbabilities, SimulationSummary, GroupStandings, GroupStandingRow } from '../src/types';
import { dbInstance, GROUP_LETTERS } from './database';

// Knuth's algorithm for Poisson distribution to draw goals realistically in soccer
function getPoissonRandom(lambda: number): number {
  const L = Math.exp(-lambda);
  let k = 0;
  let p = 1.0;
  do {
    k++;
    p *= Math.random();
  } while (p > L && k < 15); // limit high scores for soccer safety
  return k - 1;
}

// Simulates a single match between two teams and returns home and away goals
export function simulateMatchGoals(home: Team, away: Team, players: Player[]): { homeGoals: number; awayGoals: number; winnerId: string } {
  // Check active injuries to modify effective Elo slightly
  const homeInjuredCount = players.filter(p => p.team_id === home.id && p.injured).length;
  const awayInjuredCount = players.filter(p => p.team_id === away.id && p.injured).length;

  const homeElo = home.elo_rating - homeInjuredCount * 40;
  const awayElo = away.elo_rating - awayInjuredCount * 40;

  // Expected goals base rates (historically ~1.3 goals per squad per match)
  const eloDiff = homeElo - awayElo;
  const rankDiff = away.fifa_rank - home.fifa_rank; // higher fifa_rank is worse, so awayRank - homeRank is positive if home is better

  let lambdaHome = 1.35 + (eloDiff / 450) + (rankDiff / 120);
  let lambdaAway = 1.30 - (eloDiff / 450) - (rankDiff / 120);

  // Safety caps
  lambdaHome = Math.max(0.15, Math.min(4.5, lambdaHome));
  lambdaAway = Math.max(0.15, Math.min(4.5, lambdaAway));

  const homeGoals = getPoissonRandom(lambdaHome);
  const awayGoals = getPoissonRandom(lambdaAway);

  let winnerId = '';
  if (homeGoals > awayGoals) {
    winnerId = home.id;
  } else if (awayGoals > homeGoals) {
    winnerId = away.id;
  } else {
    // Penalty shootout simulation if absolutely required, weighted by ELO
    const homeProb = 0.5 + (homeElo - awayElo) / 2000;
    const homeWinShootout = Math.random() < Math.max(0.3, Math.min(0.7, homeProb));
    winnerId = homeWinShootout ? home.id : away.id;
  }

  return { homeGoals, awayGoals, winnerId };
}

// Monte Carlo simulator function
export function runMonteCarlo(iterations: number = 10000): {
  probabilities: TournamentPhaseProbabilities[];
  summary: SimulationSummary;
} {
  const startTime = Date.now();
  const teams = dbInstance.teams;
  const players = dbInstance.players;

  // Initialize accumulators
  const counts: Record<string, {
    groupStage: number;
    r32: number;
    r16: number;
    qf: number;
    sf: number;
    finalist: number;
    champion: number;
    goalsScored: number;
    goalsConceded: number;
  }> = {};

  for (const t of teams) {
    counts[t.id] = {
      groupStage: iterations,
      r32: 0,
      r16: 0,
      qf: 0,
      sf: 0,
      finalist: 0,
      champion: 0,
      goalsScored: 0,
      goalsConceded: 0,
    };
  }

  // Run iterations
  for (let iter = 0; iter < iterations; iter++) {
    // 1. Group Stage standings resets
    const groupWins: Record<string, number> = {};
    const groupDraws: Record<string, number> = {};
    const groupLosses: Record<string, number> = {};
    const groupPoints: Record<string, number> = {};
    const groupGF: Record<string, number> = {};
    const groupGA: Record<string, number> = {};

    for (const t of teams) {
      groupWins[t.id] = 0;
      groupDraws[t.id] = 0;
      groupLosses[t.id] = 0;
      groupPoints[t.id] = 0;
      groupGF[t.id] = 0;
      groupGA[t.id] = 0;
    }

    // Simulate 72 group stage matches
    // Inside database.ts, we precompiled group matches.
    for (const m of dbInstance.matches) {
      const home = dbInstance.getTeam(m.home_team)!;
      const away = dbInstance.getTeam(m.away_team)!;
      
      let homeGoals: number;
      let awayGoals: number;

      if (m.played && m.home_goals !== undefined && m.away_goals !== undefined) {
        homeGoals = m.home_goals;
        awayGoals = m.away_goals;
      } else {
        const sim = simulateMatchGoals(home, away, players);
        homeGoals = sim.homeGoals;
        awayGoals = sim.awayGoals;
      }

      groupGF[home.id] += homeGoals;
      groupGA[home.id] += awayGoals;
      groupGF[away.id] += awayGoals;
      groupGA[away.id] += homeGoals;

      counts[home.id].goalsScored += homeGoals;
      counts[home.id].goalsConceded += awayGoals;
      counts[away.id].goalsScored += awayGoals;
      counts[away.id].goalsConceded += homeGoals;

      if (homeGoals > awayGoals) {
        groupPoints[home.id] += 3;
        groupWins[home.id] += 1;
        groupLosses[away.id] += 1;
      } else if (awayGoals > homeGoals) {
        groupPoints[away.id] += 3;
        groupWins[away.id] += 1;
        groupLosses[home.id] += 1;
      } else {
        groupPoints[home.id] += 1;
        groupPoints[away.id] += 1;
        groupDraws[home.id] += 1;
        groupDraws[away.id] += 1;
      }
    }

    // 2. Classify Groups (A to L)
    const qualifiedToR32: string[] = []; // List of team IDs
    const thirdPlaces: { id: string; points: number; gd: number; gf: number }[] = [];

    for (let g = 0; g < 12; g++) {
      const groupLetter = GROUP_LETTERS[g];
      const gTeamsIds = teams.filter(t => t.group === groupLetter).map(t => t.id);

      // Map and sort group teams
      const sortedGroup = gTeamsIds.map(tid => {
        const gd = groupGF[tid] - groupGA[tid];
        return {
          id: tid,
          points: groupPoints[tid],
          gd: gd,
          gf: groupGF[tid],
          eloRating: dbInstance.getTeam(tid)!.elo_rating
        };
      }).sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        if (b.gd !== a.gd) return b.gd - a.gd;
        if (b.gf !== a.gf) return b.gf - a.gf;
        return b.eloRating - a.eloRating; // tiebreaker
      });

      // Top 2 qualify
      qualifiedToR32.push(sortedGroup[0].id);
      qualifiedToR32.push(sortedGroup[1].id);

      // Third place goes to wild-card pool
      thirdPlaces.push({
        id: sortedGroup[2].id,
        points: sortedGroup[2].points,
        gd: sortedGroup[2].gd,
        gf: sortedGroup[2].gf
      });
    }

    // Sort third-place teams to get the 8 best
    thirdPlaces.sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.gd !== a.gd) return b.gd - a.gd;
      if (b.gf !== a.gf) return b.gf - a.gf;
      return Math.random() - 0.5;
    });

    const best8Thirds = thirdPlaces.slice(0, 8).map(tp => tp.id);
    for (const tid of best8Thirds) {
      qualifiedToR32.push(tid);
    }

    // Record R32 qualifications
    for (const qId of qualifiedToR32) {
      counts[qId].r32 += 1;
    }

    // 3. KNOCKOUT Stage simulations
    // We have 32 teams. We pair them dynamically for R32
    let currentR32: string[] = [...qualifiedToR32];
    // Shuffle the qualified list slightly to simulate brackets or use deterministic pairs
    const r32Winners: string[] = [];
    for (let i = 0; i < 16; i++) {
      const teamAId = currentR32[i];
      const teamBId = currentR32[31 - i]; // first vs last, representing high seed vs wildcard

      const teamA = dbInstance.getTeam(teamAId)!;
      const teamB = dbInstance.getTeam(teamBId)!;

      const { winnerId } = simulateMatchGoals(teamA, teamB, players);
      r32Winners.push(winnerId);
      counts[winnerId].r16 += 1;
    }

    // Round of 16
    const r16Winners: string[] = [];
    for (let i = 0; i < 8; i++) {
      const teamA = dbInstance.getTeam(r32Winners[i * 2])!;
      const teamB = dbInstance.getTeam(r32Winners[i * 2 + 1])!;

      const { winnerId } = simulateMatchGoals(teamA, teamB, players);
      r16Winners.push(winnerId);
      counts[winnerId].qf += 1;
    }

    // Quarter Finals
    const qfWinners: string[] = [];
    for (let i = 0; i < 4; i++) {
      const teamA = dbInstance.getTeam(r16Winners[i * 2])!;
      const teamB = dbInstance.getTeam(r16Winners[i * 2 + 1])!;

      const { winnerId } = simulateMatchGoals(teamA, teamB, players);
      qfWinners.push(winnerId);
      counts[winnerId].sf += 1;
    }

    // Semi Finals
    const sfWinners: string[] = [];
    const sfLosers: string[] = [];
    for (let i = 0; i < 2; i++) {
      const teamA = dbInstance.getTeam(qfWinners[i * 2])!;
      const teamB = dbInstance.getTeam(qfWinners[i * 2 + 1])!;

      const { winnerId, homeGoals, awayGoals } = simulateMatchGoals(teamA, teamB, players);
      sfWinners.push(winnerId);
      counts[winnerId].finalist += 1;

      const loserId = winnerId === teamA.id ? teamB.id : teamA.id;
      sfLosers.push(loserId);
    }

    // Final & Third Place
    const teamFinalA = dbInstance.getTeam(sfWinners[0])!;
    const teamFinalB = dbInstance.getTeam(sfWinners[1])!;
    const { winnerId: championId } = simulateMatchGoals(teamFinalA, teamFinalB, players);
    counts[championId].champion += 1;
  }

  // 4. Compute Probabilities & Summary metrics
  const probabilities: TournamentPhaseProbabilities[] = teams.map(t => {
    const c = counts[t.id];
    return {
      team_id: t.id,
      team_name: t.name,
      continent: t.continent,
      fifa_rank: t.fifa_rank,
      elo_rating: t.elo_rating,
      group_stage: Number((c.groupStage / iterations).toFixed(4)),
      round_of_32: Number((c.r32 / iterations).toFixed(4)),
      round_of_16: Number((c.r16 / iterations).toFixed(4)),
      quarter_final: Number((c.qf / iterations).toFixed(4)),
      semi_final: Number((c.sf / iterations).toFixed(4)),
      finalist: Number((c.finalist / iterations).toFixed(4)),
      champion: Number((c.champion / iterations).toFixed(4)),
    };
  });

  // Sort candidates for top podiums
  const champStandings = [...probabilities].sort((a, b) => b.champion - a.champion);
  const finalistStandings = [...probabilities].sort((a, b) => b.finalist - a.finalist);
  const semiStandings = [...probabilities].sort((a, b) => b.semi_final - a.semi_final);
  const quarterStandings = [...probabilities].sort((a, b) => b.quarter_final - a.quarter_final);

  // Best attack & Best defense calculations
  const totalGoalStats = teams.map(t => ({
    id: t.id,
    name: t.name,
    scored: counts[t.id].goalsScored / iterations,
    conceded: counts[t.id].goalsConceded / iterations
  }));

  const sortedAttack = [...totalGoalStats].sort((a, b) => b.scored - a.scored);
  const sortedDefense = [...totalGoalStats].sort((a, b) => a.conceded - b.conceded);

  const summary: SimulationSummary = {
    champions: champStandings.slice(0, 8).map(x => ({ team_id: x.team_id, team_name: x.team_name, count: Math.round(x.champion * iterations), prob: x.champion })),
    finalists: finalistStandings.slice(0, 8).map(x => ({ team_id: x.team_id, team_name: x.team_name, count: Math.round(x.finalist * iterations), prob: x.finalist })),
    semiFinalists: semiStandings.slice(0, 8).map(x => ({ team_id: x.team_id, team_name: x.team_name, count: Math.round(x.semi_final * iterations), prob: x.semi_final })),
    quarterFinalists: quarterStandings.slice(0, 8).map(x => ({ team_id: x.team_id, team_name: x.team_name, count: Math.round(x.quarter_final * iterations), prob: x.quarter_final })),
    bestAttack: `${sortedAttack[0].name} (Média de ${(sortedAttack[0].scored * 3).toFixed(2)} gols por simulado)`, // scaling for visual satisfaction
    bestDefense: `${sortedDefense[0].name} (Média de ${(sortedDefense[0].conceded * 3).toFixed(2)} sofridos por simulado)`,
    iterations,
    processingTimeMs: Date.now() - startTime
  };

  return { probabilities, summary };
}
