/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { dbInstance } from './database';
import { Match, Team, Player } from '../src/types';

export interface LiveGoalEvent {
  min: number;
  team: 'home' | 'away';
  scorer: string;
}

export interface ServerLiveMatch {
  id: string;
  home_team: string;
  away_team: string;
  home_goals: number;
  away_goals: number;
  played: boolean;
  group: string;
  timeline: LiveGoalEvent[];
}

export class ServerLiveEngine {
  public isLive = false;
  public currentGroup = '';
  public minute = 0;
  public matches: ServerLiveMatch[] = [];
  public events: { id: string; min: number; type: 'goal' | 'start' | 'halftime' | 'danger' | 'end'; text: string }[] = [];
  private intervalId: NodeJS.Timeout | null = null;

  public startSimulation(groupLetter: string) {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }

    // Get group matches
    const groupMatches = dbInstance.matches.filter(m => m.group === groupLetter);
    if (groupMatches.length === 0) {
      return false;
    }

    this.isLive = true;
    this.currentGroup = groupLetter;
    this.minute = 0;
    this.events = [
      {
        id: 'start',
        min: 0,
        type: 'start',
        text: `🎙️ Sejam bem-vindos! Apito inicial em todas as sedes! A bola está rolando para as partidas em tempo real do Grupo ${groupLetter}!`
      }
    ];

    // Set up matches with pre-scheduled timeline scorers and final expectations
    this.matches = groupMatches.map(m => {
      const homeTeamObj = dbInstance.teams.find(t => t.id === m.home_team);
      const awayTeamObj = dbInstance.teams.find(t => t.id === m.away_team);
      if (!homeTeamObj || !awayTeamObj) {
        return {
          id: m.id,
          home_team: m.home_team,
          away_team: m.away_team,
          home_goals: 0,
          away_goals: 0,
          played: false,
          group: groupLetter,
          timeline: []
        };
      }

      const eloDiff = homeTeamObj.elo_rating - awayTeamObj.elo_rating;
      const rankDiff = awayTeamObj.fifa_rank - homeTeamObj.fifa_rank;
      
      const homeWeight = 1.3 + (eloDiff / 450) + (rankDiff / 100);
      const awayWeight = 1.3 - (eloDiff / 450) - (rankDiff / 100);

      const expectedHomeG = Math.max(0.3, Math.min(5.0, homeWeight + (Math.random() * 0.9)));
      const expectedAwayG = Math.max(0.3, Math.min(5.0, awayWeight + (Math.random() * 0.9)));

      const finalHomeG = Math.floor(Math.random() < (expectedHomeG - Math.floor(expectedHomeG)) ? expectedHomeG + 1 : expectedHomeG);
      const finalAwayG = Math.floor(Math.random() < (expectedAwayG - Math.floor(expectedAwayG)) ? expectedAwayG + 1 : expectedAwayG);

      const homeSquad = dbInstance.players.filter(p => p.team_id === m.home_team);
      const awaySquad = dbInstance.players.filter(p => p.team_id === m.away_team);

      const getScorer = (teamPlayers: Player[]) => {
        if (teamPlayers.length > 0) {
          const strikerMid = teamPlayers.filter(p => p.position === 'Atacante' || p.position === 'Meio-Campista');
          const pool = strikerMid.length > 0 ? strikerMid : teamPlayers;
          const randomPlay = pool[Math.floor(Math.random() * pool.length)];
          return randomPlay.name;
        }
        const fallbacks = ['Silva', 'Santos', 'Sanches', 'Smith', 'Müller', 'Griezmann', 'Kovacic', 'Ali'];
        return fallbacks[Math.floor(Math.random() * fallbacks.length)];
      };

      const matchTimeline: LiveGoalEvent[] = [];
      for (let g = 0; g < finalHomeG; g++) {
        matchTimeline.push({
          min: Math.floor(Math.random() * 88) + 1,
          team: 'home',
          scorer: getScorer(homeSquad)
        });
      }

      for (let g = 0; g < finalAwayG; g++) {
        matchTimeline.push({
          min: Math.floor(Math.random() * 88) + 1,
          team: 'away',
          scorer: getScorer(awaySquad)
        });
      }

      matchTimeline.sort((a, b) => a.min - b.min);

      return {
        id: m.id,
        home_team: m.home_team,
        away_team: m.away_team,
        home_goals: 0,
        away_goals: 0,
        played: false,
        group: groupLetter,
        timeline: matchTimeline
      };
    });

    dbInstance.log(`[SIMULAÇÃO REALTIME BACKEND] Iniciada transmissão ao vivo para Grupo ${groupLetter}.`);

