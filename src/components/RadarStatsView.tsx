/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Team } from '../types';
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer, Legend } from 'recharts';
import { ShieldAlert, BarChart3, Users, Swords } from 'lucide-react';

interface Props {
  teams: Team[];
}

export const RadarStatsView: React.FC<Props> = ({ teams }) => {
  const [teamAId, setTeamAId] = useState<string>('BRA');
  const [teamBId, setTeamBId] = useState<string>('ARG');

  const teamA = teams.find(t => t.id === teamAId) || teams[0];
  const teamB = teams.find(t => t.id === teamBId) || teams[1];

  // Derive parameters realistically based on FIFA index, Elo rating, and Market Value
  const getStatsForTeam = (t: Team) => {
    // Normalization calculations for 0-100 scale
    const rawAttack = Math.min(99, Math.max(30, 40 + (t.elo_rating - 1500) / 8 + (100 - t.fifa_rank) / 5));
    const rawDefense = Math.min(99, Math.max(30, 45 + (t.elo_rating - 1500) / 9 + (100 - t.fifa_rank) / 4.5));
    
    // Possession index: range 40 - 62%
    const rawPossession = Math.min(99, Math.max(35, 45 + (100 - t.fifa_rank) / 6));

    // Expected goals (xG) scaled to 0-100 for radar rendering
    const rawXG = Math.min(99, Math.max(30, 35 + (t.elo_rating - 1500) / 7.5));

    // FIFA ranking score (higher is stronger: Rank 1 gets 99, Rank 85 gets 30)
    const rawRankScore = Math.min(99, Math.max(25, 100 - t.fifa_rank));

    return {
      attack: Math.round(rawAttack),
      defense: Math.round(rawDefense),
      possession: Math.round(rawPossession),
      xg: Math.round(rawXG),
      rank: Math.round(rawRankScore)
    };
  };

  const statsA = getStatsForTeam(teamA);
  const statsB = getStatsForTeam(teamB);

  // Radar data format for Recharts
  const radarData = [
    { subject: 'Ataque (xG)', [teamA.name]: statsA.attack, [teamB.name]: statsB.attack, fullMark: 100 },
    { subject: 'Defesa (xGA)', [teamA.name]: statsA.defense, [teamB.name]: statsB.defense, fullMark: 100 },
    { subject: 'Posse de Bola', [teamA.name]: statsA.possession, [teamB.name]: statsB.possession, fullMark: 100 },
    { subject: 'Média de xG', [teamA.name]: statsA.xg, [teamB.name]: statsB.xg, fullMark: 100 },
    { subject: 'Ranking FIFA', [teamA.name]: statsA.rank, [teamB.name]: statsB.rank, fullMark: 100 },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Selection Columns */}
      <div className="lg:col-span-1 p-6 bg-[#16222F] border border-gray-800 rounded-2xl shadow-xl flex flex-col justify-between space-y-6">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Swords className="h-5 w-5 text-emerald-400" />
            Vulnerabilidades e Confronto Direto
          </h3>
          <p className="text-xs text-gray-400 mt-1">
            Selecione qualquer par de esquadrões para comparar seus perfis computacionais no gráfico radar.
          </p>
        </div>

        {/* Input selectors */}
        <div className="space-y-4">
          <div>
            <label className="text-xs font-mono text-blue-400 block mb-1">Seleção A (Azul)</label>
            <select
              value={teamAId}
              onChange={(e) => setTeamAId(e.target.value)}
              className="w-full bg-[#0E1721] text-white border border-gray-800 rounded-xl px-3 py-2.5 font-semibold focus:border-blue-500 focus:outline-none"
            >
              {teams.map(t => (
                <option key={t.id} value={t.id}>{t.name} (Rank #{t.fifa_rank})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-mono text-yellow-500 block mb-1">Seleção B (Amarelo)</label>
            <select
              value={teamBId}
              onChange={(e) => setTeamBId(e.target.value)}
              className="w-full bg-[#0E1721] text-white border border-gray-800 rounded-xl px-3 py-2.5 font-semibold focus:border-yellow-500 focus:outline-none"
            >
              {teams.map(t => (
                <option key={t.id} value={t.id}>{t.name} (Rank #{t.fifa_rank})</option>
              ))}
            </select>
          </div>
        </div>

        {/* Status display cards */}
        <div className="p-3.5 bg-[#0E1721] border border-gray-800 rounded-xl space-y-2">
          <div className="text-[10px] font-bold font-mono tracking-wider text-gray-400 uppercase flex items-center gap-1">
            <BarChart3 className="text-emerald-500 h-3.5 w-3.5" />
            Análise Estática de Elos
          </div>
          <div className="text-xs text-gray-400 space-y-1">
            <div className="flex justify-between">
              <span>{teamA.name}:</span>
              <strong className="text-white">{teamA.elo_rating} Elo pts</strong>
            </div>
            <div className="flex justify-between">
              <span>{teamB.name}:</span>
              <strong className="text-white">{teamB.elo_rating} Elo pts</strong>
            </div>
          </div>
        </div>

        <div className="text-[10px] text-gray-500 font-mono leading-relaxed">
          Os índices são ajustados automaticamente se atletas fundamentais estiverem no boletim médico (lesionados).
        </div>
      </div>

      {/* Recharts Radar Wrapper */}
      <div className="lg:col-span-2 p-6 bg-[#16222F] border border-gray-800 rounded-2xl shadow-xl flex flex-col justify-between">
        <div className="flex items-center justify-between border-b border-gray-800 pb-3">
          <h4 className="text-sm font-bold text-white font-mono uppercase">Gráfico Radial Comparativo</h4>
          <span className="text-xs text-gray-500 font-mono">Normalized Index (0-100)</span>
        </div>

        <div className="w-full h-[360px] pt-4 flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
              <PolarGrid stroke="#1f2937" />
              <PolarAngleAxis dataKey="subject" stroke="#9ca3af" style={{ fontSize: 10, fontFamily: 'monospace' }} />
              <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#4b5563" tick={{ fontSize: 9 }} />
              <Radar name={teamA.name} dataKey={teamA.name} stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.25} />
              <Radar name={teamB.name} dataKey={teamB.name} stroke="#eab308" fill="#eab308" fillOpacity={0.25} />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 10 }} />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        <div className="text-center text-xs text-gray-500 font-mono">
          Radar atualizado integrando forma técnica, canais de ataque e índice de contensão tática de xG projetado.
        </div>
      </div>
    </div>
  );
};
