/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Team, Player, Match, User } from '../src/types';

// Concrete, highly realistic dataset for the 48 qualified countries of World Cup 2026
export const INITIAL_TEAMS: Team[] = [
  // Grupo A
  { id: 'MEX', name: 'México', fifa_rank: 16, elo_rating: 1840, market_value: 220, continent: 'América do Norte (Co-Anfitrião)' },
  { id: 'COL', name: 'Colômbia', fifa_rank: 12, elo_rating: 1940, market_value: 280, continent: 'América do Sul' },
  { id: 'MLI', name: 'Mali', fifa_rank: 44, elo_rating: 1715, market_value: 110, continent: 'África' },
  { id: 'NZL', name: 'Nova Zelândia', fifa_rank: 85, elo_rating: 1550, market_value: 15, continent: 'Oceania' },

  // Grupo B
  { id: 'CAN', name: 'Canadá', fifa_rank: 29, elo_rating: 1775, market_value: 210, continent: 'América do Norte (Co-Anfitrião)' },
  { id: 'ECU', name: 'Equador', fifa_rank: 31, elo_rating: 1845, market_value: 240, continent: 'América do Sul' },
  { id: 'NGA', name: 'Nigéria', fifa_rank: 36, elo_rating: 1810, market_value: 450, continent: 'África' },
  { id: 'IRQ', name: 'Iraque', fifa_rank: 58, elo_rating: 1665, market_value: 18, continent: 'Ásia' },

  // Grupo C
  { id: 'ARG', name: 'Argentina', fifa_rank: 1, elo_rating: 2140, market_value: 980, continent: 'América do Sul' },
  { id: 'URU', name: 'Uruguai', fifa_rank: 14, elo_rating: 1990, market_value: 480, continent: 'América do Sul' },
  { id: 'MAR', name: 'Marrocos', fifa_rank: 13, elo_rating: 1945, market_value: 390, continent: 'África' },
  { id: 'AUS', name: 'Austrália', fifa_rank: 24, elo_rating: 1795, market_value: 50, continent: 'Ásia' },

  // Grupo D
  { id: 'USA', name: 'Estados Unidos', fifa_rank: 15, elo_rating: 1860, market_value: 350, continent: 'América do Norte (Co-Anfitrião)' },
  { id: 'DEN', name: 'Dinamarca', fifa_rank: 21, elo_rating: 1860, market_value: 330, continent: 'Europa' },
  { id: 'EGY', name: 'Egito', fifa_rank: 30, elo_rating: 1795, market_value: 140, continent: 'África' },
  { id: 'JAM', name: 'Jamaica', fifa_rank: 55, elo_rating: 1705, market_value: 35, continent: 'América do Norte' },

  // Grupo E
  { id: 'BRA', name: 'Brasil', fifa_rank: 5, elo_rating: 2080, market_value: 1010, continent: 'América do Sul' },
  { id: 'POL', name: 'Polônia', fifa_rank: 27, elo_rating: 1785, market_value: 195, continent: 'Europa' },
  { id: 'CMR', name: 'Camarões', fifa_rank: 41, elo_rating: 1735, market_value: 150, continent: 'África' },
  { id: 'UZB', name: 'Uzbequistão', fifa_rank: 66, elo_rating: 1715, market_value: 35, continent: 'Ásia' },

  // Grupo F
  { id: 'FRA', name: 'França', fifa_rank: 2, elo_rating: 2110, market_value: 1200, continent: 'Europa' },
  { id: 'CRO', name: 'Croácia', fifa_rank: 10, elo_rating: 1940, market_value: 320, continent: 'Europa' },
  { id: 'TUN', name: 'Tunísia', fifa_rank: 35, elo_rating: 1740, market_value: 60, continent: 'África' },
  { id: 'KSA', name: 'Arábia Saudita', fifa_rank: 53, elo_rating: 1680, market_value: 15, continent: 'Ásia' },

  // Grupo G
  { id: 'ESP', name: 'Espanha', fifa_rank: 3, elo_rating: 2090, market_value: 1040, continent: 'Europa' },
  { id: 'SUI', name: 'Suíça', fifa_rank: 19, elo_rating: 1870, market_value: 260, continent: 'Europa' },
  { id: 'ALG', name: 'Argélia', fifa_rank: 32, elo_rating: 1780, market_value: 120, continent: 'África' },
  { id: 'PAN', name: 'Panamá', fifa_rank: 45, elo_rating: 1710, market_value: 25, continent: 'América do Norte' },

  // Grupo H
  { id: 'ENG', name: 'Inglaterra', fifa_rank: 4, elo_rating: 2060, market_value: 1470, continent: 'Europa' },
  { id: 'SWE', name: 'Suécia', fifa_rank: 23, elo_rating: 1800, market_value: 290, continent: 'Europa' },
  { id: 'GHA', name: 'Gana', fifa_rank: 43, elo_rating: 1720, market_value: 135, continent: 'África' },
  { id: 'UAE', name: 'Emirados Árabes', fifa_rank: 64, elo_rating: 1640, market_value: 12, continent: 'Ásia' },

  // Grupo I
  { id: 'POR', name: 'Portugal', fifa_rank: 7, elo_rating: 2035, market_value: 990, continent: 'Europa' },
  { id: 'PER', name: 'Peru', fifa_rank: 42, elo_rating: 1750, market_value: 45, continent: 'América do Sul' },
  { id: 'SEN', name: 'Senegal', fifa_rank: 20, elo_rating: 1880, market_value: 310, continent: 'África' },
  { id: 'KOR', name: 'Coreia do Sul', fifa_rank: 22, elo_rating: 1835, market_value: 180, continent: 'Ásia' },

  // Grupo J
  { id: 'GER', name: 'Alemanha', fifa_rank: 11, elo_rating: 2005, market_value: 850, continent: 'Europa' },
  { id: 'UKR', name: 'Ucrânia', fifa_rank: 22, elo_rating: 1820, market_value: 300, continent: 'Europa' },
  { id: 'RSA', name: 'África do Sul', fifa_rank: 59, elo_rating: 1690, market_value: 30, continent: 'África' },
  { id: 'JPN', name: 'Japão', fifa_rank: 18, elo_rating: 1910, market_value: 340, continent: 'Ásia' },

  // Grupo K
  { id: 'BEL', name: 'Bélgica', fifa_rank: 6, elo_rating: 1980, market_value: 610, continent: 'Europa' },
  { id: 'AUT', name: 'Áustria', fifa_rank: 25, elo_rating: 1845, market_value: 280, continent: 'Europa' },
  { id: 'CRC', name: 'Costa Rica', fifa_rank: 52, elo_rating: 1700, market_value: 28, continent: 'América do Norte' },
  { id: 'IRN', name: 'Irã', fifa_rank: 20, elo_rating: 1810, market_value: 65, continent: 'Ásia' },

  // Grupo L
  { id: 'NED', name: 'Holanda', fifa_rank: 8, elo_rating: 2010, market_value: 780, continent: 'Europa' },
  { id: 'WAL', name: 'País de Gales', fifa_rank: 30, elo_rating: 1770, market_value: 150, continent: 'Europa' },
  { id: 'CIV', name: 'Costa do Marfim', fifa_rank: 39, elo_rating: 1790, market_value: 310, continent: 'África' },
  { id: 'QAT', name: 'Catar', fifa_rank: 46, elo_rating: 1630, market_value: 15, continent: 'Ásia' }
];

