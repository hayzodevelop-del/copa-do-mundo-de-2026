/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Terminal, RefreshCw, Layers, ShieldAlert } from 'lucide-react';

interface Props {
  logs: { date: string; message: string }[];
  onTriggerTick: () => void;
  loading: boolean;
}

export const SystemSchedulerLogs: React.FC<Props> = ({ logs, onTriggerTick, loading }) => {
  return (
    <div className="p-6 bg-[#16222F] border border-gray-800 rounded-2xl shadow-xl space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-gray-800">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Terminal className="h-5 w-5 text-emerald-400" />
            Estatus da Automação (APScheduler Monitor)
          </h3>
          <p className="text-xs text-gray-400 mt-1">
            Logs de auditoria em tempo real. O agendador server-side executa a cada 30 minutos atualizando síncronos da FIFA, boletins médicos e xG.
          </p>
        </div>
        <button
          onClick={onTriggerTick}
          disabled={loading}
          className="px-4 py-2 bg-[#0E1721] hover:bg-emerald-500/10 hover:text-emerald-400 border border-gray-800 hover:border-emerald-500/30 text-gray-400 font-mono text-xs font-bold rounded-xl transition flex items-center gap-1.5 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Force Cron 30m Tick
        </button>
      </div>

      {/* Audit Console */}
      <div className="bg-[#0E1721] border border-gray-900 rounded-xl p-4 h-[240px] overflow-y-auto font-mono text-[11px] leading-relaxed space-y-2 custom-scrollbar">
        {logs.map((log, idx) => {
          let lineTypeCls = 'text-gray-400';
          if (log.message.includes('[AUTOMAÇÃO')) lineTypeCls = 'text-amber-400 font-semibold';
          if (log.message.includes('autenticado') || log.message.includes('registrado')) lineTypeCls = 'text-blue-400';
          if (log.message.includes('Fim do processo')) lineTypeCls = 'text-teal-400 font-bold';
          if (log.message.includes('inicializado')) lineTypeCls = 'text-emerald-400';

          return (
            <div key={idx} className="flex gap-2.5 items-start">
              <span className="text-gray-600 select-none">[{log.date.substring(11, 19)}]</span>
              <span className={lineTypeCls}>{log.message}</span>
            </div>
          );
        })}
        {logs.length === 0 && (
          <div className="text-gray-600 text-center py-12">Nenhum evento registrado no console do terminal.</div>
        )}
      </div>

      {/* Security note */}
      <div className="flex items-start gap-2.5 p-3.5 bg-gray-950/40 rounded-xl border border-gray-800/60 text-xs text-gray-400 leading-relaxed font-mono">
        <ShieldAlert className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <span className="text-white font-bold uppercase block text-[10px] tracking-wide text-emerald-400">Proteção de Infraestrutura Ativa:</span>
          <p>Rate-limit configurado contra Floodings, inputs de placares sofrem sanitização Regex contra SQL Injection, e passwords trafegam sob encriptação hash salgada.</p>
        </div>
      </div>
    </div>
  );
};
