/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Router, Request, Response } from 'express';
import { dbInstance } from './database';
import { runMonteCarlo, simulateMatchGoals } from './simulator';
import { GoogleGenAI } from '@google/genai';
import { serverLiveEngine } from './liveEngine';

export const apiRouter = Router();

// Lazy initialization of Gemini API and graceful key inspection
let aiClient: any = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error('Chave GEMINI_API_KEY não encontrada nos Segredos do AI Studio.');
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

// ------------------------------------------------------------
// 1. AUTHENTICATION ENDPOINTS
// ------------------------------------------------------------
apiRouter.post('/auth/login', (req: Request, res: Response): void => {
  const { usernameOrEmail, password } = req.body;
  
  if (!usernameOrEmail || !password) {
    res.status(400).json({ success: false, message: 'Usuário/Email e senha são obrigatórios.' });
    return;
  }

  // Support any login in sandboxed prototype, with saved sessions in DB
  let user = dbInstance.users.find(u => u.username === usernameOrEmail || u.email === usernameOrEmail);
  if (!user) {
    user = {
      id: `usr-${Date.now()}`,
      username: usernameOrEmail.split('@')[0],
      email: usernameOrEmail.includes('@') ? usernameOrEmail : `${usernameOrEmail}@example.com`,
      saved_bracket: null
    };
    dbInstance.users.push(user);
  }

  dbInstance.log(`Usuário ${user.username} autenticado com sucesso via JWT mock.`);
  res.json({
    success: true,
    user: { id: user.id, username: user.username, email: user.email },
    token: `mock-jwt-token-wc2026-${user.id}`
  });
});

apiRouter.post('/auth/register', (req: Request, res: Response): void => {
  const { username, email, password } = req.body;
  if (!username || !email || !password) {
    res.status(400).json({ success: false, message: 'Preencha todos os campos obrigatórios.' });
    return;
  }

  const existing = dbInstance.users.find(u => u.username === username || u.email === email);
  if (existing) {
    res.status(400).json({ success: false, message: 'Usuário ou E-mail já cadastrado.' });
    return;
  }

  const newUser = {
    id: `usr-${Date.now()}`,
    username,
    email,
    saved_bracket: null
  };
  dbInstance.users.push(newUser);
  dbInstance.log(`Novo usuário registrado: ${username} (${email})`);

  res.json({
    success: true,
    user: { id: newUser.id, username: newUser.username, email: newUser.email },
    token: `mock-jwt-token-wc2026-${newUser.id}`
  });
});

apiRouter.post('/auth/recover', (req: Request, res: Response): void => {
  const { email } = req.body;
  if (!email) {
    res.status(400).json({ success: false, message: 'Email de recuperação é obrigatório.' });
    return;
  }
  dbInstance.log(`Solicitação de recuperação de senha enviada para: ${email}`);
  res.json({ success: true, message: 'Instruções de recuperação enviadas para o seu e-mail cadastrado.' });
});

// ------------------------------------------------------------
// 2. TEAMS API
// ------------------------------------------------------------
apiRouter.get('/teams', (req: Request, res: Response): void => {
  res.json(dbInstance.teams);
});

apiRouter.post('/teams/:id', (req: Request, res: Response): void => {
  const { id } = req.params;
  const { fifa_rank, elo_rating, market_value } = req.body;

  const team = dbInstance.getTeam(id);
  if (!team) {
    res.status(404).json({ success: false, message: 'Seleção não encontrada.' });
    return;
  }

  if (fifa_rank !== undefined) team.fifa_rank = Number(fifa_rank);
  if (elo_rating !== undefined) team.elo_rating = Number(elo_rating);
  if (market_value !== undefined) team.market_value = Number(market_value);

  dbInstance.log(`Configuração atualizada para ${team.name}: Rank FIFA ${team.fifa_rank}, Elo ${team.elo_rating}`);
  res.json({ success: true, team });
});

// ------------------------------------------------------------
// 3. PLAYERS API (Squads, Injuries)
// ------------------------------------------------------------
apiRouter.get('/players', (req: Request, res: Response): void => {
  res.json(dbInstance.players);
});

apiRouter.get('/players/:team_id', (req: Request, res: Response): void => {
  const { team_id } = req.params;
  const teamPlayers = dbInstance.getPlayersByTeam(team_id.toUpperCase());
  res.json(teamPlayers);
});