export const INITIAL_PLAYERS: Player[] = [
  // Argentina
  { id: 'p1', team_id: 'ARG', name: 'Lionel Messi', position: 'Atacante', age: 38, market_value: 30, goals: 109, assists: 58, injured: false, rating: 88 },
  { id: 'p2', team_id: 'ARG', name: 'Lautaro Martínez', position: 'Atacante', age: 28, market_value: 110, goals: 30, assists: 8, injured: false, rating: 87 },
  { id: 'p3', team_id: 'ARG', name: 'Enzo Fernández', position: 'Meio-Campista', age: 25, market_value: 75, goals: 4, assists: 5, injured: false, rating: 84 },
  { id: 'p4', team_id: 'ARG', name: 'Alexis Mac Allister', position: 'Meio-Campista', age: 27, market_value: 75, goals: 3, assists: 4, injured: false, rating: 85 },
  { id: 'p5', team_id: 'ARG', name: 'Emi Martínez', position: 'Goleiro', age: 33, market_value: 28, goals: 0, assists: 0, injured: false, rating: 87 },

  // Brasil
  { id: 'p6', team_id: 'BRA', name: 'Vinícius Júnior', position: 'Atacante', age: 25, market_value: 180, goals: 5, assists: 6, injured: false, rating: 90 },
  { id: 'p7', team_id: 'BRA', name: 'Rodrygo Goes', position: 'Atacante', age: 25, market_value: 110, goals: 7, assists: 3, injured: false, rating: 86 },
  { id: 'p8', team_id: 'BRA', name: 'Bruno Guimarães', position: 'Meio-Campista', age: 28, market_value: 85, goals: 1, assists: 4, injured: false, rating: 85 },
  { id: 'p9', team_id: 'BRA', name: 'Marquinhos', position: 'Defensor', age: 32, market_value: 45, goals: 7, assists: 2, injured: false, rating: 86 },
  { id: 'p10', team_id: 'BRA', name: 'Alisson Becker', position: 'Goleiro', age: 33, market_value: 28, goals: 0, assists: 0, injured: true, rating: 89 },

  // França
  { id: 'p11', team_id: 'FRA', name: 'Kylian Mbappé', position: 'Atacante', age: 27, market_value: 180, goals: 48, assists: 30, injured: false, rating: 91 },
  { id: 'p12', team_id: 'FRA', name: 'Antoine Griezmann', position: 'Meio-Campista', age: 35, market_value: 25, goals: 44, assists: 38, injured: false, rating: 85 },
  { id: 'p13', team_id: 'FRA', name: 'Aurélien Tchouaméni', position: 'Meio-Campista', age: 26, market_value: 90, goals: 3, assists: 1, injured: false, rating: 85 },
  { id: 'p14', team_id: 'FRA', name: 'William Saliba', position: 'Defensor', age: 25, market_value: 80, goals: 0, assists: 1, injured: false, rating: 87 },
  { id: 'p15', team_id: 'FRA', name: 'Mike Maignan', position: 'Goleiro', age: 30, market_value: 38, goals: 0, assists: 0, injured: false, rating: 86 },

  // Espanha
  { id: 'p16', team_id: 'ESP', name: 'Lamine Yamal', position: 'Atacante', age: 18, market_value: 150, goals: 3, assists: 8, injured: false, rating: 86 },
  { id: 'p17', team_id: 'ESP', name: 'Rodri', position: 'Meio-Campista', age: 29, market_value: 130, goals: 4, assists: 5, injured: false, rating: 91 },
  { id: 'p18', team_id: 'ESP', name: 'Pedri González', position: 'Meio-Campista', age: 23, market_value: 80, goals: 2, assists: 6, injured: false, rating: 85 },
  { id: 'p19', team_id: 'ESP', name: 'Nico Williams', position: 'Atacante', age: 23, market_value: 70, goals: 4, assists: 5, injured: false, rating: 84 },

  // Inglaterra
  { id: 'p20', team_id: 'ENG', name: 'Harry Kane', position: 'Atacante', age: 32, market_value: 100, goals: 66, assists: 20, injured: false, rating: 90 },
  { id: 'p21', team_id: 'ENG', name: 'Jude Bellingham', position: 'Meio-Campista', age: 22, market_value: 180, goals: 5, assists: 4, injured: false, rating: 90 },
  { id: 'p22', team_id: 'ENG', name: 'Bukayo Saka', position: 'Atacante', age: 24, market_value: 140, goals: 12, assists: 10, injured: false, rating: 87 },
  { id: 'p23', team_id: 'ENG', name: 'Declan Rice', position: 'Meio-Campista', age: 27, market_value: 120, goals: 4, assists: 3, injured: false, rating: 86 },

  // Portugal
  { id: 'p24', team_id: 'POR', name: 'Cristiano Ronaldo', position: 'Atacante', age: 41, market_value: 15, goals: 130, assists: 45, injured: false, rating: 85 },
  { id: 'p25', team_id: 'POR', name: 'Bruno Fernandes', position: 'Meio-Campista', age: 31, market_value: 70, goals: 23, assists: 21, injured: false, rating: 87 },
  { id: 'p26', team_id: 'POR', name: 'Rafael Leão', position: 'Atacante', age: 26, market_value: 90, goals: 4, assists: 6, injured: false, rating: 85 },
  { id: 'p27', team_id: 'POR', name: 'Rúben Dias', position: 'Defensor', age: 29, market_value: 80, goals: 3, assists: 1, injured: false, rating: 88 }
];

