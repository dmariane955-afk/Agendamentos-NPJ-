import React, { useState } from 'react';
import { Slot, SlotStatus, Appointment, Person } from '../types';
import { Plus, Trash2, Check, Clock, UserCheck, CalendarDays, Filter } from 'lucide-react';
import { DEFAULT_ADVOGADOS } from '../utils/dataProcessing';

interface DisponibilidadeViewProps {
  slots: Slot[];
  agendamentos: Appointment[];
  pessoas: Person[];
  onOpenNewSlot: () => void;
  onAlternarStatusSlot: (slotId: string, novoStatus: SlotStatus) => void;
  onExcluirSlot: (slotId: string) => void;
}

export const DisponibilidadeView: React.FC<DisponibilidadeViewProps> = ({
  slots,
  agendamentos,
  pessoas,
  onOpenNewSlot,
  onAlternarStatusSlot,
  onExcluirSlot
}) => {
  const [filtroAdv, setFiltroAdv] = useState<string>('todos');
  const [filtroData, setFiltroData] = useState<string>('todas');
  const [filtroStatus, setFiltroStatus] = useState<string>('todos');

  // Advogados presentes nos slots
  const advsUnicos = Array.from(new Set(slots.map(s => s.adv).filter(Boolean)));
  if (advsUnicos.length === 0) advsUnicos.push(...DEFAULT_ADVOGADOS);

  // Datas presentes nos slots
  const datasUnicas = Array.from(new Set(slots.map(s => s.data).filter(Boolean))).sort();

  // Filtragem dos slots
  let slotsFiltrados = [...slots];
  if (filtroAdv !== 'todos') {
    slotsFiltrados = slotsFiltrados.filter(s => s.adv === filtroAdv);
  }
  if (filtroData !== 'todas') {
    slotsFiltrados = slotsFiltrados.filter(s => s.data === filtroData);
  }
  if (filtroStatus !== 'todos') {
    slotsFiltrados = slotsFiltrados.filter(s => s.status === filtroStatus);
  }

  // Ordena por data e horário de início
  slotsFiltrados.sort((a, b) => (a.data + ' ' + a.ini).localeCompare(b.data + ' ' + b.ini));

  const totalSlots = slots.length;
  const totalLivres = slots.filter(s => s.status === 'Livre').length;
  const totalOcupados = slots.filter(s => s.status === 'Ocupado').length;
  const taxaOcupacao = totalSlots > 0 ? Math.round((totalOcupados / totalSlots) * 100) : 0;

  return (
    <div className="space-y-5">
      {/* Header com Controles e Ações */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-600" />
              <h3 className="font-bold text-slate-900 text-sm">Gestão de Disponibilidade (Slots de Atendimento)</h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Controle de horários livres e ocupados por advogado no NPJ Estácio Curitiba.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onOpenNewSlot}
              className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium flex items-center gap-2 transition-colors shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Adicionar Horário</span>
            </button>
          </div>
        </div>

        {/* Barra de Filtros e Métricas */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-slate-100">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Filter className="w-3.5 h-3.5" />
              <span className="font-semibold text-slate-700">Filtros:</span>
            </div>

            {/* Filtro por Advogado */}
            <select
              value={filtroAdv}
              onChange={(e) => setFiltroAdv(e.target.value)}
              className="h-8.5 px-3 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="todos">Todos os advogados</option>
              {advsUnicos.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>

            {/* Filtro por Data */}
            <select
              value={filtroData}
              onChange={(e) => setFiltroData(e.target.value)}
              className="h-8.5 px-3 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="todas">Todas as datas</option>
              {datasUnicas.map((d) => (
                <option key={d} value={d}>📅 {d}</option>
              ))}
            </select>

            {/* Filtro por Status */}
            <select
              value={filtroStatus}
              onChange={(e) => setFiltroStatus(e.target.value)}
              className="h-8.5 px-3 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="todos">Todos os status</option>
              <option value="Livre">🟢 Apenas Livres</option>
              <option value="Ocupado">🔴 Apenas Ocupados</option>
            </select>
          </div>

          {/* Badges de Capacidade */}
          <div className="flex items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-full bg-slate-100 font-semibold text-slate-700">
              Total: <b>{totalSlots}</b>
            </span>
            <span className="px-2.5 py-1 rounded-full bg-green-100 font-semibold text-green-800">
              Livres: <b>{totalLivres}</b>
            </span>
            <span className="px-2.5 py-1 rounded-full bg-rose-100 font-semibold text-rose-800">
              Ocupados: <b>{totalOcupados}</b>
            </span>
            <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-semibold border border-blue-100 hidden sm:inline-block">
              Ocupação: <b>{taxaOcupacao}%</b>
            </span>
          </div>
        </div>
      </div>

      {/* Grid de Slots */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {slotsFiltrados.length === 0 ? (
          <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 text-xs">
            <CalendarDays className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            Nenhum horário de atendimento cadastrado para os filtros selecionados.
            <div className="mt-3">
              <button
                onClick={onOpenNewSlot}
                className="h-8.5 px-4 rounded-xl bg-blue-600 text-white text-xs font-medium"
              >
                + Adicionar Horário Agora
              </button>
            </div>
          </div>
        ) : (
          slotsFiltrados.map((s) => {
            const isLivre = s.status === 'Livre';
            const agVinculado = agendamentos.find(
              a => a.slot_id === s.id && ['Agendado', 'Confirmado', 'Pendente'].includes(a.status)
            );
            const pessoaVinculada = agVinculado ? pessoas.find(p => p.id === agVinculado.pessoa_id) : null;

            return (
              <div
                key={s.id}
                className={`p-4.5 rounded-2xl border transition-all flex flex-col justify-between ${
                  isLivre 
                    ? 'border-emerald-200 bg-emerald-50/20 shadow-xs' 
                    : 'border-slate-200 bg-slate-50/60'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between">
                    <div>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                          isLivre ? 'bg-green-100 text-green-800' : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {isLivre ? '🟢 Livre' : '🔴 Ocupado'}
                      </span>
                      <div className="font-bold text-slate-800 text-sm mt-2">📅 {s.data}</div>
                      <div className="text-xs font-semibold text-blue-600 mt-0.5">
                        ⏰ {s.ini} às {s.fim}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5">
                    <div className="text-[11px] text-slate-600">
                      <span className="text-slate-400">Advogado:</span> <b>{s.adv}</b>
                    </div>

                    {pessoaVinculada && (
                      <div className="text-[11px] text-slate-800 p-2 bg-blue-50/80 rounded-xl border border-blue-100">
                        <div className="flex items-center gap-1 text-blue-700 font-semibold text-[10px]">
                          <UserCheck className="w-3 h-3" /> Agendado para:
                        </div>
                        <div className="font-semibold truncate mt-0.5">{pessoaVinculada.nome}</div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Ações do Slot */}
                <div className="flex items-center gap-2 mt-4 pt-3 border-t border-slate-100">
                  {isLivre ? (
                    <>
                      <button
                        onClick={() => onAlternarStatusSlot(s.id, 'Ocupado')}
                        className="flex-1 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition-colors"
                      >
                        Marcar Ocupado
                      </button>
                      <button
                        onClick={() => onExcluirSlot(s.id)}
                        title="Excluir Horário"
                        className="w-8 h-8 rounded-lg border border-slate-200 hover:bg-rose-50 hover:text-rose-600 text-slate-400 flex items-center justify-center transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => onAlternarStatusSlot(s.id, 'Livre')}
                      className="flex-1 h-8 rounded-lg bg-green-600 hover:bg-green-700 text-white text-xs font-medium flex items-center justify-center gap-1 transition-colors shadow-xs"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Liberar Horário</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

