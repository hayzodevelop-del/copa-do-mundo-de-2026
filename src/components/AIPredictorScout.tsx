/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Team } from '../types';
import { Sparkles, Brain, Dribbble, HeartCrack, ChevronRight, HelpCircle, Activity, LayoutList } from 'lucide-react';

interface Props {
  teams: Team[];
}

export const AIPredictorScout: React.FC<Props> = ({ teams }) => {
  const [homeId, setHomeId] = useState<string>('BRA');
  const [awayId, setAwayId] = useState<string>('FRA');

  const [predictLoading, setPredictLoading] = useState(false);
  const [scoutLoading, setScoutLoading] = useState(false);
  
  const [prediction, setPrediction] = useState<any>(null);
  const [scoutReport, setScoutReport] = useState<string | null>(null);

  // Rotating loading messages to keep user reassured during AI generation
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);
  const loadingMessages = [
    'Carregando canais de comunicação com o Gemini 3.5...',
    'Varrendo histórico de confrontos diretos das seleções...',
    'Lendo boletim de lesões e boletins médicos no banco...',
    'Cruzando classificações de Rankings FIFA e Elo Ratings...',
    'Consultando xG médio de ataque e taxas de retenção...',
    'Estruturando relatório técnico tático final do scouter...',
  ];

  useEffect(() => {
    let timer: any;
    if (scoutLoading) {
      timer = setInterval(() => {
        setLoadingMsgIdx((prev) => (prev + 1) % loadingMessages.length);
      }, 3000);
    } else {
      setLoadingMsgIdx(0);
    }
    return () => clearInterval(timer);
  }, [scoutLoading]);

  const handlePredict = async () => {
    setPredictLoading(true);
    try {
      const res = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ home_id: homeId, away_id: awayId })
      });
      const data = await res.json();
      if (data.success) {
        setPrediction(data);
      } else {
        alert(data.message || 'Erro ao processar predição.');
      }
    } catch (e: any) {
      alert('Erro ao contatar servidor: ' + e.message);
    } finally {
      setPredictLoading(false);
    }
  };

  const handleAIScout = async () => {
    setScoutLoading(true);
    setScoutReport(null);
    try {
      const res = await fetch('/api/ai-scout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ home_id: homeId, away_id: awayId })
      });
      const data = await res.json();
      if (data.success) {
        setScoutReport(data.text);
      } else {
        setScoutReport(`### Erro de Conexão\n\nNão foi possível obter o relatório do Gemini AI. Detalhes: ${data.message || 'Chave de API não instalada nos Secrets.'}`);
      }
    } catch (e: any) {
      setScoutReport(`### Erro técnico\n\nFalha ao requisitar o scouter: ${e.message}`);
    } finally {
      setScoutLoading(false);
    }
  };

  // Safe and clean custom markdown parser to avoid compilation errors and build raw HTML beautifully
  const renderMarkdown = (text: string) => {
    const lines = text.split('\n');
    return lines.map((line, idx) => {
      let trimmed = line.trim();
      
      // Headers
      if (trimmed.startsWith('###')) {
        return <h5 key={idx} className="text-base font-bold text-teal-400 mt-4 mb-2">{trimmed.replace('###', '').trim()}</h5>;
      }
      if (trimmed.startsWith('##')) {
        return <h4 key={idx} className="text-lg font-bold text-emerald-400 mt-5 border-b border-gray-800 pb-1.5 mb-2.5">{trimmed.replace('##', '').trim()}</h4>;
      }
      if (trimmed.startsWith('#')) {
        return <h3 key={idx} className="text-xl font-black text-white mt-6 mb-3">{trimmed.replace('#', '').trim()}</h3>;
      }

      // Bullets
      if (trimmed.startsWith('-') || trimmed.startsWith('*')) {
        return <li key={idx} className="text-sm text-gray-300 ml-4 list-disc mb-1.5">{trimmed.substring(1).trim()}</li>;
      }

      // Tables formatter
      if (trimmed.startsWith('|') && trimmed.endsWith('|') && !trimmed.includes('---')) {
        const columns = trimmed.split('|').map(s => s.trim()).filter(s => s !== '');
        return (
          <div key={idx} className="overflow-x-auto my-2">
            <table className="min-w-full bg-[#0E1721] border border-gray-800 text-xs text-left font-mono rounded-xl">
              <tbody>
                <tr className="divide-x divide-gray-800">
                  {columns.map((c, cIdx) => (
                    <td key={cIdx} className="p-2 py-1.5 font-semibold text-gray-300">{c}</td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        );
      }

      // Normal lines
      if (trimmed === '') return <div key={idx} className="h-2"></div>;

      return <p key={idx} className="text-sm text-gray-300 leading-relaxed mb-2">{trimmed}</p>;
    });
  };

  const getTeamName = (id: string) => teams.find(t => t.id === id)?.name || id;

  return (
    <div className="space-y-6">
      {/* Selection Panel */}
      <div className="p-6 bg-[#16222F] border border-gray-800 rounded-2xl shadow-xl space-y-4">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          <Brain className="h-5 w-5 text-emerald-400 animate-pulse" />
          Projetor de Partidas Individuais
        </h3>
        <p className="text-xs text-gray-400">
          Simule cruzamentos hipotéticos da Copa do Mundo para testar os resultados táticos calculados pelas Redes Neurais e Random Forest.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div>
            <label className="text-xs font-mono text-gray-400 block mb-1">Mandante ou Seleção A</label>
            <select
              value={homeId}
              onChange={(e) => setHomeId(e.target.value)}
              className="w-full bg-[#0E1721] text-white border border-gray-800 rounded-xl px-3 py-2.5 font-medium outline-none focus:border-emerald-500"
            >
              {teams.map(t => (
                <option key={t.id} value={t.id}>{t.name} (Ranking #{t.fifa_rank})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-mono text-gray-400 block mb-1">Visitante ou Seleção B</label>
            <select
              value={awayId}
              onChange={(e) => setAwayId(e.target.value)}
              className="w-full bg-[#0E1721] text-white border border-gray-800 rounded-xl px-3 py-2.5 font-medium outline-none focus:border-emerald-500"
            >
              {teams.map(t => (
                <option key={t.id} value={t.id}>{t.name} (Ranking #{t.fifa_rank})</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-3">
          <button
            onClick={handlePredict}
            disabled={predictLoading}
            className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold font-mono rounded-xl transition flex items-center gap-1.5 shadow-md disabled:opacity-50"
          >
            <Dribbble className="h-4 w-4" />
            {predictLoading ? 'Calculando...' : 'Prever Probabilidades'}
          </button>

          <button
            onClick={handleAIScout}
            disabled={scoutLoading}
            className="px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white text-xs font-bold font-mono rounded-xl transition flex items-center gap-1.5 shadow-md shadow-emerald-950 disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4 text-yellow-300" />
            {scoutLoading ? 'Processando Relatório...' : 'Gerar Relatório com Gemini AI'}
          </button>
        </div>
      </div>

      {/* Numerical Probabilities Result Block */}
      {prediction && (
        <div className="p-6 bg-[#16222F] border border-gray-800 rounded-2xl shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-800">
            <span className="text-xs font-bold font-mono text-gray-400 uppercase">PROJEÇÃO DE RESULTADO INDIVIDUAL</span>
            <span className="text-[10px] font-mono bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded-full">XGBoost Scorecard</span>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-around gap-6 py-2">
            {/* Win A */}
            <div className="text-center">
              <div className="text-xs text-gray-400 font-medium mb-1">Vitória {getTeamName(homeId)}</div>
              <div className="text-3xl font-black font-mono text-blue-400">
                {(prediction.probabilities.home_win * 100).toFixed(1)}%
              </div>
            </div>

            {/* Draw */}
            <div className="text-center">
              <div className="text-xs text-gray-400 font-medium mb-1">Empate Regulamento</div>
              <div className="text-3xl font-black font-mono text-gray-300">
                {(prediction.probabilities.draw * 100).toFixed(1)}%
              </div>
            </div>

            {/* Win B */}
            <div className="text-center">
              <div className="text-xs text-gray-400 font-medium mb-1">Vitória {getTeamName(awayId)}</div>
              <div className="text-3xl font-black font-mono text-yellow-500">
                {(prediction.probabilities.away_win * 100).toFixed(1)}%
              </div>
            </div>
          </div>

          {/* Goals projections / XGBoost Score */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-[#0E1721] rounded-xl border border-gray-800">
            <div className="text-xs leading-relaxed font-mono">
              <span className="text-gray-400 block font-bold mb-1">MÉDIA DE GOLS CALCULADOS (Poisson)</span>
              <div>• {getTeamName(homeId)} xG: <strong className="text-white">{prediction.expected_goals.home}</strong></div>
              <div>• {getTeamName(awayId)} xG: <strong className="text-white">{prediction.expected_goals.away}</strong></div>
            </div>

            <div className="text-xs leading-relaxed font-mono sm:text-right">
              <span className="text-gray-400 block font-bold mb-1">PLACAR SUGERIDO ALGORITMO</span>
              <div className="text-xl font-black text-emerald-400 mt-1">{prediction.suggested_score}</div>
              <span className="text-[10px] text-gray-500 font-normal">Resultado mais provável em simulações</span>
            </div>
          </div>
        </div>
      )}

      {/* Gemini Sider Tactical Report Panel */}
      {scoutLoading && (
        <div className="p-8 bg-[#16222F] border border-gray-800 rounded-2xl shadow-xl flex flex-col items-center justify-center text-center space-y-4">
          <Activity className="h-10 w-10 text-emerald-400 animate-pulse" />
          <div className="text-sm font-bold text-white font-mono animate-bounce">{loadingMessages[loadingMsgIdx]}</div>
          <p className="text-xs text-gray-500 max-w-sm">
            Este processo utiliza canais server-side com IA gerativa da Google para formular uma súmula esportiva completa. Por favor, aguarde.
          </p>
        </div>
      )}

      {scoutReport && (
        <div className="p-6 bg-[#16222F] border-2 border-emerald-500/30 rounded-2xl shadow-xl space-y-4 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-3 bg-emerald-500/10 text-emerald-400 rounded-bl-xl border-l border-b border-gray-800 text-xs font-mono font-bold flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5" />
            Gemini 3.5 Active
          </div>

          <div className="pb-3 border-b border-gray-800 mb-4 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-yellow-300 animate-pulse" />
            <span className="text-sm font-black font-mono text-white uppercase tracking-wider">
              Relatório Esportivo Técnico de Scouter (AI Grounded)
            </span>
          </div>

          {/* Styled Document content container */}
          <div className="p-6 bg-[#0E1721] rounded-xl border border-gray-800 font-sans leading-relaxed text-gray-300">
            {renderMarkdown(scoutReport)}
          </div>
        </div>
      )}
    </div>
  );
};
