import React from 'react';
import { SystemState, Person, TabKey } from '../types';
import { ArrowRight, Clock, AlertCircle, RefreshCw } from 'lucide-react';
import { SHEET_ID } from '../utils/dataProcessing';

interface DashboardViewProps {
  state: SystemState;
  onSelectTab: (tab: TabKey) => void;
  onViewPerson: (person: Person) => void;
  onOpenManualSchedule: (person: Person) => void;
  onConcluirAtendimento: (agId: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  onSelectTab,
  onViewPerson,
  onOpenManualSchedule,
  onConcluirAtendimento
}) => {
  // Ordenação da fila de espera
  const pesoPrio = { 'Urgente': 1, 'Alta': 2, 'Normal': 3 };
  const filaPrioritaria = [...state.pessoas.filter(p => p.status === 'Aguardando')].sort((a, b) => {
    const pa = pesoPrio[a.prio] || 99;
    const pb = pesoPrio[b.prio] || 99;
    if (pa !== pb) return pa - pb;
    return (a.triagem || '').localeCompare(b.triagem || '');
  }).slice(0, 6);

  // Slots para o widget de Disponibilidade Hoje
  const slotsHoje = [...state.slots]
    .sort((a, b) => (a.data + ' ' + a.ini).localeCompare(b.data + ' ' + b.ini))
    .slice(0, 5);

  const getAreaBadgeColor = (area?: string) => {
    const a = (area || '').toLowerCase();
    if (a.includes('famíl') || a.includes('famil')) return 'bg-purple-100 text-purple-700';
    if (a.includes('trabalh')) return 'bg-green-100 text-green-700';
    if (a.includes('penal') || a.includes('crim')) return 'bg-rose-100 text-rose-700';
    if (a.includes('previd')) return 'bg-amber-100 text-amber-800';
    return 'bg-blue-100 text-blue-700';
  };

  const getPriorityDisplay = (prio?: string) => {
    if (prio === 'Urgente') return <span className="text-red-600 font-bold">!!! Urgente</span>;
    if (prio === 'Alta') return <span className="text-orange-500 font-bold">Alta</span>;
    return <span className="text-slate-400 font-medium">Normal</span>;
  };

  const sheetShortId = SHEET_ID ? SHEET_ID.slice(0, 16) + '...' : '1IniZceCQrkM5lRE...';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      {/* Coluna 1 a 3: Fila de Espera Prioritária */}
      <div className="lg:col-span-3 space-y-6 flex flex-col">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
            <div className="flex items-center gap-2.5">
              <h3 className="font-bold text-slate-800 text-sm">Fila de Espera Prioritária</h3>
              <span className="text-[11px] px-2 py-0.5 rounded-full font-bold bg-amber-100 text-amber-800">
                {state.pessoas.filter(p => p.status === 'Aguardando').length} aguardando
              </span>
            </div>
            <button
              onClick={() => onSelectTab('fila')}
              className="text-xs text-blue-600 font-medium hover:underline flex items-center gap-1 cursor-pointer"
            >
              Ver todos registros <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 text-[10px] uppercase text-slate-500 font-bold border-b border-slate-100">
                <tr>
                  <th className="px-6 py-3">Nome Completo</th>
                  <th className="px-6 py-3">Área Jurídica</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Prioridade</th>
                  <th className="px-6 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="text-xs divide-y divide-slate-100">
                {filaPrioritaria.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400 text-xs">
                      <AlertCircle className="w-6 h-6 text-slate-300 mx-auto mb-2" />
                      Nenhuma pessoa aguardando na fila. Sincronize para buscar novas respostas.
                    </td>
                  </tr>
                ) : (
                  filaPrioritaria.map((p) => {
                    const areaClass = getAreaBadgeColor(p.det?.area);
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-6 py-3.5">
                          <div className="font-semibold text-slate-800">{p.nome}</div>
                          <div className="text-[10px] text-slate-400 mt-0.5">📞 {p.tel || 'Sem telefone'}</div>
                        </td>

                        <td className="px-6 py-3.5">
                          <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase ${areaClass}`}>
                            {p.det?.area || 'Cível'}
                          </span>
                        </td>

                        <td className="px-6 py-3.5 text-orange-600 font-medium">
                          Aguardando Triagem
                        </td>

                        <td className="px-6 py-3.5">
                          {getPriorityDisplay(p.prio)}
                        </td>

                        <td className="px-6 py-3.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => onOpenManualSchedule(p)}
                              className="text-blue-600 hover:text-blue-800 font-bold text-xs hover:underline cursor-pointer"
                            >
                              Atender
                            </button>
                            <span className="text-slate-300">•</span>
                            <button
                              onClick={() => onViewPerson(p)}
                              className="text-slate-500 hover:text-slate-700 font-medium text-xs cursor-pointer"
                            >
                              Detalhes
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Agendamentos Ativos Rápidos */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="font-bold text-slate-800 text-sm">Consultas Agendadas</h3>
            <button
              onClick={() => onSelectTab('agendamentos')}
              className="text-xs text-blue-600 font-medium hover:underline flex items-center gap-1 cursor-pointer"
            >
              Ver agendamentos <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2">
            {state.ags.filter(a => ['Agendado', 'Confirmado', 'Pendente'].includes(a.status)).slice(0, 3).map(ag => {
              const p = state.pessoas.find(x => x.id === ag.pessoa_id);
              return (
                <div key={ag.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50/80 border border-slate-100 text-xs">
                  <div>
                    <span className="font-semibold text-slate-800">{p ? p.nome : 'Assistido'}</span>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      📅 {ag.data} às <b className="text-blue-700">{ag.ini}</b> • Advogado: <b>{ag.adv}</b>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 uppercase">
                      {ag.status}
                    </span>
                    <button
                      onClick={() => onConcluirAtendimento(ag.id)}
                      className="px-2.5 py-1 rounded-lg bg-green-600 hover:bg-green-700 text-white text-[11px] font-medium"
                    >
                      Concluir
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Coluna 4: Widget de Disponibilidade Hoje + Sistema */}
      <div className="lg:col-span-1 space-y-6 flex flex-col">
        {/* Widget Disponibilidade Hoje */}
        <div className="bg-[#1E293B] text-white p-5 rounded-2xl flex-1 flex flex-col shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold flex items-center gap-2">
              <Clock className="w-4 h-4 text-blue-400" />
              <span>Disponibilidade Hoje</span>
            </h3>
            <span className="text-[10px] font-bold bg-blue-500 text-white px-2 py-0.5 rounded">
              LIVE
            </span>
          </div>

          <div className="space-y-2.5 overflow-y-auto max-h-[320px] pr-1">
            {slotsHoje.length === 0 ? (
              <div className="p-4 text-center text-slate-400 text-xs">
                Nenhum slot configurado.
              </div>
            ) : (
              slotsHoje.map((s) => {
                const isLivre = s.status === 'Livre';
                const ag = state.ags.find(a => a.slot_id === s.id && ['Agendado', 'Confirmado', 'Pendente'].includes(a.status));
                const p = ag ? state.pessoas.find(x => x.id === ag.pessoa_id) : null;

                return (
                  <div
                    key={s.id}
                    className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
                      isLivre
                        ? 'bg-white/10 border-white/10 text-white'
                        : 'bg-white/5 border-white/5 opacity-70 text-slate-300'
                    }`}
                  >
                    <div className="flex flex-col items-center leading-none">
                      <span className="text-xs font-bold">{s.ini}</span>
                      <span className="text-[10px] opacity-60 mt-0.5">
                        {parseInt(s.ini.split(':')[0]) < 12 ? 'AM' : 'PM'}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold truncate">{s.adv}</div>
                      <div className={`text-[10px] truncate ${isLivre ? 'text-green-400 font-medium' : 'text-orange-400'}`}>
                        {isLivre ? 'Livre para Agendamento' : `Ocupado: ${p ? p.nome.split(' ')[0] : 'Assistido'}`}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <button
            onClick={() => onSelectTab('disponibilidade')}
            className="mt-5 w-full py-2.5 bg-blue-600 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-blue-500 text-white transition-colors cursor-pointer"
          >
            Gerenciar Slots
          </button>
        </div>

        {/* Card Sistema & Integração */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-3 shrink-0">
          <h3 className="text-sm font-bold text-slate-800">💾 Sistema & Sincronização</h3>
          
          <div className="p-3 bg-blue-50/80 border border-blue-100 rounded-xl">
            <div className="text-[10px] text-blue-700 font-bold uppercase leading-tight">Sheet Sync Oficial</div>
            <div className="text-[11px] text-blue-900 font-mono mt-1 leading-tight truncate">
              ID: {sheetShortId}
            </div>
          </div>

          <div className="text-[11px] text-slate-500 flex items-center justify-between pt-1">
            <span>Status:</span>
            <span className="font-bold text-green-600 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-green-500"></span> Online
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