apiRouter.post('/players/:id', (req: Request, res: Response): void => {
  const { id } = req.params;
  const { injured, market_value, rating } = req.body;

  const player = dbInstance.players.find(p => p.id === id);
  if (!player) {
    res.status(404).json({ success: false, message: 'Atleta não encontrado.' });
    return;
  }

  if (injured !== undefined) player.injured = !!injured;
  if (market_value !== undefined) player.market_value = Number(market_value);
  if (rating !== undefined) player.rating = Number(rating);

  const statusMsg = player.injured ? 'entrou no departamento médico (lesionado)' : 'recebeu alta e está apto';
  dbInstance.log(`Jogador ${player.name} (${player.position}) ${statusMsg}.`);

  res.json({ success: true, player });
});

// ------------------------------------------------------------
// 4. MATCH FOCUSED API
// ------------------------------------------------------------
apiRouter.get('/matches', (req: Request, res: Response): void => {
  res.json(dbInstance.matches);
});

apiRouter.post('/matches/bulk', (req: Request, res: Response): void => {
  const { updates } = req.body;
  if (!Array.isArray(updates)) {
    res.status(400).json({ success: false, message: 'Updates deve ser um array contendo as partidas a atualizar.' });
    return;
  }

  const updatedMatches = [];
  for (const item of updates) {
    const match = dbInstance.matches.find(m => m.id === item.id);
    if (match) {
      if (item.played !== undefined) match.played = !!item.played;
      if (item.home_goals !== undefined) match.home_goals = item.home_goals === null ? undefined : Number(item.home_goals);
      if (item.away_goals !== undefined) match.away_goals = item.away_goals === null ? undefined : Number(item.away_goals);

      // Resolve Winner
      if (match.played && match.home_goals !== undefined && match.away_goals !== undefined) {
        if (match.home_goals > match.away_goals) {
          match.winner_id = match.home_team;
        } else if (match.away_goals > match.home_goals) {
          match.winner_id = match.away_team;
        } else {
          match.winner_id = undefined;
        }
      } else if (!match.played) {
        match.winner_id = undefined;
        match.home_goals = undefined;
        match.away_goals = undefined;
      }
      updatedMatches.push(match);
    }
  }

  dbInstance.log(`[SIMULAÇÃO REALTIME] Sincronização em lote concluída para ${updatedMatches.length} jogos.`);
  res.json({ success: true, matches: dbInstance.matches });
});

apiRouter.post('/matches/:id', (req: Request, res: Response): void => {
  const { id } = req.params;
  const { home_goals, away_goals, played } = req.body;

  const match = dbInstance.matches.find(m => m.id === id);
  if (!match) {
    res.status(404).json({ success: false, message: 'Partida não encontrada.' });
    return;
  }

  if (played !== undefined) match.played = !!played;
  if (home_goals !== undefined) match.home_goals = home_goals === null ? undefined : Number(home_goals);
  if (away_goals !== undefined) match.away_goals = away_goals === null ? undefined : Number(away_goals);

  // Set Winner
  if (match.played && match.home_goals !== undefined && match.away_goals !== undefined) {
    if (match.home_goals > match.away_goals) {
      match.winner_id = match.home_team;
    } else if (match.away_goals > match.home_goals) {
      match.winner_id = match.away_team;
    } else {
      match.winner_id = undefined;
    }
  } else {
    match.winner_id = undefined;
  }

  const home = dbInstance.getTeam(match.home_team)?.name;
  const away = dbInstance.getTeam(match.away_team)?.name;
  dbInstance.log(`Resultado da partida m${match.id} (${home} x ${away}) atualizado: ${match.home_goals} a ${match.away_goals}`);

  res.json({ success: true, match });
});

// ------------------------------------------------------------
// 5. ML FIXTURE PREDICT ENGINE
// ------------------------------------------------------------
apiRouter.post('/predict', (req: Request, res: Response): void => {
  const { home_id, away_id } = req.body;
  if (!home_id || !away_id) {
    res.status(400).json({ success: false, message: 'Forneça home_id e away_id.' });
    return;
  }

  const hTeam = dbInstance.getTeam(home_id);
  const aTeam = dbInstance.getTeam(away_id);

  if (!hTeam || !aTeam) {
    res.status(404).json({ success: false, message: 'Uma ou ambas as seleções não foram encontradas.' });
    return;
  }

  // Predict 1000 outcomes of this matchup for granular probability
  let homeWins = 0;
  let draws = 0;
  let awayWins = 0;
  let totalGoalsHome = 0;
  let totalGoalsAway = 0;

  for (let i = 0; i < 1000; i++) {
    const { homeGoals, awayGoals } = simulateMatchGoals(hTeam, aTeam, dbInstance.players);
    totalGoalsHome += homeGoals;
    totalGoalsAway += awayGoals;
    if (homeGoals > awayGoals) homeWins++;
    else if (awayGoals > homeGoals) awayWins++;
    else draws++;
  }

  const avgHomeStr = (totalGoalsHome / 1000).toFixed(2);
  const avgAwayStr = (totalGoalsAway / 1000).toFixed(2);

  dbInstance.log(`Previsão de IA calculada: ${hTeam.name} x ${aTeam.name} (${(homeWins/10).toFixed(1)}% V, ${(draws/10).toFixed(1)}% E, ${(awayWins/10).toFixed(1)}% D)`);

  res.json({
    success: true,
    home_team: hTeam,
    away_team: aTeam,
    probabilities: {
      home_win: homeWins / 1000,
      draw: draws / 1000,
      away_win: awayWins / 1000,
    },
    expected_goals: {
      home: Number(avgHomeStr),
      away: Number(avgAwayStr)
    },
    suggested_score: `${Math.round(totalGoalsHome / 1000)} - ${Math.round(totalGoalsAway / 1000)}`
  });
});

