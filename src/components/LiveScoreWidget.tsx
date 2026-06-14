/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Radio,
  Tv,
  Play,
  RotateCcw,
  Activity,
  User,
  Flame,
  Zap,
  Square,
  Volume2,
  RefreshCw,
  Award
} from 'lucide-react';
import { Team, Match } from '../types';

interface LiveScoreMatch {
  id: string;
  home_team: string;
  away_team: string;
  home_goals: number;
  away_goals: number;
  played: boolean;
  group: string;
  timeline: { min: number; team: 'home' | 'away'; scorer: string }[];
}

interface LiveStatusResponse {
  isLive: boolean;
  currentGroup: string;
  minute: number;
  matches: LiveScoreMatch[];
  events: { id: string; min: number; type: string; text: string }[];
}

interface Props {
  currentGroup: string;
  teams: Team[];
  onRefreshMatchesAndPredictions: () => void; // call this to sync global state when simulation ends
}

export const LiveScoreWidget: React.FC<Props> = ({
  currentGroup,
  teams,
  onRefreshMatchesAndPredictions
}) => {
  const [isLive, setIsLive] = useState<boolean>(false);
  const [activeGroup, setActiveGroup] = useState<string>('');
  const [gameMinute, setGameMinute] = useState<number>(0);
  const [liveMatches, setLiveMatches] = useState<LiveScoreMatch[]>([]);
  const [simEvents, setSimEvents] = useState<{ id: string; min: number; type: string; text: string }[]>([]);
  
  const [pollingInterval, setPollingInterval] = useState<number>(5000); // 5 seconds polling
  const [loading, setLoading] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  const previousMinuteRef = useRef<number>(-1);
  const eventsContainerRef = useRef<HTMLDivElement>(null);

  // Poll server for live status
  useEffect(() => {
    let timer: NodeJS.Timeout | null = null;

    const fetchLiveStatus = async () => {
      try {
        const res = await fetch('/api/live/status');
        if (!res.ok) throw new Error('API Error');
        const data: LiveStatusResponse = await res.json();

        setIsLive(data.isLive);
        setActiveGroup(data.currentGroup);
        setGameMinute(data.minute);
        setLiveMatches(data.matches);
        setSimEvents(data.events);

        // If game was running and just finished (reached 90')
        if (previousMinuteRef.current > 0 && previousMinuteRef.current < 90 && data.minute === 90 && !data.isLive) {
          onRefreshMatchesAndPredictions();
        }

        previousMinuteRef.current = data.minute;
      } catch (err) {
        console.error('Falha ao obter status em tempo real:', err);
      }
    };

    // Initial fetch
    fetchLiveStatus();

    // Constant 5-second polling
    timer = setInterval(fetchLiveStatus, pollingInterval);

    return () => {
      if (timer) clearInterval(timer);
    };
  }, [pollingInterval, onRefreshMatchesAndPredictions]);

  // Scroll live ticker comments of the matches to top/bottom
  useEffect(() => {
    if (eventsContainerRef.current) {
      eventsContainerRef.current.scrollTop = 0;
    }
  }, [simEvents]);

  // Start live simulator on the backend
  const handleStartLiveBackend = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/live/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ group: currentGroup })
      });
      const data = await res.json();
      if (data.success) {
        setIsLive(true);
        setActiveGroup(currentGroup);
        setGameMinute(0);
        setLiveMatches(data.status.matches);
        setPollingInterval(1800); // Poll faster (1.8s) during simulation for a vivid UX
      } else {
        alert(data.message || 'Erro ao iniciar transmissão do jogo.');
      }
    } catch (e: any) {
      alert('Erro de conexão ao servidor: ' + e.message);
    } finally {
      setLoading(false);
    }
  };

  // Stop / Pause live simulation on the server
  const handleStopLiveBackend = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/live/stop', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setIsLive(false);
        setPollingInterval(5000); // back to 5s standard poll
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Reset Matches in this group
  const handleResetLiveBackend = async () => {
    if (!confirm(`Deseja realmente zerar todos os placares do Grupo ${currentGroup} no banco de dados e reiniciar a rodada?`)) {
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/live/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ group: currentGroup })
      });
      const data = await res.json();
      if (data.success) {
        setIsLive(false);
        setGameMinute(0);
        setLiveMatches([]);
        setSimEvents([]);
        onRefreshMatchesAndPredictions();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  // Helper to resolve flag styling
  const getTeamName = (id: string) => {
    const t = teams.find(team => team.id === id);
    return t ? t.name : id;
  };

  const containerBorderCls = isLive 
    ? 'border-red-500/40 ring-1 ring-red-500/20 bg-gradient-to-b from-[#1a2333] to-[#201828] shadow-[0_0_25px_rgba(239,68,68,0.1)]' 
    : 'border-emerald-500/30 bg-[#142334] shadow-[0_0_20px_rgba(16,185,129,0.05)]';

  return (
    <div id="live-score-widget" className={`rounded-2xl p-5 relative overflow-hidden transition-all duration-700 border ${containerBorderCls}`}>
      
      {/* Background ambient radial glow matching status */}
      <div className={`absolute top-0 right-0 w-48 h-48 rounded-full filter blur-3xl pointer-events-none transition-all duration-1000 ${isLive ? 'bg-red-500/10' : 'bg-emerald-500/5'}`} />

      {/* Widget Header */}
      <div className="flex items-center justify-between border-b border-gray-800/85 pb-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className={`p-2 rounded-xl transition-all duration-500 ${isLive ? 'bg-red-500/10 animate-pulse' : 'bg-emerald-500/10'}`}>
            <Radio className={`h-5 w-5 transition-all duration-500 ${isLive ? 'text-red-400 rotate-6' : 'text-emerald-400'}`} />
          </div>
          <div>
            <span className={`text-xs font-mono font-bold uppercase tracking-widest block leading-none transition-colors duration-500 ${isLive ? 'text-red-400' : 'text-emerald-400'}`}>
              Módulo FIFA Realtime
            </span>
            <h4 className="text-sm font-bold text-white font-mono uppercase mt-0.5 flex items-center gap-1.5">
              Rodada Oficial Ao Vivo
              {isLive && (
                <span className="inline-flex h-2.5 w-2.5 rounded-full bg-red-500 ring-4 ring-red-500/30 animate-pulse" />
              )}
            </h4>
          </div>
        </div>

        {/* Action controllers */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setPollingInterval((prev) => (prev === 5000 ? 2000 : 5000))}
            className="p-1.5 bg-[#0E1721] hover:bg-[#1B2936] text-gray-400 hover:text-white rounded-lg border border-gray-800 transition text-[10px] font-mono font-semibold"
            title="Ajustar taxa de atualização da thread de pooling"
          >
            Frequência: {pollingInterval / 1000}s
          </button>
          
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-1.5 rounded-lg border border-gray-800 transition ${soundEnabled ? 'bg-emerald-500/10 text-emerald-400' : 'bg-gray-900 text-gray-500'}`}
            title={soundEnabled ? 'Mudo' : 'Ativar áudio de lances'}
          >
            <Volume2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Container - States */}
      {!isLive && liveMatches.length === 0 ? (
        // STATE 1: IDLE / Ready to start simulation
        <div className="text-center py-6 space-y-4">
          <div className="w-12 h-12 bg-gray-950 rounded-full flex items-center justify-center mx-auto border border-gray-800">
            <Tv className="h-5 w-5 text-gray-400" />
          </div>
          <div className="space-y-1">
            <h5 className="text-xs text-white uppercase font-bold font-mono">Simulador Simultâneo do Grupo {currentGroup}</h5>
            <p className="text-[11px] text-gray-400 max-w-sm mx-auto font-sans leading-relaxed">
              O simulador executa as partidas em tempo real utilizando rádio-comentários gerados no servidor. As posições da tabela mudam a cada gol.
            </p>
          </div>
          
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            <button
              onClick={handleStartLiveBackend}
              disabled={loading}
              className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-mono text-xs font-bold rounded-xl flex items-center gap-2 transition shadow-lg shadow-emerald-950 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Transmitir Ao Vivo do Grupo {currentGroup}
            </button>

            <button
              onClick={handleResetLiveBackend}
              disabled={loading}
              className="px-3 py-2 bg-[#0E1721] hover:bg-red-500/10 hover:text-red-400 text-gray-400 rounded-xl border border-gray-800 hover:border-red-500/20 text-xs font-mono font-medium transition"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Zerar Grupo
            </button>
          </div>
        </div>
      ) : (
        // STATE 2: ACTIVE MATCHES OR COMPLETED STATE
        <div className="space-y-4">
          
          {/* Status ticker block */}
          <div className="p-3.5 bg-[#0E1721] rounded-xl border border-gray-850 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-2.5 w-2.5">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isLive ? 'bg-red-500' : 'bg-emerald-500'}`} />
                <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${isLive ? 'bg-red-500' : 'bg-emerald-500'}`} />
              </span>
              <div>
                <div className="text-xs font-semibold text-white font-mono">
                  {isLive ? `RODADA EM SIMULAÇÃO SÍNCRONA` : `SIMULAÇÃO CONCLUÍDA`}
                </div>
                <div className="text-[10px] text-gray-400 font-mono">
                  Grupo {activeGroup} • Tempo Técnico do Servidor
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="bg-[#142334] border border-gray-800 px-3 py-1 rounded-lg text-xs font-black font-mono text-white text-center">
                {gameMinute === 90 ? '90\'' : `${gameMinute}'`}
              </div>
              
              {isLive ? (
                <button
                  onClick={handleStopLiveBackend}
                  disabled={loading}
                  className="p-1 px-2 text-[10px] bg-red-500/10 hover:bg-red-500 text-red-400 hover:text-white border border-red-500/20 rounded font-mono font-bold transition flex items-center gap-1"
                  title="Pausar simulador tático"
                >
                  <Square className="h-3 w-3 fill-current" /> Pausar
                </button>
              ) : (
                <button
                  onClick={handleStartLiveBackend}
                  disabled={loading}
                  className="p-1 px-2 text-[10px] bg-emerald-500/10 hover:bg-emerald-500 text-emerald-400 hover:text-white border border-emerald-500/20 rounded font-mono font-bold transition flex items-center gap-1"
                >
                  <Play className="h-3 w-3 fill-current" /> Retomar
                </button>
              )}
            </div>
          </div>

          {/* Progress Timeline graphical display */}
          <div className="space-y-1">
            <div className="flex justify-between text-[9px] font-mono text-gray-400 uppercase">
              <span>Rodagem Inicial</span>
              <span className="text-emerald-400 font-bold">{gameMinute === 90 ? 'Consolidado' : `${gameMinute} minutos`}</span>
              <span>Fim 90'</span>
            </div>
            <div className="w-full bg-[#0E1721] h-1.5 rounded-full overflow-hidden border border-gray-800/80">
              <div
                className={`h-full transition-all duration-500 bg-gradient-to-r ${isLive ? 'from-red-500 to-rose-400' : 'from-emerald-500 to-teal-400'}`}
                style={{ width: `${(gameMinute / 90) * 100}%` }}
              />
            </div>
          </div>

          {/* Matches Live Feed Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {liveMatches.map((m) => {
              const goalsThisMatch = m.timeline.filter(e => e.min <= gameMinute);
              const isMatchRunning = isLive && gameMinute < 90;
              
              // Detect if a goal was scored recently (in the last 4 minutes)
              const lastGoal = m.timeline.filter(e => e.min <= gameMinute).sort((a,b) => b.min - a.min)[0];
              const isGoalVeryRecent = lastGoal && (gameMinute - lastGoal.min <= 4);

              // Responsive cards styling
              const cardBorder = isGoalVeryRecent
                ? 'border-amber-500 shadow-[0_0_15px_rgba(245,158,11,0.25)] animate-pulse bg-gradient-to-r from-[#1b1c1d] to-[#142334]'
                : isMatchRunning
                  ? 'border-red-500/35 hover:border-red-500 bg-gradient-to-b from-[#0F1923] to-[#0E1721]'
                  : 'border-emerald-500/20 bg-[#0E1721]';

              return (
                <div key={m.id} className={`p-3.5 border rounded-xl relative transition-all duration-500 flex flex-col justify-between ${cardBorder}`}>
                  
                  <div className="flex items-center justify-between text-[9px] font-mono text-gray-500 mb-1.5 uppercase font-bold">
                    <span className="flex items-center gap-1">
                      Partida m{m.id}
                      {isGoalVeryRecent && (
                        <span className="bg-amber-500 text-black px-1 rounded text-[8px] animate-bounce font-black">
                          GOL!
                        </span>
                      )}
                    </span>
                    <span className={isMatchRunning ? 'text-red-400 font-extrabold flex items-center gap-1' : 'text-emerald-400 font-extrabold'}>
                      {isMatchRunning ? (
                        <>
                          <span className="h-1.5 w-1.5 bg-red-500 rounded-full animate-ping" />
                          Tempo Real
                        </>
                      ) : 'Encerrada'}
                    </span>
                  </div>

                  {/* Team scores */}
                  <div className="space-y-1.5 py-1">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-semibold text-gray-200 truncate font-mono flex items-center gap-1">
                        {getTeamName(m.home_team)}
                        {lastGoal?.team === 'home' && isGoalVeryRecent && (
                          <span className="text-[10px] text-emerald-400 animate-pulse">🔥</span>
                        )}
                      </span>
                      <span className={`text-xs font-black font-mono px-2 py-0.5 rounded transition-all duration-350 ${
                        lastGoal?.team === 'home' && isGoalVeryRecent
                          ? 'bg-rose-600 text-white shadow-[0_0_10px_rgba(220,38,38,0.7)] animate-pulse font-black scale-110'
                          : 'bg-[#142334] text-white border border-gray-800'
                      }`}>
                        {m.home_goals}
                      </span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-xs font-semibold text-gray-200 truncate font-mono flex items-center gap-1">
                        {getTeamName(m.away_team)}
                        {lastGoal?.team === 'away' && isGoalVeryRecent && (
                          <span className="text-[10px] text-emerald-400 animate-pulse">🔥</span>
                        )}
                      </span>
                      <span className={`text-xs font-black font-mono px-2 py-0.5 rounded transition-all duration-350 ${
                        lastGoal?.team === 'away' && isGoalVeryRecent
                          ? 'bg-rose-600 text-white shadow-[0_0_10px_rgba(220,38,38,0.7)] animate-pulse font-black scale-110'
                          : 'bg-[#142334] text-white border border-gray-800'
                      }`}>
                        {m.away_goals}
                      </span>
                    </div>
                  </div>

                  {/* Scorers ticker */}
                  <div className="mt-2.5 pt-1.5 border-t border-gray-900/60 min-h-[34px] max-h-[50px] overflow-y-auto">
                    {goalsThisMatch.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {goalsThisMatch.map((scorerEv, i) => {
                          const isNewGoalScorer = lastGoal && lastGoal.scorer === scorerEv.scorer && isGoalVeryRecent;
                          return (
                            <span
                              key={i}
                              className={`text-[8.5px] font-mono px-1 py-0.5 border rounded flex items-center gap-0.5 transition-all duration-500 ${
                                isNewGoalScorer
                                  ? 'bg-amber-500/25 text-amber-300 border-amber-500/40 animate-pulse font-semibold'
                                  : 'bg-[#162534] text-gray-400 border-gray-800/50'
                              }`}
                            >
                              ⚽ {scorerEv.scorer} {scorerEv.min}'
                            </span>
                          );
                        })}
                      </div>
                    ) : (
                      <span className="text-[10px] italic text-gray-600 font-mono block text-center py-1">Placar zerado</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Interactive Play-By-Play Terminal (Scroll comment box) */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-mono text-gray-400 uppercase tracking-wider flex items-center gap-1.5 font-bold">
              <Flame className="h-3 w-3 text-amber-500" />
              Sinal Coletivo do Rádio de Campo
            </div>
            
            <div
              ref={eventsContainerRef}
              className="p-3 bg-gray-950 border border-gray-900 rounded-xl h-36 overflow-y-auto font-mono text-xs text-left leading-relaxed text-gray-300 scrollbar-thin divide-y divide-gray-900"
            >
              {simEvents.length > 0 ? (
                simEvents.map((ev) => {
                  let badgeColor = 'text-gray-400';
                  if (ev.type === 'goal') badgeColor = 'text-emerald-400 font-bold bg-emerald-500/5';
                  if (ev.type === 'halftime' || ev.type === 'end') badgeColor = 'text-amber-400 font-bold bg-amber-500/5';

                  return (
                    <div key={ev.id} className={`py-1.5 px-1 ${badgeColor} hover:bg-gray-1k transition-colors`}>
                      {ev.text}
                    </div>
                  );
                })
              ) : (
                <div className="text-gray-500 text-center py-8 italic text-[11px] font-sans">
                  Aguardando sinal inicial do primeiro apito...
                </div>
              )}
            </div>
          </div>

          {/* Reset Action */}
          {!isLive && gameMinute === 90 && (
            <div className="flex justify-end pt-1">
              <button
                onClick={handleResetLiveBackend}
                className="px-3.5 py-1.5 bg-[#0E1721] hover:bg-emerald-500/10 hover:text-emerald-400 border border-gray-800 text-gray-400 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 transition"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reiniciar Rodada do Grupo {activeGroup}
              </button>
            </div>
          )}

        </div>
      )}
    </div>
  );
};
