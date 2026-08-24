import React from 'react';
import { SystemState } from '../types';

interface StatsCardsProps {
  state: SystemState;
  isSyncing: boolean;
}

export const StatsCards: React.FC<StatsCardsProps> = ({ state, isSyncing }) => {
  const aguardando = state.pessoas.filter(p => p.status === 'Aguardando').length;
  const ativos = state.ags.filter(a => ['Agendado', 'Confirmado', 'Pendente'].includes(a.status)).length;
  const realizados = state.ags.filter(a => a.status === 'Realizado').length;
  const livres = state.slots.filter(s => s.status === 'Livre').length;

  const proximos = [...state.ags.filter(a => ['Agendado', 'Confirmado', 'Pendente'].includes(a.status))]
    .sort((a, b) => (a.data + ' ' + a.ini).localeCompare(b.data + ' ' + b.ini));
  const prox = proximos[0];
  const proxPessoa = prox ? state.pessoas.find(p => p.id === prox.pessoa_id) : null;

  const lastSyncFormatted = state.meta.lastSync
    ? new Date(state.meta.lastSync).toLocaleTimeString('pt-BR')
    : 'Aguardando...';

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
      {/* Card Fila */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
        <div>
          <div className="text-slate-400 text-xs font-bold uppercase mb-1 tracking-wider">Em Espera</div>
          <div className="text-3xl font-bold text-slate-800">{aguardando}</div>
        </div>
        <div className="text-[11px] text-orange-500 font-medium mt-1.5 flex items-center gap-1">
          <span>⏳</span>
          <span>Aguardando triagem</span>
        </div>
      </div>

      {/* Card Ativos */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
        <div>
          <div className="text-slate-400 text-xs font-bold uppercase mb-1 tracking-wider">Agendados</div>
          <div className="text-3xl font-bold text-slate-800">{ativos}</div>
        </div>
        <div className="text-[11px] text-blue-500 font-medium mt-1.5 flex items-center gap-1">
          <span>📅</span>
          <span>Consultas ativas</span>
        </div>
      </div>

      {/* Card Realizados */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
        <div>
          <div className="text-slate-400 text-xs font-bold uppercase mb-1 tracking-wider">Concluídos</div>
          <div className="text-3xl font-bold text-slate-800">{realizados}</div>
        </div>
        <div className="text-[11px] text-green-500 font-medium mt-1.5 flex items-center gap-1">
          <span>✅</span>
          <span>Atendimentos feitos</span>
        </div>
      </div>

      {/* Card Próximo Atendimento */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
        <div>
          <div className="text-slate-400 text-xs font-bold uppercase mb-1 tracking-wider">Próximo Horário</div>
          <div className="text-sm font-bold text-slate-800 truncate mt-1">
            {proxPessoa ? proxPessoa.nome : 'Nenhum agendado'}
          </div>
        </div>
        <div className="text-[11px] text-slate-500 font-medium mt-1.5 truncate">
          {prox ? `📅 ${prox.data} às ${prox.ini}` : 'Sem horários ativos'}
        </div>
      </div>

      {/* Card Vagas Livres */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
        <div>
          <div className="text-slate-400 text-xs font-bold uppercase mb-1 tracking-wider">Vagas Livres</div>
          <div className="text-3xl font-bold text-slate-800">{livres}</div>
        </div>
        <div className="text-[11px] text-indigo-500 font-medium mt-1.5 flex items-center gap-1">
          <span>⏰</span>
          <span>Slots disponíveis</span>
        </div>
      </div>

      {/* Card Sincronização */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
        <div>
          <div className="text-slate-400 text-xs font-bold uppercase mb-1 tracking-wider">Sincronização</div>
          <div className="text-sm font-bold text-slate-800 mt-1 flex items-center gap-1.5">
            {isSyncing ? (
              <span className="text-amber-600 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping"></span>
                SINCRONIZANDO
              </span>
            ) : state.meta.syncStatus === 'ERRO' ? (
              <span className="text-rose-600 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                ERRO
              </span>
            ) : (
              <span className="text-green-600 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-green-500"></span>
                ONLINE
              </span>
            )}
          </div>
        </div>
        <div className="text-[11px] text-slate-400 font-medium mt-1.5 truncate">
          Último: {lastSyncFormatted}
        </div>
      </div>
    </div>
  );
};

