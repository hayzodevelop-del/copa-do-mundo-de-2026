/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { Team, Player, Match, SimulationSummary, TournamentPhaseProbabilities, User } from './types';
import { DashboardOverview } from './components/DashboardOverview';
import { GroupStandingsView } from './components/GroupStandingsView';
import { ProbabilityChart } from './components/ProbabilityChart';
import { BracketVisualizer } from './components/BracketVisualizer';
import { RadarStatsView } from './components/RadarStatsView';
import { AIPredictorScout } from './components/AIPredictorScout';
import { SystemSchedulerLogs } from './components/SystemSchedulerLogs';
import { LoginAuthModal } from './components/LoginAuthModal';

import {
  Trophy,
  Group,
  BarChart2,
  CalendarDays,
  Gauge,
  Sparkles,
  Download,
  Terminal,
  Database,
  RefreshCw,
  Clock,
  Layers
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'summary' | 'groups' | 'probs' | 'brackets' | 'radar' | 'scout'>('summary');

  // Core full-stack state syncs
  const [teams, setTeams] = useState<Team[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [summary, setSummary] = useState<SimulationSummary | null>(null);
  const [probabilities, setProbabilities] = useState<TournamentPhaseProbabilities[]>([]);
  const [logs, setLogs] = useState<{ date: string; message: string }[]>([]);

  // Auth States
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);

  // Loaders
  const [globalLoading, setGlobalLoading] = useState(true);
  const [simulateLoading, setSimulateLoading] = useState(false);
  const [logsLoading, setLogsLoading] = useState(false);

  // Iterations Selector state
  const [iterations, setIterations] = useState<number>(10000);

  // Load all initial backend payloads
  const fetchInitialData = async () => {
    try {
      const [teamsRes, playersRes, matchesRes, simRes, logsRes] = await Promise.all([
        fetch('/api/teams'),
        fetch('/api/players'),
        fetch('/api/matches'),
        fetch('/api/simulate/latest'),
        fetch('/api/logs')
      ]);

      const [teamsData, playersData, matchesData, simData, logsData] = await Promise.all([
        teamsRes.json(),
        playersRes.json(),
        matchesRes.json(),
        simRes.json(),
        logsRes.json()
      ]);

      setTeams(teamsData);
      setPlayers(playersData);
      setMatches(matchesData);
      if (simData && simData.summary) {
        setSummary(simData.summary);
        setProbabilities(simData.probabilities);
      }
      setLogs(logsData);
    } catch (e: any) {
      console.error('Error fetching backend schemas:', e.message);
    } finally {
      setGlobalLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  // Recurse logs polling for cron simulator auditing
  useEffect(() => {
    const logInterval = setInterval(async () => {
      try {
        const res = await fetch('/api/logs');
        const data = await res.json();
        setLogs(data);
      } catch (err) {
        // fail silently on background poll
      }
    }, 10000); // 10s logs update
    return () => clearInterval(logInterval);
  }, []);

  // Recalculates Monte Carlo Simulation with requested size
  const handleSimulate = async (runs: number) => {
    setSimulateLoading(true);
    try {
      const res = await fetch('/api/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ iterations: runs })
      });
      const data = await res.json();
      if (data.success) {
        setSummary(data.data.summary);
        setProbabilities(data.data.probabilities);
        // Refresh logs
        const logRes = await fetch('/api/logs');
        const logData = await logRes.json();
        setLogs(logData);
      } else {
        alert(data.message || 'Erro ao simular torneio.');
      }
    } catch (error: any) {
      alert(`Erro técnico na simulação: ${error.message}`);
    } finally {
      setSimulateLoading(false);
    }
  };

  // Adjusts team statistics from Group View
  const handleUpdateTeam = async (id: string, updates: Partial<Team>) => {
    try {
      const res = await fetch(`/api/teams/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      const data = await res.json();
      if (data.success) {
        // Reactive UI update
        setTeams(prev => prev.map(t => t.id === id ? { ...t, ...data.team } : t));
        // Soft trigger live re-simulation to keep numbers relevant
        handleSimulate(iterations);
      }
    } catch (e: any) {
      alert('Erro ao atualizar seleção: ' + e.message);
    }
  };

  // Toggle injuries or edit market rates
  const handleUpdatePlayer = async (id: string, updates: Partial<Player>) => {
    try {
      const res = await fetch(`/api/players/${id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      const data = await res.json();
      if (data.success) {
        setPlayers(prev => prev.map(p => p.id === id ? { ...p, ...data.player } : p));
        handleSimulate(iterations);
      }
    } catch (e: any) {
      alert('Erro ao editar atleta: ' + e.message);
    }
  };

  // Override standard match scorecard
  const handleUpdateMatchSubmit = async (matchId: string, homeG: number, awayG: number, played: boolean) => {
    try {
      const res = await fetch(`/api/matches/${matchId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ home_goals: homeG, away_goals: awayG, played })
      });
      const data = await res.json();
      if (data.success) {
        setMatches(prev => prev.map(m => m.id === matchId ? { ...m, ...data.match } : m));
        handleSimulate(iterations);
      }
    } catch (e: any) {
      alert('Erro ao registrar placar: ' + e.message);
    }
  };

  // Override matches in bulk (for live simulation outcomes)
  const handleUpdateMatchesBulk = async (updates: { id: string; home_goals?: number; away_goals?: number; played: boolean }[]) => {
    try {
      const res = await fetch('/api/matches/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ updates })
      });
      const data = await res.json();
      if (data.success) {
        setMatches(data.matches);
        handleSimulate(iterations);
      }
    } catch (e: any) {
      alert('Erro ao registrar placares em lote: ' + e.message);
    }
  };

  // Synchronizes matches list and recalculates bracket weights
  const handleReloadMatches = async () => {
    try {
      const matchRes = await fetch('/api/matches');
      const matchesData = await matchRes.json();
      setMatches(matchesData);
      
      // Auto trigger live simulation update
      handleSimulate(iterations);
    } catch (e) {
      console.error('Error reloading game results:', e);
    }
  };

  // Triggers background scheduler dynamic update tick (CPS/APScheduler testing)
  const handleTriggerTick = async () => {
    setLogsLoading(true);
    try {
      const res = await fetch('/api/logs/tick', { method: 'POST' });
      const data = await res.json();
      if (data.success) {
        setLogs(data.logs);
        // Refresh players info
        const pRes = await fetch('/api/players');
        const pData = await pRes.json();
        setPlayers(pData);
        // Recalculate
        handleSimulate(iterations);
      }
    } catch (err: any) {
      alert('Erro ao forçar automação: ' + err.message);
    } finally {
      setLogsLoading(false);
    }
  };

  const handleLogin = (u: User, tok: string) => {
    setUser(u);
    setToken(tok);
  };

  const handleLogout = () => {
    setUser(null);
    setToken(null);
  };

  if (globalLoading) {
    return (
      <div className="min-h-screen bg-[#0E1721] flex flex-col items-center justify-center text-center p-6 text-gray-400 font-mono">
        <RefreshCw className="h-10 w-10 animate-spin text-emerald-500 mb-4" />
        <h2 className="text-sm font-bold text-white tracking-widest uppercase mb-1">Copa do Mundo de 2026</h2>
        <p className="text-xs text-gray-500">Iniciando base de dados tática e simulação analítica...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0E1721] text-gray-200 flex flex-col antialiased selection:bg-emerald-500/30">
      
      {/* Upper Navigation Header */}
      <header className="border-b border-gray-800/80 bg-[#16222F] sticky top-0 z-50 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          
          {/* Logo Brand */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-500 to-teal-500 flex items-center justify-center text-white shadow-md shadow-emerald-950 font-black">
              26
            </div>
            <div>
              <h1 className="text-base font-black text-white tracking-tight flex items-center gap-1.5 uppercase font-mono">
                World Cup 2026 AI Predictor
              </h1>
              <span className="text-[10px] text-emerald-400 font-mono font-bold leading-none tracking-widest uppercase block mt-0.5">
                Monte Carlo Simulation Engine
              </span>
            </div>
          </div>

          {/* Export & Schemas Tools */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500 font-mono hidden md:inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-gray-600" />
              Sincronia: Junho, 2026
            </span>

            {/* DB Schema Blueprint direct link */}
            <a
              href="/database/schema.sql"
              download="schema.sql"
              className="p-2 bg-[#0E1721]/60 hover:bg-emerald-500/10 text-gray-400 hover:text-emerald-400 border border-gray-800/80 hover:border-emerald-500/20 rounded-xl transition text-xs font-mono hidden md:flex items-center gap-1.5"
              title="Baixar schema PostgreSQL"
            >
              <Database className="h-4 w-4" />
              Blueprints SQL
            </a>

            {/* Direct CSV predictions downloader */}
            <a
              href="/api/export/csv"
              className="p-2 bg-[#0E1721]/60 hover:bg-emerald-500/10 text-gray-400 hover:text-emerald-400 border border-gray-800/80 hover:border-emerald-500/20 rounded-xl transition text-xs font-mono flex items-center gap-1.5"
              title="Baixar predições em CSV"
            >
              <Download className="h-4 w-4" />
              Exportar CSV
            </a>
          </div>

        </div>
      </header>

      {/* Main Structural Layout Grid */}
      <main className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-8 flex-1 grid grid-cols-1 lg:grid-cols-4 gap-8">
        
        {/* Left column sidebar (Category selector, Authentication, Scheduler outputs) */}
        <div className="lg:col-span-1 space-y-6">
          
          {/* JWT User Access Box */}
          <LoginAuthModal
            user={user}
            onLogin={handleLogin}
            onLogout={handleLogout}
            token={token}
          />

          {/* Category Selector Tabs */}
          <div className="p-4 bg-[#16222F] border border-gray-800 rounded-2xl shadow-xl space-y-1">
            <span className="text-[10px] font-mono font-bold text-gray-400 uppercase tracking-widest block px-2 mb-2">
              Painéis Analíticos
            </span>

            <button
              onClick={() => setActiveTab('summary')}
              className={`w-full py-2.5 px-3 rounded-xl flex items-center gap-2.5 text-xs font-semibold font-mono transition text-left ${
                activeTab === 'summary'
                  ? 'bg-emerald-500/10 text-emerald-400 border-l-2 border-emerald-500 pl-4'
                  : 'text-gray-400 hover:bg-[#0E1721]/50 hover:text-white'
              }`}
            >
              <Gauge className="h-4 w-4" />
              Visão Geral
            </button>

            <button
              onClick={() => setActiveTab('groups')}
              className={`w-full py-2.5 px-3 rounded-xl flex items-center gap-2.5 text-xs font-semibold font-mono transition text-left ${
                activeTab === 'groups'
                  ? 'bg-emerald-500/10 text-emerald-400 border-l-2 border-emerald-500 pl-4'
                  : 'text-gray-400 hover:bg-[#0E1721]/50 hover:text-white'
              }`}
            >
              <Group className="h-4 w-4" />
              Tabela de Grupos
            </button>

            <button
              onClick={() => setActiveTab('probs')}
              className={`w-full py-2.5 px-3 rounded-xl flex items-center gap-2.5 text-xs font-semibold font-mono transition text-left ${
                activeTab === 'probs'
                  ? 'bg-emerald-500/10 text-emerald-400 border-l-2 border-emerald-500 pl-4'
                  : 'text-gray-400 hover:bg-[#0E1721]/50 hover:text-white'
              }`}
            >
              <BarChart2 className="h-4 w-4" />
              Chances de Título
            </button>

            <button
              onClick={() => setActiveTab('brackets')}
              className={`w-full py-2.5 px-3 rounded-xl flex items-center gap-2.5 text-xs font-semibold font-mono transition text-left ${
                activeTab === 'brackets'
                  ? 'bg-emerald-500/10 text-emerald-400 border-l-2 border-emerald-500 pl-4'
                  : 'text-gray-400 hover:bg-[#0E1721]/50 hover:text-white'
              }`}
            >
              <Layers className="h-4 w-4" />
              Visualizador de Chaves
            </button>

            <button
              onClick={() => setActiveTab('radar')}
              className={`w-full py-2.5 px-3 rounded-xl flex items-center gap-2.5 text-xs font-semibold font-mono transition text-left ${
                activeTab === 'radar'
                  ? 'bg-emerald-500/10 text-emerald-400 border-l-2 border-emerald-500 pl-4'
                  : 'text-gray-400 hover:bg-[#0E1721]/50 hover:text-white'
              }`}
            >
              <Database className="h-4 w-4" />
              Radar Comparativo
            </button>

            <button
              onClick={() => setActiveTab('scout')}
              className={`w-full py-2.5 px-3 rounded-xl flex items-center gap-2.5 text-xs font-semibold font-mono transition text-left ${
                activeTab === 'scout'
                  ? 'bg-emerald-500/10 text-emerald-400 border-l-2 border-emerald-500 pl-4'
                  : 'text-gray-400 hover:bg-[#0E1721]/50 hover:text-white'
              }`}
            >
              <Sparkles className="h-4 w-4 text-emerald-400" />
              Scouter Tático (AI)
            </button>
          </div>

          {/* Static APScheduler Log Output side pane */}
          <SystemSchedulerLogs
            logs={logs}
            onTriggerTick={handleTriggerTick}
            loading={logsLoading}
          />

        </div>

        {/* Central Stage View */}
        <div className="lg:col-span-3 space-y-6">
          
          {activeTab === 'summary' && (
            <DashboardOverview
              summary={summary}
              loading={simulateLoading}
              onSimulate={handleSimulate}
              iterations={iterations}
              setIterations={setIterations}
            />
          )}

          {activeTab === 'groups' && (
            <GroupStandingsView
              teams={teams}
              matches={matches}
              players={players}
              onUpdateTeam={handleUpdateTeam}
              onUpdatePlayer={handleUpdatePlayer}
              onUpdateMatchSubmit={handleUpdateMatchSubmit}
              onUpdateMatchesBulk={handleUpdateMatchesBulk}
              onRefreshMatchesAndPredictions={handleReloadMatches}
              token={token}
            />
          )}

          {activeTab === 'probs' && (
            <ProbabilityChart
              probabilities={probabilities}
            />
          )}

          {activeTab === 'brackets' && (
            <BracketVisualizer
              teams={teams}
              latestSummary={summary}
            />
          )}

          {activeTab === 'radar' && (
            <RadarStatsView
              teams={teams}
            />
          )}

          {activeTab === 'scout' && (
            <AIPredictorScout
              teams={teams}
            />
          )}

        </div>

      </main>

      {/* Aesthetic Footer */}
      <footer className="border-t border-gray-800 bg-[#16222F]/50 py-6 text-center text-xs text-gray-500 font-mono">
        <p>© 2026 World Cup AI Predictor Platform. Projetado em conformidade estrutural com os modelos regulamentares da FIFA.</p>
        <p className="text-emerald-600 mt-1 uppercase text-[10px] tracking-wider">Antigravity fullstack container compiles green on Port 3000</p>
      </footer>

    </div>
  );
}
