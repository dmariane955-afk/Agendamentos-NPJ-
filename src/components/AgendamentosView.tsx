import React from 'react';
import { Appointment, AppointmentStatus, Person } from '../types';
import { CheckCircle2, XCircle, Eye, Undo2, CalendarPlus } from 'lucide-react';

interface AgendamentosViewProps {
  agendamentos: Appointment[];
  pessoas: Person[];
  searchQuery: string;
  onMudarStatus: (agId: string, novoStatus: AppointmentStatus) => void;
  onConcluirAtendimento: (agId: string) => void;
  onCancelarAgendamento: (agId: string) => void;
  onDesfazerTodos: () => void;
  onViewPerson: (person: Person) => void;
  onOpenNovoAgendamento: () => void;
}

export const AgendamentosView: React.FC<AgendamentosViewProps> = ({
  agendamentos,
  pessoas,
  searchQuery,
  onMudarStatus,
  onConcluirAtendimento,
  onCancelarAgendamento,
  onDesfazerTodos,
  onViewPerson,
  onOpenNovoAgendamento
}) => {
  const ativos = agendamentos.filter(a => ['Agendado', 'Confirmado', 'Pendente'].includes(a.status));
  const q = searchQuery.toLowerCase().trim();

  const filtrados = ativos.filter(ag => {
    if (!q) return true;
    const p = pessoas.find(x => x.id === ag.pessoa_id);
    return (
      (p && p.nome.toLowerCase().includes(q)) ||
      (ag.adv && ag.adv.toLowerCase().includes(q)) ||
      (ag.data && ag.data.includes(q))
    );
  });

  const getAreaBadgeColor = (area?: string) => {
    const a = (area || '').toLowerCase();
    if (a.includes('famíl') || a.includes('famil')) return 'bg-purple-100 text-purple-700';
    if (a.includes('trabalh')) return 'bg-green-100 text-green-700';
    if (a.includes('penal') || a.includes('crim')) return 'bg-rose-100 text-rose-700';
    if (a.includes('previd')) return 'bg-amber-100 text-amber-800';
    return 'bg-blue-100 text-blue-700';
  };

  return (
    <div className="space-y-4">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs font-semibold text-slate-600">
          Agendamentos ativos: <b className="text-slate-900">{filtrados.length}</b> consultas
        </div>
        
        <div className="flex items-center gap-2.5">
          {/* Button: Novo Agendamento Manual */}
          <button
            id="btn-novo-agendamento-manual"
            onClick={onOpenNovoAgendamento}
            className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            title="Agendar manualmente escolhendo dia, horário e dados da consulta"
          >
            <CalendarPlus className="w-4 h-4" />
            <span>Novo Agendamento Manual</span>
          </button>

          <button
            onClick={onDesfazerTodos}
            className="h-9 px-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-1.5 transition-colors"
          >
            <Undo2 className="w-3.5 h-3.5 text-slate-500" />
            <span className="hidden sm:inline">Desfazer Todos</span>
          </button>
        </div>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="p-3.5 w-12 text-center">#</th>
                <th className="p-3.5">Assistido (Nome)</th>
                <th className="p-3.5">Data & Horário</th>
                <th className="p-3.5">Advogado(a)</th>
                <th className="p-3.5">Área Jurídica</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtrados.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-slate-400 text-xs">
                    <div className="max-w-xs mx-auto space-y-3">
                      <p>Nenhum agendamento ativo no momento.</p>
                      <button
                        onClick={onOpenNovoAgendamento}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-semibold transition-colors"
                      >
                        <CalendarPlus className="w-4 h-4" />
                        <span>Fazer Primeiro Agendamento Manual</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                filtrados.map((ag, index) => {
                  const p = pessoas.find(x => x.id === ag.pessoa_id);
                  const areaClass = getAreaBadgeColor(ag.tipo || p?.det?.area);
                  return (
                    <tr key={ag.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3.5 text-center font-bold text-slate-400">
                        {index + 1}
                      </td>

                      <td className="p-3.5">
                        <div className="font-semibold text-slate-800 text-xs">{p ? p.nome : 'Não encontrado'}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{p?.tel ? `📞 ${p.tel}` : ''}</div>
                      </td>

                      <td className="p-3.5">
                        <div className="font-semibold text-slate-800">📅 {ag.data}</div>
                        <div className="text-[11px] font-bold text-blue-600">⏰ {ag.ini} às {ag.fim || '--:--'}</div>
                      </td>

                      <td className="p-3.5 font-medium text-slate-700">
                        {ag.adv || 'Não definido'}
                      </td>

                      <td className="p-3.5">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded text-[10px] font-bold uppercase ${areaClass}`}>
                          {ag.tipo || p?.det?.area || 'Cível'}
                        </span>
                      </td>

                      <td className="p-3.5">
                        <select
                          value={ag.status}
                          onChange={(e) => onMudarStatus(ag.id, e.target.value as AppointmentStatus)}
                          className="text-[11px] font-medium px-2.5 py-1 rounded-lg border border-slate-200 bg-white cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500"
                        >
                          <option value="Agendado">Agendado</option>
                          <option value="Confirmado">Confirmado</option>
                          <option value="Pendente">Pendente</option>
                          <option value="Realizado">✅ Realizado (Concluir)</option>
                          <option value="Cancelado">❌ Cancelado (Liberar)</option>
                        </select>
                      </td>

                      <td className="p-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => onConcluirAtendimento(ag.id)}
                            className="px-3 py-1.5 rounded-lg bg-green-600 hover:bg-green-700 text-white text-[11px] font-medium flex items-center gap-1 transition-colors shadow-xs"
                          >
                            <CheckCircle2 className="w-3 h-3" /> Realizado
                          </button>
                          
                          <button
                            onClick={() => onCancelarAgendamento(ag.id)}
                            className="px-2.5 py-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 text-[11px] font-medium flex items-center gap-1 transition-colors"
                          >
                            <XCircle className="w-3 h-3" /> Cancelar
                          </button>

                          {p && (
                            <button
                              onClick={() => onViewPerson(p)}
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors"
                              title="Ver ficha"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                          )}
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
    </div>
  );
};