export const GROUP_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'];

// Precompiled Group stage fixtures for the 12 groups
export const INITIAL_MATCHES: Match[] = [];

function generateGroupFixtures() {
  let counter = 1;
  for (let i = 0; i < 12; i++) {
    const letter = GROUP_LETTERS[i];
    const groupTeams = INITIAL_TEAMS.slice(i * 4, (i + 1) * 4);
    groupTeams.forEach(t => {
      t.group = letter;
      t.group_id = letter;
    });
    
    // Round 1
    // Team 1 vs Team 2
    INITIAL_MATCHES.push({
      id: `m${counter++}`,
      date: `2026-06-${11 + i}`,
      home_team: groupTeams[0].id,
      away_team: groupTeams[1].id,
      competition: 'Copa do Mundo FIFA 2026',
      phase: 'Group',
      group: letter,
      played: false
    });
    // Team 3 vs Team 4
    INITIAL_MATCHES.push({
      id: `m${counter++}`,
      date: `2026-06-${11 + i}`,
      home_team: groupTeams[2].id,
      away_team: groupTeams[3].id,
      competition: 'Copa do Mundo FIFA 2026',
      phase: 'Group',
      group: letter,
      played: false
    });

    // Round 2
    // Team 1 vs Team 3
    INITIAL_MATCHES.push({
      id: `m${counter++}`,
      date: `2026-06-${15 + i}`,
      home_team: groupTeams[0].id,
      away_team: groupTeams[2].id,
      competition: 'Copa do Mundo FIFA 2026',
      phase: 'Group',
      group: letter,
      played: false
    });
    // Team 2 vs Team 4
    INITIAL_MATCHES.push({
      id: `m${counter++}`,
      date: `2026-06-${15 + i}`,
      home_team: groupTeams[1].id,
      away_team: groupTeams[3].id,
      competition: 'Copa do Mundo FIFA 2026',
      phase: 'Group',
      group: letter,
      played: false
    });

    // Round 3
    // Team 4 vs Team 1
    INITIAL_MATCHES.push({
      id: `m${counter++}`,
      date: `2026-06-${19 + i}`,
      home_team: groupTeams[3].id,
      away_team: groupTeams[0].id,
      competition: 'Copa do Mundo FIFA 2026',
      phase: 'Group',
      group: letter,
      played: false
    });
    // Team 2 vs Team 3
    INITIAL_MATCHES.push({
      id: `m${counter++}`,
      date: `2026-06-${19 + i}`,
      home_team: groupTeams[1].id,
      away_team: groupTeams[2].id,
      competition: 'Copa do Mundo FIFA 2026',
      phase: 'Group',
      group: letter,
      played: false
    });
  }
}