    // The simulation ticks every second on the server, simulating 3-4 game minutes at a time
    this.intervalId = setInterval(() => {
      const step = 3;
      const nextMin = this.minute + step;

      if (nextMin >= 90) {
        this.finishSimulation();
        return;
      }

      const prevMin = this.minute;
      this.minute = nextMin;

      // Check for half-time
      if (prevMin < 45 && nextMin >= 45) {
        this.events.unshift({
          id: `half-${Date.now()}`,
          min: 45,
          type: 'halftime',
          text: '⏸️ Intervalo regulamentar! Os times vão para o vestiário redefinir suas estratégias táticas!'
        });
      }

      // Check goals for all matches in this chunk of minutes
      this.matches.forEach(lm => {
        const goalsThisTick = lm.timeline.filter(e => e.min > prevMin && e.min <= nextMin);
        goalsThisTick.forEach(goal => {
          if (goal.team === 'home') lm.home_goals += 1;
          else lm.away_goals += 1;

          const scoringTeam = goal.team === 'home' ? dbInstance.teams.find(t => t.id === lm.home_team) : dbInstance.teams.find(t => t.id === lm.away_team);
          const opponentTeam = goal.team === 'home' ? dbInstance.teams.find(t => t.id === lm.away_team) : dbInstance.teams.find(t => t.id === lm.home_team);

          this.events.unshift({
            id: `goal-${lm.id}-${goal.min}-${Math.random()}`,
            min: goal.min,
            type: 'goal',
            text: `⚽ GOOOL DO ${scoringTeam?.name?.toUpperCase()}! ${goal.scorer} balança as redes aos ${goal.min}'! (${scoringTeam?.name} ${lm.home_goals} x ${lm.away_goals} ${opponentTeam?.name})`
          });
        });
      });

      // Randomized gameplay events for maximum premium feel
      if (Math.random() < 0.25) {
        const randomMatch = this.matches[Math.floor(Math.random() * this.matches.length)];
        const teamH = dbInstance.teams.find(t => t.id === randomMatch.home_team);
        const teamA = dbInstance.teams.find(t => t.id === randomMatch.away_team);
        if (teamH && teamA) {
          const eventsList = [
            `🧤 Defesaça fantástica no ângulo! Mantendo o marcador de ${teamH.name} e ${teamA.name} inalterado!`,
            `🟨 Cartão Amarelo por falta tática dura na intermediária.`,
            `💥 Na trave! Bola pega efeito impressionante e assusta a torcida ao estourar na trave horizontal!`,
            `🚑 Jogador caído após pancada de cabeça em disputa aérea, departamento médico em campo.`
          ];
          const text = eventsList[Math.floor(Math.random() * eventsList.length)];
          this.events.unshift({
            id: `env-${this.minute}-${Math.random()}`,
            min: this.minute,
            type: 'danger',
            text: `${this.minute}' - ${text}`
          });
        }
      }

    }, 1000); // 1 tick per second (1000ms) = 3 minutes of game time

    return true;
  }

  public finishSimulation() {
    this.minute = 90;
    this.isLive = false;
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }

    this.events.unshift({
      id: 'end',
      min: 90,
      type: 'end',
      text: `🏁 Fim de papo em todos os gramados do Grupo ${this.currentGroup}! Os placares foram consolidados no servidor e as estatísticas de probabilidades globais foram reavaliadas.`
    });

    // Bulk update the official dbInstance matches
    const updates = this.matches.map(lm => {
      const match = dbInstance.matches.find(m => m.id === lm.id);
      if (match) {
        match.played = true;
        match.home_goals = lm.home_goals;
        match.away_goals = lm.away_goals;
        if (lm.home_goals > lm.away_goals) {
          match.winner_id = lm.home_team;
        } else if (lm.away_goals > lm.home_goals) {
          match.winner_id = lm.away_team;
        } else {
          match.winner_id = undefined;
        }
      }
      return match;
    });

    dbInstance.log(`[SIMULAÇÃO REALTIME BACKEND] Concluída rodada do Grupo ${this.currentGroup}. ${updates.length} partidas oficializadas.`);
  }

  public resetGroup(groupLetter: string) {
    if (this.currentGroup === groupLetter && this.isLive) {
      this.stopSimulation();
    }
    const groupMatches = dbInstance.matches.filter(m => m.group === groupLetter);
    groupMatches.forEach(m => {
      m.played = false;
      m.home_goals = undefined;
      m.away_goals = undefined;
      m.winner_id = undefined;
    });
    dbInstance.log(`[SIMULAÇÃO REALTIME BACKEND] Jogos do Grupo ${groupLetter} foram redefinidos para pendentes.`);
  }

  public stopSimulation() {
    this.isLive = false;
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }
}

export const serverLiveEngine = new ServerLiveEngine();