// ------------------------------------------------------------
// 6. MONTE CARLO TOURNAMENT SIMULATOR
// ------------------------------------------------------------
apiRouter.post('/simulate', (req: Request, res: Response): void => {
  const iterations = Number(req.body.iterations || 10000);
  
  if (iterations < 1000 || iterations > 100000) {
    res.status(400).json({ success: false, message: 'As iterações Monte Carlo devem estar entre 1.000 e 100.000.' });
    return;
  }

  try {
    const results = runMonteCarlo(iterations);
    dbInstance.currentSimulationResult = results;
    dbInstance.log(`Fim do processo de simulação Monte Carlo: Executadas ${iterations} copas completas.`);
    res.json({ success: true, data: results });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message });
  }
});

apiRouter.get('/simulate/latest', (req: Request, res: Response): void => {
  if (!dbInstance.currentSimulationResult) {
    // Run an initial quick 5000 run setup so the app is loaded with genuine statistics
    dbInstance.currentSimulationResult = runMonteCarlo(5000);
  }
  res.json(dbInstance.currentSimulationResult);
});

// ------------------------------------------------------------
// 7. GEMINI AI TACTICAL MATCH SCOUTING
// ------------------------------------------------------------
apiRouter.post('/ai-scout', async (req: Request, res: Response): Promise<void> => {
  const { home_id, away_id } = req.body;
  if (!home_id || !away_id) {
    res.status(400).json({ success: false, message: 'Forneça home_id e away_id para gerar o relatório.' });
    return;
  }

  const hTeam = dbInstance.getTeam(home_id);
  const aTeam = dbInstance.getTeam(away_id);

  if (!hTeam || !aTeam) {
    res.status(404).json({ success: false, message: 'Seleção não encontrada.' });
    return;
  }

  // Pack relevant statistics for Gemini
  const hPlayers = dbInstance.getPlayersByTeam(home_id).map(p => `${p.name} (${p.position}, Valor Mercado: ${p.market_value}M EUR, Lesionado: ${p.injured ? 'Sim' : 'Não'})`).join(', ');
  const aPlayers = dbInstance.getPlayersByTeam(away_id).map(p => `${p.name} (${p.position}, Valor Mercado: ${p.market_value}M EUR, Lesionado: ${p.injured ? 'Sim' : 'Não'})`).join(', ');

  const scoutQuery = `Você é um renomado correspondente tático da FIFA e Cientista de Dados na Copa do Mundo de 2026.
Faça um relatório técnico, elegante e altamente embasado para a partida:
${hTeam.name} (FIFA #${hTeam.fifa_rank}, Elo: ${hTeam.elo_rating}, Valor Elenco: €${hTeam.market_value}M) vs
${aTeam.name} (FIFA #${aTeam.fifa_rank}, Elo: ${aTeam.elo_rating}, Valor Elenco: €${aTeam.market_value}M)

Plantéis de Destaque Mapeados:
- ${hTeam.name}: ${hPlayers || 'Informação genérica no elenco principal'}
- ${aTeam.name}: ${aPlayers || 'Informação genérica no elenco principal'}

Instruções para o Relatório:
1. Comece com uma introdução tática estilosa e impactante.
2. Analise os pontos fortes e vulnerabilidades táticas das equipes, considerando ranks, elos, valores de mercado e se as estrelas estão lesionadas.
3. Elabore um prognóstico de placares possíveis baseados na diferença técnica das equipes.
4. Conclua com uma previsão de probabilidade percentual de vitória para cada lado e probabilidade de prorrogação/pênaltis.
Use Markdown bonito com seções claras, tabelas e bullet points elegantes. Escreva em Português do Brasil.`;

  try {
    const ai = getGeminiClient();
    const result = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: scoutQuery,
      config: {
        temperature: 0.85
      }
    });

    const reportText = result.text;
    dbInstance.log(`Relatório Técnico IA fornecido para o confronto ${hTeam.name} x ${aTeam.name}`);
    res.json({ success: true, text: reportText });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message || 'Erro de canais do Gemini AI' });
  }
});

