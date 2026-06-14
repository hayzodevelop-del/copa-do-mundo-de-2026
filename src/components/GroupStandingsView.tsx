/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Team, Match, Player } from '../types';
import {
  Settings,
  ShieldAlert,
  BadgeCheck,
  Save,
  HeartCrack,
  LayoutGrid,
  Play,
  RotateCcw,
  Radio,
  Tv,
  Flame,
  Activity,
  Zap
} from 'lucide-react';
import { LiveScoreWidget } from './LiveScoreWidget';

interface Props {
  teams: Team[];
  matches: Match[];
  players: Player[];
  onUpdateTeam: (id: string, updates: Partial<Team>) => void;
  onUpdatePlayer: (id: string, updates: Partial<Player>) => void;
  onUpdateMatchSubmit: (id: string, homeG: number, awayG: number, played: boolean) => void;
  onUpdateMatchesBulk: (updates: { id: string; home_goals?: number; away_goals?: number; played: boolean }[]) => void;
  onRefreshMatchesAndPredictions: () => void;
  token: string | null;
}

export const GroupStandingsView: React.FC<Props> = ({
  teams,
  matches,
  players,
  onUpdateTeam,
  onUpdatePlayer,
  onUpdateMatchSubmit,
  onUpdateMatchesBulk,
  onRefreshMatchesAndPredictions,
  token
}) => {
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [activeGroupTab, setActiveGroupTab] = useState<string>('A');

  const [editRank, setEditRank] = useState<number>(1);
  const [editElo, setEditElo] = useState<number>(1500);
  const [editMV, setEditMV] = useState<number>(100);

  const [editHomeG, setEditHomeG] = useState<number>(0);
  const [editAwayG, setEditAwayG] = useState<number>(0);
  const [editPlayed, setEditPlayed] = useState<boolean>(false);

  // Group letters A through L
  const groups = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L'];

  // Real-time Group Simulator states
  const [isLiveSimulating, setIsLiveSimulating] = useState<boolean>(false);
  const [liveMinute, setLiveMinute] = useState<number>(0);
  const [simulationSpeed, setSimulationSpeed] = useState<number>(180); // ms per minute
  
  interface LiveMatchState {
    id: string;
    home_team: string;
    away_team: string;
    home_goals: number;
    away_goals: number;
    timeline: { min: number; team: 'home' | 'away'; scorer: string }[];
  }
  const [liveMatches, setLiveMatches] = useState<LiveMatchState[]>([]);
  const [simEvents, setSimEvents] = useState<{ id: string; min: number; type: 'goal' | 'start' | 'halftime' | 'danger' | 'end'; text: string }[]>([]);

  // Ref to always access the latest values inside our timer interval
  const liveMatchesRef = useRef<LiveMatchState[]>([]);
  liveMatchesRef.current = liveMatches;

  // Commentary box scroll ref
  const commentaryEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll commentary feed when events occur
  useEffect(() => {
    if (commentaryEndRef.current) {
      commentaryEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [simEvents]);

  const startRealTimeGroupSimulation = () => {
    // 1. Get the 6 matches for the current active group
    const groupMatchesToSim = matches.filter(m => m.group === activeGroupTab);
    if (groupMatchesToSim.length === 0) return;

    // 2. Clear state and setup timeline for each match
    const preparedLiveMatches: LiveMatchState[] = groupMatchesToSim.map(m => {
      const homeTeamObj = teams.find(t => t.id === m.home_team);
      const awayTeamObj = teams.find(t => t.id === m.away_team);
      if (!homeTeamObj || !awayTeamObj) {
        return { id: m.id, home_team: m.home_team, away_team: m.away_team, home_goals: 0, away_goals: 0, timeline: [] };
      }

      const eloDiff = homeTeamObj.elo_rating - awayTeamObj.elo_rating;
      const rankDiff = awayTeamObj.fifa_rank - homeTeamObj.fifa_rank;
      
      const homeWeight = 1.3 + (eloDiff / 450) + (rankDiff / 100);
      const awayWeight = 1.3 - (eloDiff / 450) - (rankDiff / 100);

      // Estimate expected goals with standard deviation random noise
      const expectedHomeG = Math.max(0.3, Math.min(5.0, homeWeight + (Math.random() * 0.9)));
      const expectedAwayG = Math.max(0.3, Math.min(5.0, awayWeight + (Math.random() * 0.9)));

      const finalHomeG = Math.floor(Math.random() < (expectedHomeG - Math.floor(expectedHomeG)) ? expectedHomeG + 1 : expectedHomeG);
      const finalAwayG = Math.floor(Math.random() < (expectedAwayG - Math.floor(expectedAwayG)) ? expectedAwayG + 1 : expectedAwayG);

      const homeSquad = players.filter(p => p.team_id === m.home_team);
      const awaySquad = players.filter(p => p.team_id === m.away_team);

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

      const matchTimeline: { min: number; team: 'home' | 'away'; scorer: string }[] = [];
      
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
        timeline: matchTimeline
      };
    });

    setIsLiveSimulating(true);
    setLiveMinute(0);
    setLiveMatches(preparedLiveMatches);
    setSimEvents([
      { id: 'start', min: 0, type: 'start', text: `🎙️ Sejam bem-vindos! Apito inicial em todas as sedes! A bola está rolando para as partidas em tempo real do Grupo ${activeGroupTab}!` }
    ]);
  };

  const resetAllGroupMatches = () => {
    const groupMatchesToReset = matches.filter(m => m.group === activeGroupTab);
    if (groupMatchesToReset.length === 0) return;
    if (confirm(`Tem certeza que deseja resetar TODOS os placares cadastrados no Grupo ${activeGroupTab}?`)) {
      const finalUpdates = groupMatchesToReset.map(m => ({
        id: m.id,
        home_goals: undefined,
        away_goals: undefined,
        played: false
      }));
      onUpdateMatchesBulk(finalUpdates);
    }
  };

  const finishSimulation = (currentLiveMatches: LiveMatchState[]) => {
    setIsLiveSimulating(false);
    setSimEvents(prev => [
      { id: 'end', min: 90, type: 'end', text: `🏁 Fim de jogo em todos os gramados do Grupo ${activeGroupTab}! Os placares foram consolidados e as probabilidades de classificação global foram atualizadas.` },
      ...prev
    ]);

    const finalUpdates = currentLiveMatches.map(lm => ({
      id: lm.id,
      home_goals: lm.home_goals,
      away_goals: lm.away_goals,
      played: true
    }));
    onUpdateMatchesBulk(finalUpdates);
  };

  // Timer simulation loop
  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;
    if (isLiveSimulating) {
      timer = setInterval(() => {
        setLiveMinute(prevMin => {
          const nextMin = prevMin + 1;
          
          if (nextMin > 90) {
            if (timer) clearInterval(timer);
            finishSimulation(liveMatchesRef.current);
            return 90;
          }

          if (nextMin === 45) {
            setSimEvents(prev => [
              { id: `half-${Date.now()}`, min: 45, type: 'halftime', text: '⏸️ Intervalo regulamentar! Jogadores descansam após um primeiro tempo eletrizante!' },
              ...prev
            ]);
          }

          const currentLive = liveMatchesRef.current;
          
          currentLive.forEach(lm => {
            const goalsAtThisMin = lm.timeline.filter(e => e.min === nextMin);
            if (goalsAtThisMin.length > 0) {
              goalsAtThisMin.forEach(goal => {
                setLiveMatches(prevMatches => prevMatches.map(m => {
                  if (m.id === lm.id) {
                    const nextHomeG = goal.team === 'home' ? m.home_goals + 1 : m.home_goals;
                    const nextAwayG = goal.team === 'away' ? m.away_goals + 1 : m.away_goals;
                    return {
                      ...m,
                      home_goals: nextHomeG,
                      away_goals: nextAwayG,
                    };
                  }
                  return m;
                }));

                const scoringTeam = goal.team === 'home' ? teams.find(t => t.id === lm.home_team) : teams.find(t => t.id === lm.away_team);
                const opponentTeam = goal.team === 'home' ? teams.find(t => t.id === lm.away_team) : teams.find(t => t.id === lm.home_team);

                setSimEvents(prev => [
                  {
                    id: `goal-${lm.id}-${nextMin}-${Math.random()}`,
                    min: nextMin,
                    type: 'goal',
                    text: `⚽ GOOOL DO ${scoringTeam?.name?.toUpperCase()}! ${goal.scorer} estufa a rede aos ${nextMin}'! (${scoringTeam?.name} x ${opponentTeam?.name})`
                  },
                  ...prev
                ]);
              });
            }
          });

          // Ambient random events for immersion
          if (nextMin !== 45 && nextMin !== 90 && Math.random() < 0.12) {
            const randomMatch = currentLive[Math.floor(Math.random() * currentLive.length)];
            const teamH = teams.find(t => t.id === randomMatch.home_team);
            const teamA = teams.find(t => t.id === randomMatch.away_team);
            if (teamH && teamA) {
              const events = [
                `🧤 Milagre do goleiro! Defesa sensacional mantendo o placar inalterado de ${teamH.name} x ${teamA.name}!`,
                `⚠️ VAR acionado nos gramados para verificação técnica de possível cartão vermelho.`,
                `🟨 Cartão Amarelo por reclamação excessiva com a equipe de arbitragem.`,
                `💥 Bola na trave! Chute espetacular de fora da área rasga o travessão!`,
                `🚑 Atendimento médico solicitado para tratar lesão tática nas pernas de atleta.`
              ];
              const randomText = events[Math.floor(Math.random() * events.length)];
              setSimEvents(prev => [
                { id: `env-${nextMin}-${Math.random()}`, min: nextMin, type: 'danger', text: `${nextMin}' - ${randomText}` },
                ...prev
              ]);
            }
          }

          return nextMin;
        });
      }, simulationSpeed);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isLiveSimulating, teams, simulationSpeed]);

  // Calculates real-time standings for a specific group based on edited matches
  const calculateGroupStandings = (groupLetter: string) => {
    // Get the 4 teams of this group
    const groupTeamList = teams.filter(t => t.group === groupLetter);

    // Filter matches of this group
    let groupMatches = matches.filter(m => m.group === groupLetter);

    // Swap standard matches with live simulator results on-the-fly!
    if (isLiveSimulating && groupLetter === activeGroupTab) {
      groupMatches = groupMatches.map(m => {
        const liveMatch = liveMatches.find(lm => lm.id === m.id);
        if (liveMatch) {
          return {
            ...m,
            played: true, // Mock played and live goals during live run
            home_goals: liveMatch.home_goals,
            away_goals: liveMatch.away_goals
          };
        }
        return m;
      });
    }

    const table = groupTeamList.map(t => ({
      id: t.id,
      name: t.name,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      gd: 0,
      pts: 0,
      fifa_rank: t.fifa_rank,
      elo_rating: t.elo_rating,
      group_id: t.group_id || t.group || groupLetter
    }));

    // For each played match, update statistics
    groupMatches.forEach(m => {
      const home = table.find(r => r.id === m.home_team);
      const away = table.find(r => r.id === m.away_team);

      if (home && away && m.played && m.home_goals !== undefined && m.away_goals !== undefined) {
        home.played += 1;
        away.played += 1;
        home.gf += m.home_goals;
        home.ga += m.away_goals;
        away.gf += m.away_goals;
        away.ga += m.home_goals;

        if (m.home_goals > m.away_goals) {
          home.won += 1;
          home.pts += 3;
          away.lost += 1;
        } else if (m.away_goals > m.home_goals) {
          away.won += 1;
          away.pts += 3;
          home.lost += 1;
        } else {
          home.drawn += 1;
          away.drawn += 1;
          home.pts += 1;
          away.pts += 1;
        }
      }
    });

    // Compute goal difference and sort
    table.forEach(r => {
      r.gd = r.gf - r.ga;
    });

    return table.sort((a, b) => {
      if (b.pts !== a.pts) return b.pts - a.pts;
      if (b.gd !== a.gd) return b.gd - a.gd;
      if (b.gf !== a.gf) return b.gf - a.gf;
      return a.fifa_rank - b.fifa_rank; // lower is better
    });
  };

  const currentStandings = calculateGroupStandings(activeGroupTab);
  const currentGroupMatches = matches.filter(m => m.group === activeGroupTab);

  // Trigger team edit
  const handleOpenTeamEdit = (team: Team) => {
    setSelectedTeam(team);
    setEditRank(team.fifa_rank);
    setEditElo(team.elo_rating);
    setEditMV(team.market_value);
  };

  const handleSaveTeamEdit = () => {
    if (selectedTeam) {
      onUpdateTeam(selectedTeam.id, {
        fifa_rank: editRank,
        elo_rating: editElo,
        market_value: editMV
      });
      setSelectedTeam(null);
    }
  };

  // Trigger match result editor
  const handleOpenMatchEdit = (match: Match) => {
    if (isLiveSimulating) return; // Disable direct manual edits during live simulations
    setSelectedMatch(match);
    setEditHomeG(match.home_goals || 0);
    setEditAwayG(match.away_goals || 0);
    setEditPlayed(match.played);
  };

  const handleSaveMatchEdit = () => {
    if (selectedMatch) {
      onUpdateMatchSubmit(selectedMatch.id, editHomeG, editAwayG, editPlayed);
      setSelectedMatch(null);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Standings View Card */}
      <div className="lg:col-span-2 space-y-6">
        
        {/* Navigation tabs */}
        <div className="p-4 bg-[#16222F] border border-gray-800 rounded-2xl shadow-md">
          <div className="text-xs text-gray-400 font-mono flex items-center gap-1.5 mb-3 uppercase font-bold">
            <LayoutGrid className="h-3.5 w-3.5 text-emerald-500" />
            Navegar pelos 12 Grupos da Copa 2026
          </div>
          <div className="flex flex-wrap gap-1.5">
            {groups.map(g => (
              <button
                key={g}
                disabled={isLiveSimulating}
                onClick={() => {
                  setActiveGroupTab(g);
                  setSelectedMatch(null);
                }}
                className={`w-9 h-9 flex items-center justify-center font-bold font-mono rounded-lg transition text-xs ${
                  activeGroupTab === g
                    ? 'bg-emerald-500 text-white shadow-lg'
                    : 'bg-[#0E1721] text-gray-400 hover:bg-[#1C2C32] hover:text-white border border-gray-800 disabled:opacity-40'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        {/* Standings card */}
        <div className="p-6 bg-[#16222F] border border-gray-800 rounded-2xl shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-gray-800 pb-3">
            <div>
              <h3 className="text-lg font-bold text-white font-mono uppercase flex items-center gap-2">
                Tabela de Classificação - Grupo {activeGroupTab}
                {isLiveSimulating && (
                  <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-ping" />
                )}
              </h3>
              <p className="text-xs text-gray-400 font-mono mt-0.5">
                {isLiveSimulating
                  ? '🔄 Atualizando posições em tempo real a cada gol...'
                  : 'Classificação em tempo real baseada em jogos completados.'}
              </p>
            </div>
            <span className="text-xs font-mono text-emerald-400 font-semibold bg-emerald-500/10 px-2.5 py-1 rounded-full text-right">
              Mundial 48 Seleções
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-sans">
              <thead>
                <tr className="text-xs text-gray-400 border-b border-gray-800 font-mono uppercase font-bold">
                  <th className="py-3 px-1 text-center w-8">#</th>
                  <th className="py-3 px-2">Seleção</th>
                  <th className="py-3 px-2 text-center w-12">P</th>
                  <th className="py-3 px-2 text-center w-10">J</th>
                  <th className="py-3 px-2 text-center w-10">V</th>
                  <th className="py-3 px-2 text-center w-10">E</th>
                  <th className="py-3 px-2 text-center w-10">D</th>
                  <th className="py-3 px-2 text-center w-12">GP</th>
                  <th className="py-3 px-2 text-center w-12">GC</th>
                  <th className="py-3 px-2 text-center w-12">SG</th>
                  <th className="py-3 px-2 text-right w-16">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/50">
                {currentStandings.map((row, idx) => {
                  const qualCls = idx < 2 ? 'border-l-2 border-emerald-500 pl-2' : idx === 2 ? 'border-l-2 border-yellow-500/80 pl-2' : 'pl-2';
                  return (
                    <tr key={row.id} className="text-sm hover:bg-[#0E1721]/30 transition group">
                      <td className="py-3 px-1 text-center text-gray-500 font-mono font-bold">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-2 font-semibold text-white">
                        <div className={`flex items-center gap-2 ${qualCls}`}>
                          <div className="w-6 h-6 rounded bg-emerald-500/10 border border-gray-800 flex items-center justify-center text-[9px] font-black font-mono text-emerald-400">
                            {row.id}
                          </div>
                          <div className="flex flex-col">
                            <span className="flex items-center gap-1.5">
                              {row.name}
                              <span className="text-[9px] font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1 py-0.2 rounded leading-none" title={`Verificado: Restrição de Grupo ${row.group_id}`}>
                                GP {row.group_id}
                              </span>
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-2 text-center text-emerald-400 font-black font-mono">
                        {row.pts}
                      </td>
                      <td className="py-3 px-2 text-center text-gray-300 font-mono">{row.played}</td>
                      <td className="py-3 px-2 text-center text-gray-400 font-mono">{row.won}</td>
                      <td className="py-3 px-2 text-center text-gray-400 font-mono">{row.drawn}</td>
                      <td className="py-3 px-2 text-center text-gray-400 font-mono">{row.lost}</td>
                      <td className="py-3 px-2 text-center text-gray-400 font-mono">{row.gf}</td>
                      <td className="py-3 px-2 text-center text-gray-400 font-mono">{row.ga}</td>
                      <td className="py-3 px-2 text-center font-bold font-mono text-gray-300">
                        {row.gd > 0 ? `+${row.gd}` : row.gd}
                      </td>
                      <td className="py-3 px-2 text-right">
                        <button
                          disabled={isLiveSimulating}
                          onClick={() => handleOpenTeamEdit(teams.find(t => t.id === row.id)!)}
                          className="p-1 px-2 text-[11px] font-mono font-semibold bg-[#0E1721] hover:bg-emerald-500 hover:text-white border border-gray-800 hover:border-emerald-500 rounded text-gray-400 transition disabled:opacity-30"
                        >
                          Ajustar
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="p-3 bg-[#0E1721] border border-gray-800 rounded-xl text-xs text-gray-400 leading-relaxed font-mono space-y-1">
            <div><span className="text-emerald-400 font-bold">█</span> Top 2 se classificam direto para a Rodada de 32.</div>
            <div><span className="text-yellow-500 font-bold">█</span> Terceiro colocado entra na repescagem técnica dos 8 melhores terceiros gerais.</div>
            <div className="text-[10px] text-gray-500 border-t border-gray-850 pt-1.5 mt-1.5 flex flex-wrap items-center justify-between gap-2">
              <span>Restrição Relacional: <code className="text-emerald-500/90 font-bold">group_id CHECK (A-L)</code></span>
              <span className="text-emerald-500/90 font-bold">✓ Integridade Estrutural Ativa</span>
            </div>
          </div>
        </div>

        {/* Group Matches & Premium Simulator Section */}
        <div className="p-6 bg-[#16222F] border border-gray-800 rounded-2xl shadow-xl space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-gray-800">
            <div>
              <h4 className="text-sm font-bold text-white font-mono uppercase flex items-center gap-2">
                <Radio className="h-4 w-4 text-rose-500 animate-pulse" />
                Jogos do Grupo {activeGroupTab} - Tempo Real
              </h4>
              <p className="text-xs text-gray-400 font-mono mt-0.5">
                Simule as 3 rodadas ao vivo ou gerencie placares táticos.
              </p>
            </div>
            
            {/* Live simulation master actions */}
            <div className="flex flex-wrap items-center gap-2">
              {isLiveSimulating ? (
                <div className="flex items-center gap-3 bg-[#0E1721] px-3 py-1.5 rounded-xl border border-gray-800 text-xs font-mono font-bold text-red-400">
                  <Activity className="h-4 w-4 animate-spin text-red-500" />
                  Live {liveMinute}' / 90'
                </div>
              ) : (
                <>
                  <button
                    onClick={startRealTimeGroupSimulation}
                    className="p-2 px-3 bg-red-500/15 text-red-400 hover:bg-red-500 hover:text-white border border-red-500/25 hover:border-red-500 text-xs font-mono font-bold rounded-xl flex items-center gap-1.5 transition shadow"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    Simular Ao Vivo
                  </button>
                  <button
                    onClick={resetAllGroupMatches}
                    className="p-2 px-3 bg-gray-950 text-gray-400 hover:text-white border border-gray-800 hover:border-gray-700 text-xs font-mono font-semibold rounded-xl flex items-center gap-1.5 transition"
                    title="Excluir placares e reiniciar o grupo"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Zerar Jogos
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Real-time simulation settings bar (while running) */}
          {isLiveSimulating && (
            <div className="p-4 bg-red-950/20 border border-red-500/25 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-3 w-3 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                </span>
                <div>
                  <div className="text-xs text-red-400 font-mono font-black uppercase tracking-wider flex items-center gap-1">
                    <Tv className="h-3.5 w-3.5" /> Transmitindo Multijogos Coletivos
                  </div>
                  <div className="text-[10px] text-gray-400 font-mono">Rodada simultânea do Grupo {activeGroupTab} rodando minuto a minuto.</div>
                </div>
              </div>

              {/* Simulation Progress bar */}
              <div className="w-full sm:w-1/3 space-y-1.5">
                <div className="flex justify-between text-[10px] font-mono font-bold text-gray-400">
                  <span>Início</span>
                  <span className="text-red-400">{liveMinute} minutos</span>
                  <span>90'</span>
                </div>
                <div className="w-full bg-gray-950 rounded-full h-2 overflow-hidden border border-gray-800">
                  <div
                    className="bg-gradient-to-r from-red-500 to-rose-400 h-full transition-all duration-300"
                    style={{ width: `${(liveMinute / 90) * 100}%` }}
                  />
                </div>
              </div>

              {/* Simulation Speed selections */}
              <div className="flex items-center gap-1.5 bg-[#0E1721] p-1 border border-gray-800 rounded-xl">
                <span className="text-[10px] text-gray-500 font-mono font-bold px-1.5">Velocidade:</span>
                <button
                  onClick={() => setSimulationSpeed(260)}
                  className={`p-1 px-2 rounded font-mono text-[10px] font-semibold transition ${simulationSpeed === 260 ? 'bg-red-500/25 text-red-400 border border-red-500/30' : 'text-gray-400 hover:text-white'}`}
                >
                  Média
                </button>
                <button
                  onClick={() => setSimulationSpeed(140)}
                  className={`p-1 px-2 rounded font-mono text-[10px] font-semibold transition ${simulationSpeed === 140 ? 'bg-red-500/25 text-red-400 border border-red-500/30' : 'text-gray-400 hover:text-white'}`}
                >
                  Rápida
                </button>
                <button
                  onClick={() => setSimulationSpeed(45)}
                  className={`p-1 px-2 rounded font-mono text-[10px] font-semibold transition ${simulationSpeed === 45 ? 'bg-red-500/25 text-red-400 border border-red-500/30' : 'text-gray-400 hover:text-white'}`}
                >
                  Ultra
                </button>
              </div>
            </div>
          )}

          {/* Dynamic Match Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {isLiveSimulating ? (
              // Live matches display
              liveMatches.map(lm => {
                const teamH = teams.find(t => t.id === lm.home_team)!;
                const teamA = teams.find(t => t.id === lm.away_team)!;
                const mObj = currentGroupMatches.find(m => m.id === lm.id);

                return (
                  <div
                    key={lm.id}
                    className="p-4 bg-[#0E1721]/90 border border-red-500/20 rounded-xl transition flex flex-col justify-between space-y-3"
                  >
                    <div className="flex items-center justify-between text-[11px] text-gray-500 font-mono leading-none">
                      <span className="flex items-center gap-1 text-red-400 font-bold">
                        <span className="h-1.5 w-1.5 bg-red-500 rounded-full animate-ping" />
                        AO VIVO {liveMinute}'
                      </span>
                      <span>No Ar</span>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-300 font-medium truncate flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500/40" />
                          {teamH.name}
                        </span>
                        <span className="text-white font-mono font-black text-lg bg-gray-950/40 px-2 py-0.5 rounded border border-gray-800/80">
                          {lm.home_goals}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-300 font-medium truncate flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500/40" />
                          {teamA.name}
                        </span>
                        <span className="text-white font-mono font-black text-lg bg-gray-950/40 px-2 py-0.5 rounded border border-gray-800/80">
                          {lm.away_goals}
                        </span>
                      </div>
                    </div>

                    {/* Scorers indicators */}
                    <div className="text-[10px] font-mono text-gray-500 border-t border-gray-900 pt-2 min-h-[30px] leading-relaxed">
                      {lm.timeline.filter(e => e.min <= liveMinute).length > 0 ? (
                        <div className="flex flex-wrap gap-x-2 gap-y-1">
                          {lm.timeline.filter(e => e.min <= liveMinute).map((e, idx) => (
                            <span key={idx} className="bg-[#16222F] px-1.5 py-0.5 rounded text-gray-400">
                              {e.scorer} {e.min}'
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="italic text-gray-600 block text-center py-1">Placar zero gols</span>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              // Standard Completed/Pending matches display
              currentGroupMatches.map(m => {
                const teamH = teams.find(t => t.id === m.home_team)!;
                const teamA = teams.find(t => t.id === m.away_team)!;

                return (
                  <div
                    key={m.id}
                    onClick={() => handleOpenMatchEdit(m)}
                    className="p-4 bg-[#0E1721] border border-gray-800 hover:border-emerald-500/45 cursor-pointer transition group flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between text-[11px] text-gray-500 font-mono mb-2">
                      <span className="font-semibold text-emerald-500">World Cup Fixture</span>
                      <span>{m.date}</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="space-y-1.5 w-[70%]">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-300 font-medium truncate">{teamH.name}</span>
                          <span className={`${m.played ? 'text-white font-black' : 'text-gray-650 font-mono'} font-mono`}>
                            {m.played ? m.home_goals : '-'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-300 font-medium truncate">{teamA.name}</span>
                          <span className={`${m.played ? 'text-white font-black' : 'text-gray-650 font-mono'} font-mono`}>
                            {m.played ? m.away_goals : '-'}
                          </span>
                        </div>
                      </div>
                      <div className="w-8 h-8 rounded-lg bg-[#16222F] flex items-center justify-center text-gray-500 group-hover:text-emerald-400 transition border border-gray-800">
                        <Settings className="h-4 w-4" />
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Live scrolling Commentary Ticker Feed */}
          {isLiveSimulating && (
            <div className="space-y-2 mt-2">
              <span className="text-[10px] font-mono font-bold text-gray-500 uppercase tracking-widest block flex items-center gap-1">
                <Flame className="h-3.5 w-3.5 text-orange-500" />
                Mural de Eventos / Transmissão de Rádio FIFA
              </span>
              <div className="p-4 bg-gray-950 border border-gray-900 rounded-2xl h-44 overflow-y-auto font-mono text-xs text-left leading-relaxed text-gray-400 space-y-2.5 shadow-inner">
                {simEvents.map((ev) => {
                  let cls = 'text-gray-400';
                  if (ev.type === 'goal') cls = 'text-emerald-400 font-bold bg-emerald-500/5 p-2 rounded-xl border border-emerald-500/10';
                  if (ev.type === 'halftime' || ev.type === 'end') cls = 'text-amber-400 font-bold bg-amber-500/5 p-2 rounded-xl border border-amber-500/10';
                  
                  return (
                    <div key={ev.id} className={`${cls} transition-all duration-300`}>
                      {ev.text}
                    </div>
                  );
                })}
                <div ref={commentaryEndRef} />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Editor Sidebar Panels */}
      <div className="space-y-6">
        <LiveScoreWidget
          currentGroup={activeGroupTab}
          teams={teams}
          onRefreshMatchesAndPredictions={onRefreshMatchesAndPredictions}
        />

        {/* Panel 1: Selected Team Settings */}
        {selectedTeam ? (
          <div className="p-6 bg-[#16222F] border-2 border-emerald-500/50 rounded-2xl shadow-2xl space-y-4">
            <h4 className="text-lg font-bold text-white flex items-center gap-2">
              <Settings className="h-5 w-5 text-emerald-400" />
              Editar {selectedTeam.name}
            </h4>
            <p className="text-xs text-gray-400">
              Modifique os parâmetros técnicos e atletas para recalcular as árvores de probabilidades instantaneamente.
            </p>

            <div className="space-y-4 pt-2">
              <div>
                <label className="text-xs font-mono text-gray-400 block mb-1">Rank FIFA Oficial</label>
                <input
                  type="number"
                  value={editRank}
                  onChange={(e) => setEditRank(Number(e.target.value))}
                  className="w-full bg-[#0E1721] border border-gray-800 rounded-xl px-3 py-2 text-white font-mono font-bold focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-mono text-gray-400 block mb-1 flex justify-between">
                  <span>Rating ELO técnico</span>
                  <span className="text-emerald-400 font-bold">{editElo} pts</span>
                </label>
                <input
                  type="range"
                  min="1300"
                  max="2300"
                  value={editElo}
                  onChange={(e) => setEditElo(Number(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </div>

              <div>
                <label className="text-xs font-mono text-gray-400 block mb-1">Valor de Mercado (€ Milhões)</label>
                <input
                  type="number"
                  value={editMV}
                  onChange={(e) => setEditMV(Number(e.target.value))}
                  className="w-full bg-[#0E1721] border border-gray-800 rounded-xl px-3 py-2 text-white font-mono font-bold focus:border-emerald-500"
                />
              </div>

              {/* Roster & Injury settings */}
              <div className="pt-2 border-t border-gray-800">
                <span className="text-xs font-mono font-bold text-gray-400 block mb-2 flex items-center gap-1.5 text-red-400 uppercase">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Boletim Médico (DP Médico / Lesões)
                </span>
                <div className="space-y-2">
                  {players.filter(p => p.team_id === selectedTeam.id).map(p => (
                    <div key={p.id} className="flex items-center justify-between p-2.5 bg-[#0E1721] rounded-xl border border-gray-800">
                      <div>
                        <div className="text-xs text-white font-semibold">{p.name}</div>
                        <div className="text-[10px], text-gray-500">{p.position} | OVR {p.rating || 82}</div>
                      </div>
                      <button
                        onClick={() => onUpdatePlayer(p.id, { injured: !p.injured })}
                        className={`p-1 px-2 text-[10px] font-mono font-bold rounded flex items-center gap-1 transition ${
                          p.injured
                            ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                            : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        }`}
                      >
                        {p.injured ? (
                          <>
                            <HeartCrack className="h-3 w-3" />
                            Lesionado
                          </>
                        ) : (
                          <>
                            <BadgeCheck className="h-3 w-3" />
                            Disponível
                          </>
                        )}
                      </button>
                    </div>
                  ))}
                  {players.filter(p => p.team_id === selectedTeam.id).length === 0 && (
                    <div className="text-xs text-center text-gray-500 font-mono py-2">
                      Sem atletas cadastrados para esta seleção.
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-2.5 pt-3">
                <button
                  onClick={() => setSelectedTeam(null)}
                  className="w-1/2 py-2 text-xs font-semibold bg-gray-950 text-gray-400 hover:text-white rounded-xl transition border border-gray-800"
                >
                  Fechar
                </button>
                <button
                  onClick={handleSaveTeamEdit}
                  className="w-1/2 py-2 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-white rounded-xl transition flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-950"
                >
                  <Save className="h-3.5 w-3.5" />
                  Salvar
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-6 bg-[#16222F] border border-gray-800 rounded-2xl shadow-xl text-center text-gray-400">
            <Settings className="h-8 w-8 mx-auto mb-3 text-gray-500 animate-pulse" />
            <p className="text-sm">Clique em <strong className="text-emerald-400">"Ajustar"</strong> na tabela à esquerda para modificar rankings técnicos e gerenciar lesões no departamento médico.</p>
          </div>
        )}

        {/* Panel 2: Selected Match Result Overrider */}
        {selectedMatch && (
          <div className="p-6 bg-[#16222F] border-2 border-emerald-500/50 rounded-2xl shadow-2xl space-y-4">
            <h4 className="text-lg font-bold text-white flex items-center gap-2">
              <Settings className="h-5 w-5 text-emerald-400" />
              Súmula de Partida
            </h4>
            <p className="text-xs text-gray-400">
              Substitua as estatísticas reais ou insira placares arbitrários para criar desvios manuais.
            </p>

            <div className="space-y-4 pt-1">
              <div className="flex items-center justify-between gap-4 p-3 bg-[#0E1721] rounded-xl border border-gray-800">
                <div className="w-[45%] text-center">
                  <div className="text-xs text-gray-400 font-mono font-bold mb-1 truncate">{teams.find(t=>t.id===selectedMatch.home_team)?.name}</div>
                  <input
                    type="number"
                    min="0"
                    value={editHomeG}
                    onChange={(e) => {
                      setEditHomeG(Number(e.target.value));
                      setEditPlayed(true);
                    }}
                    className="w-16 bg-[#16222F] text-white border border-gray-800 rounded-lg text-center font-black font-mono py-2 text-xl focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <span className="text-sm font-bold text-emerald-400 font-mono">X</span>
                <div className="w-[45%] text-center">
                  <div className="text-xs text-gray-400 font-mono font-bold mb-1 truncate">{teams.find(t=>t.id===selectedMatch.away_team)?.name}</div>
                  <input
                    type="number"
                    min="0"
                    value={editAwayG}
                    onChange={(e) => {
                      setEditAwayG(Number(e.target.value));
                      setEditPlayed(true);
                    }}
                    className="w-16 bg-[#16222F] text-white border border-gray-800 rounded-lg text-center font-black font-mono py-2 text-xl focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer p-2.5 bg-[#0E1721] rounded-xl border border-gray-800/60 hover:border-gray-800 transition">
                <input
                  type="checkbox"
                  checked={editPlayed}
                  onChange={(e) => setEditPlayed(e.target.checked)}
                  className="accent-emerald-500 h-4 w-4"
                />
                <span className="text-xs text-gray-300 font-medium">Partida Realizada (Estatística ativa)</span>
              </label>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setSelectedMatch(null)}
                  className="w-1/2 py-2 text-xs font-semibold bg-gray-950 text-gray-400 hover:text-white rounded-xl transition border border-gray-800"
                >
                  Recusar
                </button>
                <button
                  onClick={handleSaveMatchEdit}
                  className="w-1/2 py-2 text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-white rounded-xl transition flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-950"
                >
                  <Save className="h-3.5 w-3.5" />
                  Salvar Placar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
