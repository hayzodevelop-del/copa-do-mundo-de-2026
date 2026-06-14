/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { SimulationSummary } from '../types';
import { Trophy, ShieldAlert, Zap, CirclePercent, Sliders, Play, RefreshCw, Layers } from 'lucide-react';

interface Props {
  summary: SimulationSummary | null;
  loading: boolean;
  onSimulate: (iterations: number) => void;
  iterations: number;
  setIterations: (val: number) => void;
}

export const DashboardOverview: React.FC<Props> = ({
  summary,
  loading,
  onSimulate,
  iterations,
  setIterations
}) => {
  if (!summary) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center text-gray-400">
        <RefreshCw className="h-12 w-12 animate-spin mb-4 text-emerald-500" />
        <p className="text-lg">Processando simulação inicial em segundo plano...</p>
      </div>
    );
  }

  const topChamp = summary.champions[0];
  const runnerUp = summary.finalists[0]?.team_id === topChamp?.team_id ? summary.finalists[1] : summary.finalists[0];

  return (
    <div className="space-y-6">
      {/* Simulation Controls Panel */}
      <div className="p-6 bg-[#16222F] border border-gray-800 rounded-2xl shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Sliders className="h-5 w-5 text-emerald-400" />
            Controle do Simulador Monte Carlo
          </h2>
          <p className="text-sm text-gray-400 mt-1">
            Configure o volume de simulações iterativas para treinar o algoritmo de árvore probabilística.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 bg-[#0E1721] px-4 py-2 rounded-xl border border-gray-800">
            <span className="text-xs text-gray-400 font-mono">Iterações:</span>
            <select
              value={iterations}
              onChange={(e) => setIterations(Number(e.target.value))}
              disabled={loading}
              className="bg-transparent text-white font-bold font-mono focus:outline-none cursor-pointer"
            >
              <option value={1000} className="bg-[#16222F]">1.000 Corridas</option>
              <option value={5000} className="bg-[#16222F]">5.000 Corridas</option>
              <option value={10000} className="bg-[#16222F]">10.000 Corridas (Padrão)</option>
              <option value={50000} className="bg-[#16222F]">50.000 Corridas</option>
              <option value={100000} className="bg-[#16222F]">100.000 Corridas (Deep)</option>
            </select>
          </div>

          <button
            onClick={() => onSimulate(iterations)}
            disabled={loading}
            className="px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-bold rounded-xl transition duration-200 flex items-center gap-2 disabled:opacity-50 font-mono shadow-lg shadow-emerald-950"
          >
            {loading ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                Simulando...
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                Rodar Simulação
              </>
            )}
          </button>
        </div>
      </div>

      {/* Primary KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Card: Campeão Previsto */}
        <div className="relative overflow-hidden p-6 bg-[#16222F] border border-gray-800 rounded-2xl shadow-lg hover:border-yellow-500/40 transition duration-300">
          <div className="absolute top-0 right-0 -mr-6 -mt-6 w-24 h-24 bg-yellow-500/5 rounded-full blur-xl"></div>
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold text-gray-400 tracking-wider font-mono uppercase">CAMPEÃO PREVISTO</span>
            <div className="p-2.5 bg-yellow-500/10 rounded-xl text-yellow-500">
              <Trophy className="h-6 w-6" />
            </div>
          </div>
          <h3 className="text-2xl font-black text-white truncate">{topChamp?.team_name || 'Calculando...'}</h3>
          <p className="text-xl font-bold font-mono text-yellow-500 mt-2">
            {(topChamp?.prob * 100).toFixed(2)}% <span className="text-xs text-gray-400 font-normal">chance de título</span>
          </p>
          <div className="mt-4 text-xs text-gray-500 font-mono flex items-center justify-between">
            <span>Frequência:</span>
            <span>{topChamp?.count.toLocaleString()} Copas</span>
          </div>
        </div>

        {/* Card: Runner Up Previsto */}
        <div className="p-6 bg-[#16222F] border border-gray-800 rounded-2xl shadow-lg hover:border-emerald-500/30 transition duration-300">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold text-gray-400 tracking-wider font-mono uppercase">VICE PREVISTO</span>
            <div className="p-2.5 bg-gray-500/15 rounded-xl text-gray-400">
              <Trophy className="h-6 w-6" />
            </div>
          </div>
          <h3 className="text-2xl font-black text-white truncate">{runnerUp?.team_name || 'Calculando...'}</h3>
          <p className="text-xl font-bold font-mono text-emerald-400 mt-2">
            {(runnerUp?.prob * 100).toFixed(2)}% <span className="text-xs text-gray-400 font-normal">chance finalista</span>
          </p>
          <div className="mt-4 text-xs text-gray-500 font-mono flex items-center justify-between">
            <span>Frequência:</span>
            <span>{runnerUp?.count.toLocaleString()} Copas</span>
          </div>
        </div>

        {/* Card: Melhor Ataque */}
        <div className="p-6 bg-[#16222F] border border-gray-800 rounded-2xl shadow-lg hover:border-blue-500/30 transition duration-300">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold text-gray-400 tracking-wider font-mono uppercase">ATAQUE DE ELITE</span>
            <div className="p-2.5 bg-blue-500/10 rounded-xl text-blue-400">
              <Zap className="h-6 w-6" />
            </div>
          </div>
          <h3 className="text-lg font-bold text-white leading-tight">{summary.bestAttack.split('(')[0].trim()}</h3>
          <p className="text-xs text-gray-400 mt-2 font-mono leading-relaxed">
            {summary.bestAttack.includes('(') ? '(' + summary.bestAttack.split('(')[1] : 'Líder em gols projetados'}
          </p>
          <div className="mt-4 text-xs text-gray-500 font-mono flex items-center justify-between">
            <span>Métrica base:</span>
            <span className="text-blue-400 font-semibold uppercase">Poisson xG Máximo</span>
          </div>
        </div>

        {/* Card: Melhor Defesa */}
        <div className="p-6 bg-[#16222F] border border-gray-800 rounded-2xl shadow-lg hover:border-teal-500/30 transition duration-300">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold text-gray-400 tracking-wider font-mono uppercase">DEFESA SÓLIDA</span>
            <div className="p-2.5 bg-teal-500/10 rounded-xl text-teal-400">
              <ShieldAlert className="h-6 w-6" />
            </div>
          </div>
          <h3 className="text-lg font-bold text-white leading-tight">{summary.bestDefense.split('(')[0].trim()}</h3>
          <p className="text-xs text-gray-400 mt-2 font-mono leading-relaxed">
            {summary.bestDefense.includes('(') ? '(' + summary.bestDefense.split('(')[1] : 'Menor média de gols sofridos'}
          </p>
          <div className="mt-4 text-xs text-gray-500 font-mono flex items-center justify-between">
            <span>Métrica base:</span>
            <span className="text-teal-400 font-semibold uppercase">xGA Mínimo</span>
          </div>
        </div>
      </div>

      {/* Quick stats distribution panel */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Champions Prob Table */}
        <div className="p-6 bg-[#16222F] border border-gray-800 rounded-2xl shadow-lg">
          <div className="flex items-center justify-between pb-4 border-b border-gray-800 mb-4">
            <h4 className="text-sm font-bold text-white font-mono uppercase flex items-center gap-2">
              <CirclePercent className="h-4 w-4 text-yellow-500" />
              Top 5 Favoritos ao Título mundial
            </h4>
            <span className="text-xs text-gray-400 font-mono">Simulado de Monte Carlo</span>
          </div>
          <div className="space-y-4">
            {summary.champions.slice(0, 5).map((team, idx) => (
              <div key={team.team_id} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono text-gray-500 w-4 font-bold">#{idx + 1}</span>
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-gray-800 flex items-center justify-center text-[10px] font-black text-emerald-400 font-mono">
                    {team.team_id}
                  </div>
                  <span className="text-sm font-semibold text-white">{team.team_name}</span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-24 bg-gray-900 rounded-full h-2 overflow-hidden hidden sm:block">
                    <div
                      className="bg-gradient-to-r from-yellow-500 to-amber-500 h-2 rounded-full"
                      style={{ width: `${team.prob * 100}%` }}
                    ></div>
                  </div>
                  <span className="text-sm font-bold font-mono text-yellow-500 w-16 text-right">
                    {(team.prob * 100).toFixed(2)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Finalist Prob Table */}
        <div className="p-6 bg-[#16222F] border border-gray-800 rounded-2xl shadow-lg">
          <div className="flex items-center justify-between pb-4 border-b border-gray-800 mb-4">
            <h4 className="text-sm font-bold text-white font-mono uppercase flex items-center gap-2">
              <Layers className="h-4 w-4 text-emerald-400" />
              Alta Probabilidade de Semifinais
            </h4>
            <span className="text-xs text-gray-400 font-mono">Probabilidade Acumulada</span>
          </div>
          <div className="space-y-4">
            {summary.semiFinalists.slice(0, 5).map((team, idx) => (
              <div key={team.team_id} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono text-gray-400 w-4 font-bold">#{idx + 1}</span>
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-gray-800 flex items-center justify-center text-[10px] font-black text-emerald-400 font-mono">
                    {team.team_id}
                  </div>
                  <span className="text-sm font-semibold text-white">{team.team_name}</span>
                </div>
                <div className="flex items-center gap-4">
                  <div className="w-24 bg-gray-900 rounded-full h-2 overflow-hidden hidden sm:block">
                    <div
                      className="bg-gradient-to-r from-emerald-500 to-teal-500 h-2 rounded-full"
                      style={{ width: `${team.prob * 100}%` }}
                    ></div>
                  </div>
                  <span className="text-sm font-bold font-mono text-emerald-400 w-16 text-right">
                    {(team.prob * 100).toFixed(2)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Simulator benchmark info */}
      <div className="text-center text-xs text-gray-500 font-mono">
        Alinhamento computacional concluído em <span className="text-emerald-400">{summary.processingTimeMs} ms</span> executando <span className="text-emerald-400">{summary.iterations.toLocaleString()}</span> simulações completas da Copa de 2026.
      </div>
    </div>
  );
};