generateGroupFixtures();

// In-Memory Storage Classes to preserve states and log audit feeds
export class InMemoryDB {
  public teams: Team[] = [...INITIAL_TEAMS];
  public players: Player[] = [...INITIAL_PLAYERS];
  public matches: Match[] = [...INITIAL_MATCHES];
  public users: User[] = [];
  public currentSimulationResult: any = null;
  public updateLogs: { date: string; message: string }[] = [
    { date: new Date().toISOString(), message: "Banco de dados inicializado com sucesso (48 Seleções, 12 Grupos)" }
  ];

  constructor() {
    // Add default test user
    this.users.push({
      id: 'usr-1',
      username: 'copa2026',
      email: 'hayzodevelop@gmail.com',
      saved_bracket: null
    });

    // Populate realistic played scores for matches on or before June 14, 2026
    this.runInitialMatchSeed();
  }

  private runInitialMatchSeed() {
    this.matches.forEach(m => {
      if (m.date <= '2026-06-14' && m.phase === 'Group') {
        const homeTeam = this.getTeam(m.home_team);
        const awayTeam = this.getTeam(m.away_team);
        if (homeTeam && awayTeam) {
          const eloDiff = homeTeam.elo_rating - awayTeam.elo_rating;
          const rankDiff = awayTeam.fifa_rank - homeTeam.fifa_rank;
          
          let expectedHome = 1.45 + (eloDiff / 450) + (rankDiff / 120);
          let expectedAway = 1.15 - (eloDiff / 450) - (rankDiff / 120);
          
          expectedHome = Math.max(0.3, Math.min(3.5, expectedHome));
          expectedAway = Math.max(0.3, Math.min(3.5, expectedAway));
          
          // Seed deterministic goals based on team ratings & match ID to keep state consistent across server boots
          const seed = parseInt(m.id.replace(/\D/g, '')) || 7;
          const homeGoals = Math.max(0, Math.floor(expectedHome + Math.sin(seed) * 0.8));
          const awayGoals = Math.max(0, Math.floor(expectedAway + Math.cos(seed) * 0.8));
          
          m.played = true;
          m.home_goals = homeGoals;
          m.away_goals = awayGoals;
          
          if (homeGoals > awayGoals) {
            m.winner_id = m.home_team;
          } else if (awayGoals > homeGoals) {
            m.winner_id = m.away_team;
          } else {
            m.winner_id = undefined;
          }
        }
      }
    });
    this.updateLogs.unshift({
      date: new Date().toISOString(),
      message: "Banco de dados inicializado: Placares oficiais para partidas até 14 de Junho de 2026 gerados com sucesso."
    });
  }

  log(msg: string) {
    this.updateLogs.unshift({
      date: new Date().toISOString(),
      message: msg
    });
    if (this.updateLogs.length > 50) this.updateLogs.pop();
  }

  // Find methods
  getTeam(id: string): Team | undefined {
    return this.teams.find(t => t.id === id);
  }

  getTeamByName(name: string): Team | undefined {
    return this.teams.find(t => t.name.toLowerCase() === name.toLowerCase());
  }

  getPlayersByTeam(teamId: string): Player[] {
    return this.players.filter(p => p.team_id === teamId);
  }

  getMatchesByGroup(group: string): Match[] {
    return this.matches.filter(m => m.group === group);
  }
}

export const dbInstance = new InMemoryDB();
