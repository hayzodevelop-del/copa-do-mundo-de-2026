/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { TournamentPhaseProbabilities } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts';
import { AreaChart, Area } from 'recharts'; // for individual trend overlays
import { CirclePercent, Search, CheckCircle2, TrendingUp, HelpCircle } from 'lucide-react';

interface Props {
  probabilities: TournamentPhaseProbabilities[];
}

export const ProbabilityChart: React.FC<Props> = ({ probabilities }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTeams, setSelectedTeams] = useState<string[]>(['ARG', 'BRA', 'FRA', 'ESP', 'ENG']); // default top favorites

  const handleToggleTeam = (id: string) => {
    if (selectedTeams.includes(id)) {
      if (selectedTeams.length > 1) {
        setSelectedTeams(selectedTeams.filter(t => t !== id));
      }
    } else {
      if (selectedTeams.length < 6) {
        setSelectedTeams([...selectedTeams, id]);
      }
    }
  };

  // Convert probability rows to recharts format
  const chartData = selectedTeams.map(tid => {
    const p = probabilities.find(x => x.team_id === tid);
    if (!p) return null;
    return {
      name: p.team_name,
      id: p.team_id,
      'Rodada 32': Number((p.round_of_32 * 100).toFixed(1)),
      'Oitavas': Number((p.round_of_16 * 100).toFixed(1)),
      'Quartas': Number((p.quarter_final * 100).toFixed(1)),
      'Semifinais': Number((p.semi_final * 100).toFixed(1)),
      'Finalistas': Number((p.finalist * 100).toFixed(1)),
      'Campeão': Number((p.champion * 100).toFixed(1)),
    };
  }).filter(Boolean);

  const filteredTeams = probabilities.filter(t =>
    t.team_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    t.team_id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
      {/* Selection Sider */}
      <div className="xl:col-span-1 p-6 bg-[#16222F] border border-gray-800 rounded-2xl shadow-xl flex flex-col h-[500px]">
        <div className="flex items-center gap-2 mb-4">
          <Search className="h-4 w-4 text-emerald-400" />
          <h4 className="text-sm font-bold text-white font-mono uppercase">Selecionar Seleções (Máx 6)</h4>
        </div>

        <div className="mb-4">
          <input
            type="text"
            placeholder="Buscar país..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#0E1721] border border-gray-800 rounded-xl px-3 py-2 text-sm text-white focus:border-emerald-500 focus:outline-none placeholder-gray-500"
          />
        </div>

        <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 custom-scrollbar">
          {filteredTeams.map(t => {
            const isSelected = selectedTeams.includes(t.team_id);
            return (
              <div
                key={t.team_id}
                onClick={() => handleToggleTeam(t.team_id)}
                className={`p-2 px-3 rounded-xl border cursor-pointer flex items-center justify-between transition ${
                  isSelected
                    ? 'bg-emerald-500/10 border-emerald-500 text-white'
                    : 'bg-[#0E1721] border-gray-800 text-gray-400 hover:border-gray-700 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-6 h-6 rounded bg-[#16222F] flex items-center justify-center text-[9px] font-black font-mono text-emerald-400 border border-gray-800/80">
                    {t.team_id}
                  </div>
                  <span className="text-sm font-medium truncate max-w-[130px]">{t.team_name}</span>
                </div>
                {isSelected && <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />}
              </div>
            );
          })}
        </div>

        <div className="mt-4 pt-3 border-t border-gray-800 text-[10px] text-gray-500 font-mono leading-relaxed">
          Selecione múltiplos países para plotar gráficos de barras agrupadas comparativos.
        </div>
      </div>

      {/* Main Chart Card */}
      <div className="xl:col-span-3 p-6 bg-[#16222F] border border-gray-800 rounded-2xl shadow-xl space-y-4 flex flex-col justify-between">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-gray-800">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-emerald-400" />
              Projeções de Afunilamento Probabilístico
            </h3>
            <p className="text-xs text-gray-400 mt-1">
              Probabilidade de progresso fase a fase na expansão de 48 seleções estimadas por simulações reais.
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-yellow-500 font-mono bg-yellow-500/10 px-3 py-1.5 rounded-xl border border-yellow-500/20">
            <HelpCircle className="h-3.5 w-3.5" />
            <span>XGBoost + Monte Carlo weights</span>
          </div>
        </div>

        {/* Recharts Wrapper */}
        <div className="w-full h-[360px] pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 10, left: -20, bottom: 5 }}
            >
              <defs>
                <linearGradient id="colorWave" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" opacity={0.3} />
              <XAxis dataKey="name" stroke="#6b7280" style={{ fontSize: 11, fontFamily: 'monospace' }} />
              <YAxis stroke="#6b7280" unit="%" style={{ fontSize: 10, fontFamily: 'monospace' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0E1721',
                  borderColor: '#1f2937',
                  borderRadius: '12px',
                  color: '#fff',
                  fontFamily: 'monospace'
                }}
              />
              <Legend wrapperStyle={{ fontSize: 11, paddingTop: 10 }} />
              <Bar dataKey="Rodada 32" fill="#1e3a8a" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Oitavas" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Quartas" fill="#06b6d4" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Semifinais" fill="#14b8a6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Finalistas" fill="#10b981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Campeão" fill="#f59e0b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="p-3 bg-[#0E1721] border border-gray-800 rounded-xl flex items-center justify-between flex-wrap gap-2 text-xs text-gray-400 font-mono">
          <span>Legenda: Probabilidades acumuladas. Cada fase pressupõe superar a anterior.</span>
          <span className="text-emerald-400 font-semibold uppercase">Fórmula de Poisson Ativa</span>
        </div>
      </div>
    </div>
  );
};
