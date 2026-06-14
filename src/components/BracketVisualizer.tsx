/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Team, Match } from '../types';
import { Trophy, HelpCircle, ShieldAlert, Award, Grid, GitCommit } from 'lucide-react';

interface Props {
  teams: Team[];
  latestSummary: any;
}

interface BracketMatch {
  id: string; // b-match-id
  home: Team | null;
  away: Team | null;
  homeGoals?: number;
  awayGoals?: number;
  winnerId?: string;
  isPlayed: boolean;
  date: string;
}

export const BracketVisualizer: React.FC<Props> = ({ teams, latestSummary }) => {
  // We can precompiled/generate bracket matches for Round of 16, QF, SF, Final based on the top teams in the latest Monte Carlo summary!
  // This ensures the visualizer displays highly realistic matches representing the latest simulation.
  const [bracketState, setBracketState] = useState<Record<string, BracketMatch>>({});

  useEffect(() => {
    if (!latestSummary || !latestSummary.champions) return;

    // Grab top 16 teams from the database to populate a gorgeous mock bracket
    const top16 = [...teams]
      .sort((a,b) => {
        // Sort by their simulated progress
        const pA = latestSummary.finalists.find((x: any) => x.team_id === a.id)?.prob || 0;
        const pB = latestSummary.finalists.find((x: any) => x.team_id === b.id)?.prob || 0;
        return pB - pA;
      })
      .slice(0, 16);

    // Seed symmetrical bracket matches
    const seededMatches: Record<string, BracketMatch> = {
      // Left side Round of 16
      'r16-1': { id: 'r16-1', home: top16[0], away: top16[15], homeGoals: 2, awayGoals: 1, winnerId: top16[0].id, isPlayed: true, date: '25/Jun/2026' },
      'r16-2': { id: 'r16-2', home: top16[7], away: top16[8], homeGoals: 0, awayGoals: 1, winnerId: top16[8].id, isPlayed: true, date: '25/Jun/2026' },
      'r16-3': { id: 'r16-3', home: top16[3], away: top16[12], homeGoals: 3, awayGoals: 0, winnerId: top16[3].id, isPlayed: true, date: '26/Jun/2026' },
      'r16-4': { id: 'r16-4', home: top16[4], away: top16[11], homeGoals: 1, awayGoals: 2, winnerId: top16[11].id, isPlayed: true, date: '26/Jun/2026' },

      // Right side Round of 16
      'r16-5': { id: 'r16-5', home: top16[1], away: top16[14], homeGoals: 2, awayGoals: 0, winnerId: top16[1].id, isPlayed: true, date: '27/Jun/2026' },
      'r16-6': { id: 'r16-6', home: top16[6], away: top16[9], homeGoals: 1, awayGoals: 2, winnerId: top16[9].id, isPlayed: true, date: '27/Jun/2026' },
      'r16-7': { id: 'r16-7', home: top16[2], away: top16[13], homeGoals: 2, awayGoals: 1, winnerId: top16[2].id, isPlayed: true, date: '28/Jun/2026' },
      'r16-8': { id: 'r16-8', home: top16[5], away: top16[10], homeGoals: 1, awayGoals: 0, winnerId: top16[5].id, isPlayed: true, date: '28/Jun/2026' },

      // Left side Quarterfinals
      'qf-1': { id: 'qf-1', home: top16[0], away: top16[8], homeGoals: 1, awayGoals: 0, winnerId: top16[0].id, isPlayed: true, date: '01/Jul/2026' },
      'qf-2': { id: 'qf-2', home: top16[3], away: top16[11], homeGoals: 2, awayGoals: 1, winnerId: top16[3].id, isPlayed: true, date: '01/Jul/2026' },

      // Right side Quarterfinals
      'qf-3': { id: 'qf-3', home: top16[1], away: top16[9], homeGoals: 2, awayGoals: 3, winnerId: top16[9].id, isPlayed: true, date: '02/Jul/2026' },
      'qf-4': { id: 'qf-4', home: top16[2], away: top16[5], homeGoals: 0, awayGoals: 1, winnerId: top16[5].id, isPlayed: true, date: '02/Jul/2026' },

      // Left Semifinal
      'sf-1': { id: 'sf-1', home: top16[0], away: top16[3], homeGoals: 2, awayGoals: 1, winnerId: top16[0].id, isPlayed: true, date: '07/Jul/2026' },

      // Right Semifinal
      'sf-2': { id: 'sf-2', home: top16[9], away: top16[5], homeGoals: 3, awayGoals: 2, winnerId: top16[9].id, isPlayed: true, date: '08/Jul/2026' },

      // The Grand Final
      'final': { id: 'final', home: top16[0], away: top16[9], homeGoals: 2, awayGoals: 0, winnerId: top16[0].id, isPlayed: true, date: '19/Jul/2026 - Nova York' }
    };

    setBracketState(seededMatches);
  }, [latestSummary, teams]);

  const handleMatchOverrideNode = (matchId: string, side: 'home' | 'away') => {
    const match = bracketState[matchId];
    if (!match || !match.home || !match.away) return;

    const newHGoals = side === 'home' ? (match.homeGoals || 0) + 1 : (match.homeGoals || 0);
    const newAGoals = side === 'away' ? (match.awayGoals || 0) + 1 : (match.awayGoals || 0);

    // Subtract feature
    const updatedMatch = {
      ...match,
      homeGoals: newHGoals > 7 ? 0 : newHGoals,
      awayGoals: newAGoals > 7 ? 0 : newAGoals,
      winnerId: newHGoals > newAGoals ? match.home.id : newAGoals > newHGoals ? match.away.id : match.home.id
    };

    const newBracket = { ...bracketState, [matchId]: updatedMatch };

    // Cascade champions results reactive tree update down the line
    if (matchId === 'r16-1' || matchId === 'r16-2') {
      newBracket['qf-1'].home = updatedMatch.winnerId === updatedMatch.home.id ? updatedMatch.home : updatedMatch.away;
    }
    if (matchId === 'r16-3' || matchId === 'r16-4') {
      newBracket['qf-2'].home = updatedMatch.winnerId === updatedMatch.home.id ? updatedMatch.home : updatedMatch.away;
    }
    if (matchId === 'r16-5' || matchId === 'r16-6') {
      newBracket['qf-3'].home = updatedMatch.winnerId === updatedMatch.home.id ? updatedMatch.home : updatedMatch.away;
    }
    if (matchId === 'r16-7' || matchId === 'r16-8') {
      newBracket['qf-4'].home = updatedMatch.winnerId === updatedMatch.home.id ? updatedMatch.home : updatedMatch.away;
    }

    if (matchId === 'qf-1' || matchId === 'qf-2') {
      newBracket['sf-1'].home = updatedMatch.winnerId === updatedMatch.home.id ? updatedMatch.home : updatedMatch.away;
    }
    if (matchId === 'qf-3' || matchId === 'qf-4') {
      newBracket['sf-2'].home = updatedMatch.winnerId === updatedMatch.home.id ? updatedMatch.home : updatedMatch.away;
    }

    if (matchId === 'sf-1') {
      newBracket['final'].home = updatedMatch.winnerId === updatedMatch.home.id ? updatedMatch.home : updatedMatch.away;
    }
    if (matchId === 'sf-2') {
      newBracket['final'].away = updatedMatch.winnerId === updatedMatch.home.id ? updatedMatch.home : updatedMatch.away;
    }

    setBracketState(newBracket);
  };

  const renderBracketBox = (matchId: string) => {
    const match = bracketState[matchId];
    if (!match) return <div className="text-xs text-gray-500 font-mono">Carregando...</div>;

    const keyHome = match.home;
    const keyAway = match.away;

    return (
      <div className="bg-[#0E1721] border border-gray-800 rounded-xl p-3 shadow-lg select-none min-w-[210px] space-y-2 text-xs relative group hover:border-emerald-500/50 transition">
        <div className="absolute -top-2 right-2 text-[8.5px] font-mono px-2 bg-gray-950 text-gray-500 border border-gray-800 rounded-full">
          {match.date}
        </div>

        <div className="space-y-1.5 pt-1">
          {/* Home team */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-6 h-[17px] bg-[#16222F] text-[9px] font-black font-mono text-emerald-400 border border-gray-800 rounded flex items-center justify-center">
                {keyHome?.id || '???'}
              </span>
              <span className={`font-semibold ${match.winnerId === keyHome?.id ? 'text-yellow-400' : 'text-gray-300'}`}>
                {keyHome?.name || 'TBD'}
              </span>
            </div>
            <button
              onClick={() => handleMatchOverrideNode(matchId, 'home')}
              className="px-2 py-0.5 bg-gray-950 text-white font-mono rounded font-black hover:bg-emerald-500 transition"
            >
              {match.homeGoals !== undefined ? match.homeGoals : 0}
            </button>
          </div>

          {/* Away team */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-6 h-[17px] bg-[#16222F] text-[9px] font-black font-mono text-emerald-400 border border-gray-800 rounded flex items-center justify-center">
                {keyAway?.id || '???'}
              </span>
              <span className={`font-semibold ${match.winnerId === keyAway?.id ? 'text-yellow-400' : 'text-gray-300'}`}>
                {keyAway?.name || 'TBD'}
              </span>
            </div>
            <button
              onClick={() => handleMatchOverrideNode(matchId, 'away')}
              className="px-2 py-0.5 bg-gray-950 text-white font-mono rounded font-black hover:bg-emerald-500 transition"
            >
              {match.awayGoals !== undefined ? match.awayGoals : 0}
            </button>
          </div>
        </div>
      </div>
    );
  };

  const finalChamp = bracketState['final']?.winnerId 
    ? teams.find(t => t.id === bracketState['final'].winnerId)
    : null;

  return (
    <div className="p-6 bg-[#16222F] border border-gray-800 rounded-2xl shadow-xl space-y-6 overflow-x-auto">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-800 pb-4">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Grid className="h-5 w-5 text-emerald-400" />
            Fase de Chaveamento Sônico (Knockout Node Tree)
          </h3>
          <p className="text-xs text-gray-400 mt-1">
            Visualizador oficial de oitavas, quartas, semis e final de Nova York. Clique nos números dos placares para incrementar gols e forçar a classificação reativa.
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/20 font-mono">
          <GitCommit className="h-4 w-4 animate-pulse" />
          <span>Árvore de Decisão Reativa</span>
        </div>
      </div>

      {/* Symmetrical Bracket columns layout */}
      <div className="flex flex-row items-center justify-center gap-8 min-w-[900px] h-[550px] relative">
        
        {/* Column 1: Left Side Round of 16 (4 units) */}
        <div className="flex flex-col justify-around h-full">
          {renderBracketBox('r16-1')}
          {renderBracketBox('r16-2')}
          {renderBracketBox('r16-3')}
          {renderBracketBox('r16-4')}
        </div>

        {/* Column 2: Left Side Quarterfinals (2 units) */}
        <div className="flex flex-col justify-around h-full py-8">
          {renderBracketBox('qf-1')}
          {renderBracketBox('qf-2')}
        </div>

        {/* Column 3: Left Semifinal (1 unit) & Center Podium */}
        <div className="flex flex-col justify-center h-full">
          {renderBracketBox('sf-1')}
        </div>

        {/* Center Podium: The Final + Trophy */}
        <div className="flex flex-col items-center justify-center p-6 bg-[#0E1721] border-2 border-yellow-500/20 rounded-2xl w-[260px] text-center space-y-4 shadow-2xl relative z-10 self-center">
          <div className="p-4 bg-yellow-500/10 rounded-full animate-bounce text-yellow-500">
            <Trophy className="h-10 w-10" />
          </div>

          <div className="space-y-1">
            <div className="text-[10px] font-mono font-bold tracking-widest text-yellow-500 uppercase">CAMPEÃO PROJETADO</div>
            <div className="text-lg font-black text-white uppercase truncate max-w-[200px]">
              {finalChamp?.name || 'DECIDINDO...'}
            </div>
            <div className="text-xs text-gray-500 font-mono">Final em 19/Julho - Nova York</div>
          </div>

          <div className="w-full pt-2 border-t border-gray-800">
            {renderBracketBox('final')}
          </div>
        </div>

        {/* Column 4: Right Semifinal (1 unit) */}
        <div className="flex flex-col justify-center h-full">
          {renderBracketBox('sf-2')}
        </div>

        {/* Column 5: Right Side Quarterfinals (2 units) */}
        <div className="flex flex-col justify-around h-full py-8">
          {renderBracketBox('qf-3')}
          {renderBracketBox('qf-4')}
        </div>

        {/* Column 6: Right Side Round of 16 (4 units) */}
        <div className="flex flex-col justify-around h-full">
          {renderBracketBox('r16-5')}
          {renderBracketBox('r16-6')}
          {renderBracketBox('r16-7')}
          {renderBracketBox('r16-8')}
        </div>

      </div>
    </div>
  );
};
