/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { User as UserIcon, LogIn, UserPlus, HelpCircle, LogOut, CheckCircle2 } from 'lucide-react';
import { User } from '../types';

interface Props {
  user: User | null;
  onLogin: (u: User, token: string) => void;
  onLogout: () => void;
  token: string | null;
}

export const LoginAuthModal: React.FC<Props> = ({ user, onLogin, onLogout, token }) => {
  const [mode, setMode] = useState<'login' | 'register' | 'recover'>('login');
  
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setFeedback(null);

    try {
      if (mode === 'login') {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ usernameOrEmail: username || email, password })
        });
        const data = await res.json();
        if (data.success) {
          onLogin(data.user, data.token);
          setFeedback('Login realizado com sucesso! Sessão ativa.');
        } else {
          setFeedback(`Erro: ${data.message}`);
        }
      } else if (mode === 'register') {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, email, password })
        });
        const data = await res.json();
        if (data.success) {
          onLogin(data.user, data.token);
          setFeedback('Cadastro realizado com sucesso! Seja bem-vindo.');
        } else {
          setFeedback(`Erro: ${data.message}`);
        }
      } else {
        // recover
        const res = await fetch('/api/auth/recover', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email })
        });
        const data = await res.json();
        if (data.success) {
          setFeedback('Enviado! Instruções de redefinição seguiram para a sua caixa de entrada.');
        } else {
          setFeedback(`Erro: ${data.message}`);
        }
      }
    } catch (err: any) {
      setFeedback(`Erro de rede: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  if (user) {
    return (
      <div className="p-6 bg-[#16222F] border border-gray-800 rounded-2xl shadow-xl flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-black uppercase text-base font-mono">
            {user.username.substring(0, 1)}
          </div>
          <div>
            <div className="text-sm font-bold text-white flex items-center gap-1.5">
              <span>{user.username}</span>
              <span className="text-[9px] font-mono font-bold bg-emerald-500/20 text-emerald-400 px-1.5 py-0.5 rounded-full uppercase">
                Membro FIFA
              </span>
            </div>
            <div className="text-xs text-gray-500 font-mono truncate max-w-[180px]">{user.email}</div>
          </div>
        </div>

        <button
          onClick={onLogout}
          className="p-2 bg-[#0E1721] hover:bg-red-500/10 hover:text-red-400 text-gray-500 border border-gray-800 rounded-xl transition flex items-center gap-2 text-xs font-mono"
        >
          <LogOut className="h-4 w-4" />
          Sair
        </button>
      </div>
    );
  }

  return (
    <div className="p-6 bg-[#16222F] border border-gray-800 rounded-2xl shadow-xl space-y-4">
      {/* Header Tabs */}
      <div className="flex items-center justify-around border-b border-gray-800/80 pb-2">
        <button
          onClick={() => { setMode('login'); setFeedback(null); }}
          className={`pb-2 text-xs font-mono font-bold uppercase transition ${
            mode === 'login' ? 'text-emerald-400 border-b-2 border-emerald-500' : 'text-gray-500 hover:text-gray-300'
          }`}
        >
          Login
        </button>
        <button
          onClick={() => { setMode('register'); setFeedback(null); }}
          className={`pb-2 text-xs font-mono font-bold uppercase transition ${
            mode === 'register' ? 'text-emerald-400 border-b-2 border-emerald-500' : 'text-gray-500 hover:text-gray-300'
          }`}
        >
          Cadastrar
        </button>
        <button
          onClick={() => { setMode('recover'); setFeedback(null); }}
          className={`pb-2 text-xs font-mono font-bold uppercase transition ${
            mode === 'recover' ? 'text-emerald-400 border-b-2 border-emerald-500' : 'text-gray-500 hover:text-gray-300'
          }`}
        >
          Recuperar
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3 pt-2">
        {mode === 'register' && (
          <div>
            <label className="text-[10px] font-mono text-gray-400 block mb-1">Username Único</label>
            <input
              type="text"
              required
              placeholder="ex: artilhador26"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-[#0E1721] border border-gray-800 rounded-xl px-3 py-2 text-xs text-white placeholder-gray-600 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        )}

        {(mode === 'register' || mode === 'recover') && (
          <div>
            <label className="text-[10px] font-mono text-gray-400 block mb-1">Endereço de E-mail</label>
            <input
              type="email"
              required
              placeholder="ex: artilhador@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-[#0E1721] border border-gray-800 rounded-xl px-3 py-2 text-xs text-white placeholder-gray-600 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        )}

        {mode === 'login' && (
          <div>
            <label className="text-[10px] font-mono text-gray-400 block mb-1">Username ou E-mail</label>
            <input
              type="text"
              required
              placeholder="ex: hayzodevelop@gmail.com"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-[#0E1721] border border-gray-800 rounded-xl px-3 py-2 text-xs text-white placeholder-gray-600 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        )}

        {mode !== 'recover' && (
          <div>
            <label className="text-[10px] font-mono text-gray-400 block mb-1">Senha Secreta</label>
            <input
              type="password"
              required
              placeholder="••••••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-[#0E1721] border border-gray-800 rounded-xl px-3 py-2 text-xs text-white placeholder-gray-600 focus:border-emerald-500 focus:outline-none"
            />
          </div>
        )}

        {feedback && (
          <div className="p-2.5 bg-[#0E1721] border border-gray-800/80 rounded-xl text-[10px] font-mono text-gray-300 leading-normal flex items-start gap-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
            <span>{feedback}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 text-white font-mono text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-950 disabled:opacity-50"
        >
          {mode === 'login' ? (
            <>
              <LogIn className="h-3.5 w-3.5" />
              Entrar na Conta
            </>
          ) : mode === 'register' ? (
            <>
              <UserPlus className="h-3.5 w-3.5" />
              Registrar Predictor
            </>
          ) : (
            <>
              <HelpCircle className="h-3.5 w-3.5" />
              Solicitar Redefinição
            </>
          )}
        </button>
      </form>
    </div>
  );
};