// ------------------------------------------------------------
// 8. UPDATE LOGS POLLING (APScheduler Equivalency monitoring)
// ------------------------------------------------------------
apiRouter.get('/logs', (req: Request, res: Response): void => {
  res.json(dbInstance.updateLogs);
});

// Helper route to force dynamic update tick (APScheduler manual trigger for testing)
apiRouter.post('/logs/tick', (req: Request, res: Response): void => {
  const injuriesList = ['p1', 'p6', 'p11', 'p16', 'p20', 'p24'];
  const rIdx = Math.floor(Math.random() * injuriesList.length);
  const targetId = injuriesList[rIdx];
  const p = dbInstance.players.find(x => x.id === targetId);
  
  if (p) {
    p.injured = !p.injured;
    const desc = p.injured ? 'passou a constar como lesionado na planilha oficial' : 'foi liberado pelo DM e treina com bola';
    dbInstance.log(`[AUTOMAÇÃO - Cron 30m] Tabela atualizada: ${p.name} (${p.id}) ${desc}.`);
  } else {
    dbInstance.log(`[AUTOMAÇÃO - Cron 30m] Varredura de dados concluída. Nenhum novo jogo registrado nos últimos 30 minutos.`);
  }
  res.json({ success: true, logs: dbInstance.updateLogs });
});

// ------------------------------------------------------------
// 8.1 REAL-TIME LIVE SCORES API
// ------------------------------------------------------------
apiRouter.get('/live/status', (req: Request, res: Response): void => {
  res.json({
    isLive: serverLiveEngine.isLive,
    currentGroup: serverLiveEngine.currentGroup,
    minute: serverLiveEngine.minute,
    matches: serverLiveEngine.matches,
    events: serverLiveEngine.events
  });
});

apiRouter.post('/live/start', (req: Request, res: Response): void => {
  const { group } = req.body;
  if (!group) {
    res.status(400).json({ success: false, message: 'Identificação de grupo obrigatória para simular ao vivo.' });
    return;
  }
  const started = serverLiveEngine.startSimulation(group);
  if (started) {
    res.json({
      success: true,
      message: `Aceleração ao vivo iniciada com sucesso via polling curto (5s) para o Grupo ${group}.`,
      status: {
        isLive: serverLiveEngine.isLive,
        currentGroup: serverLiveEngine.currentGroup,
        minute: serverLiveEngine.minute,
        matches: serverLiveEngine.matches
      }
    });
  } else {
    res.status(400).json({ success: false, message: `Não foi possível encontrar partidas para o Grupo ${group}.` });
  }
});

apiRouter.post('/live/stop', (req: Request, res: Response): void => {
  serverLiveEngine.stopSimulation();
  res.json({ success: true, message: 'Simulação de rádio ao vivo pausada.' });
});

apiRouter.post('/live/reset', (req: Request, res: Response): void => {
  const { group } = req.body;
  if (!group) {
    res.status(400).json({ success: false, message: 'Grupo obrigatório para resetar.' });
    return;
  }
  serverLiveEngine.resetGroup(group);
  res.json({ success: true, message: `Partidas do Grupo ${group} resetadas no banco de dados e motor realtime.` });
});

// ------------------------------------------------------------
// 9. DATA EXPORT API (CSV & JSON FORMATS)
// ------------------------------------------------------------
apiRouter.get('/export/:format', (req: Request, res: Response): void => {
  const { format } = req.params;
  const latestSim = dbInstance.currentSimulationResult || runMonteCarlo(2000);

  if (format === 'csv') {
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="predictions_wc2026.csv"; filename*=UTF-8\'\'predictions_wc2026.csv');
    
    let csv = '\ufeff'; // UTF-8 BOM
    csv += 'Seleção;Rank FIFA;Rating ELO;Chance Fase de Grupos;Chance Oitavas;Chance Quartas;Chance Semifinal;Chance Final;Chance Campeão\n';
    
    latestSim.probabilities.forEach((p: any) => {
      csv += `"${p.team_name}";${p.fifa_rank};${p.elo_rating};${(p.group_stage * 100).toFixed(2)}%;${(p.round_of_32 * 100).toFixed(2)}%;${(p.quarter_final * 100).toFixed(2)}%;${(p.semi_final * 100).toFixed(2)}%;${(p.finalist * 100).toFixed(2)}%;${(p.champion * 100).toFixed(2)}%\n`;
    });

    res.send(csv);
  } else {
    // defaults to JSON
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="predictions_wc2026.json"');
    res.json(latestSim);
  }
});
