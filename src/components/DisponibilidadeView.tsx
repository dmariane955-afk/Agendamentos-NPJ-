import React, { useState, useMemo } from 'react';
import { Slot, SlotStatus, Appointment, Person } from '../types';
import { Plus, Trash2, Check, Clock, UserCheck, CalendarDays, Filter, Layers, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { DEFAULT_ADVOGADOS } from '../utils/dataProcessing';

interface DisponibilidadeViewProps {
  slots: Slot[];
  agendamentos: Appointment[];
  pessoas: Person[];
  onOpenNewSlot: () => void;
  onOpenBulkSlots: () => void;
  onAlternarStatusSlot: (slotId: string, novoStatus: SlotStatus) => void;
  onExcluirSlot: (slotId: string) => void;
}

export const DisponibilidadeView: React.FC<DisponibilidadeViewProps> = ({
  slots = [],
  agendamentos = [],
  pessoas = [],
  onOpenNewSlot,
  onOpenBulkSlots,
  onAlternarStatusSlot,
  onExcluirSlot
}) => {
  const [filtroAdv, setFiltroAdv] = useState<string>('todos');
  const [filtroData, setFiltroData] = useState<string>('todas');
  const [filtroStatus, setFiltroStatus] = useState<string>('todos');
  const [paginaAtual, setPaginaAtual] = useState<number>(1);
  const ITENS_POR_PAGINA = 32;

  // Advogados presentes nos slots
  const advsUnicos = useMemo(() => {
    const s = new Set<string>();
    slots.forEach(slot => {
      if (slot && slot.adv) s.add(slot.adv);
    });
    if (s.size === 0) {
      DEFAULT_ADVOGADOS.forEach(a => s.add(a));
    }
    return Array.from(s);
  }, [slots]);

  // Datas presentes nos slots
  const datasUnicas = useMemo(() => {
    const s = new Set<string>();
    slots.forEach(slot => {
      if (slot && slot.data) s.add(slot.data);
    });
    return Array.from(s).sort();
  }, [slots]);

  // Mapeamento rápido de Agendamentos e Pessoas para O(1) lookups
  const agendamentoMap = useMemo(() => {
    const map = new Map<string, { ag: Appointment; pessoa?: Person }>();
    const pessoaMap = new Map<string, Person>();
    pessoas.forEach(p => { if (p && p.id) pessoaMap.set(p.id, p); });

    agendamentos.forEach(a => {
      if (a && a.slot_id && ['Agendado', 'Confirmado', 'Pendente'].includes(a.status)) {
        map.set(a.slot_id, {
          ag: a,
          pessoa: a.pessoa_id ? pessoaMap.get(a.pessoa_id) : undefined
        });
      }
    });
    return map;
  }, [agendamentos, pessoas]);

  // Filtragem dos slots
  const slotsFiltrados = useMemo(() => {
    let result = Array.isArray(slots) ? [...slots] : [];
    if (filtroAdv !== 'todos') {
      result = result.filter(s => s && s.adv === filtroAdv);
    }
    if (filtroData !== 'todas') {
      result = result.filter(s => s && s.data === filtroData);
    }
    if (filtroStatus !== 'todos') {
      result = result.filter(s => s && s.status === filtroStatus);
    }

    result.sort((a, b) => {
      const dA = (a.data || '') + ' ' + (a.ini || '');
      const dB = (b.data || '') + ' ' + (b.ini || '');
      return dA.localeCompare(dB);
    });

    return result;
  }, [slots, filtroAdv, filtroData, filtroStatus]);

  // Paginação
  const totalPaginas = Math.max(1, Math.ceil(slotsFiltrados.length / ITENS_POR_PAGINA));
  const paginaCorrigida = Math.min(paginaAtual, totalPaginas);
  const slotsExibidos = useMemo(() => {
    const inicio = (paginaCorrigida - 1) * ITENS_POR_PAGINA;
    return slotsFiltrados.slice(inicio, inicio + ITENS_POR_PAGINA);
  }, [slotsFiltrados, paginaCorrigida]);

  const totalSlots = slots.length;
  const totalLivres = slots.filter(s => s && s.status === 'Livre').length;
  const totalOcupados = slots.filter(s => s && s.status === 'Ocupado').length;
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
              Controle de horários livres e ocupados por orientador no NPJ Estácio Curitiba.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              id="btn-adicionar-horarios-massa"
              onClick={onOpenBulkSlots}
              className="h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-2 transition-colors shadow-xs cursor-pointer"
              title="Gerar múltiplos horários para semanas ou o semestre todo de uma vez"
            >
              <Layers className="w-4 h-4" />
              <span>Adicionar em Massa / Semestre</span>
            </button>

            <button
              id="btn-adicionar-horario-unico"
              onClick={onOpenNewSlot}
              className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
            >
              <Plus className="w-4 h-4 text-slate-500" />
              <span>+ Horário Único</span>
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
              onChange={(e) => { setFiltroAdv(e.target.value); setPaginaAtual(1); }}
              className="h-8.5 px-3 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
            >
              <option value="todos">Todos os advogados</option>
              {advsUnicos.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>

            {/* Filtro por Data */}
            <select
              value={filtroData}
              onChange={(e) => { setFiltroData(e.target.value); setPaginaAtual(1); }}
              className="h-8.5 px-3 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
            >
              <option value="todas">Todas as datas ({datasUnicas.length})</option>
              {datasUnicas.map((d) => (
                <option key={d} value={d}>📅 {d}</option>
              ))}
            </select>

            {/* Filtro por Status */}
            <select
              value={filtroStatus}
              onChange={(e) => { setFiltroStatus(e.target.value); setPaginaAtual(1); }}
              className="h-8.5 px-3 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
            >
              <option value="todos">Todos os status</option>
              <option value="Livre">🟢 Apenas Livres</option>
              <option value="Ocupado">🔴 Apenas Ocupados</option>
            </select>
          </div>

          {/* Badges de Capacidade */}
          <div className="flex items-center gap-2 text-xs flex-wrap">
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
          <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 text-xs space-y-3">
            <CalendarDays className="w-8 h-8 text-slate-300 mx-auto" />
            <p>Nenhum horário de atendimento encontrado para os filtros selecionados.</p>
            <div className="flex items-center justify-center gap-2 pt-2">
              <button
                onClick={onOpenBulkSlots}
                className="h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <Layers className="w-4 h-4" />
                <span>Gerar Grade em Massa / Semestre</span>
              </button>
              <button
                onClick={onOpenNewSlot}
                className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium cursor-pointer"
              >
                + Horário Único
              </button>
            </div>
          </div>
        ) : (
          slotsExibidos.map((s) => {
            const isLivre = s.status === 'Livre';
            const agInfo = agendamentoMap.get(s.id);
            const pessoaVinculada = agInfo?.pessoa;

            return (
              <div
                key={s.id}
                className={`p-4 rounded-2xl border transition-all flex flex-col justify-between ${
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
                        className="flex-1 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition-colors cursor-pointer"
                      >
                        Marcar Ocupado
                      </button>
                      <button
                        onClick={() => onExcluirSlot(s.id)}
                        title="Excluir Horário"
                        className="w-8 h-8 rounded-lg border border-slate-200 hover:bg-rose-50 hover:text-rose-600 text-slate-400 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => onAlternarStatusSlot(s.id, 'Livre')}
                        className="flex-1 h-8 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-medium transition-colors cursor-pointer"
                      >
                        Liberar Vaga
                      </button>
                      <button
                        onClick={() => onExcluirSlot(s.id)}
                        title="Excluir Horário"
                        className="w-8 h-8 rounded-lg border border-slate-200 hover:bg-rose-50 hover:text-rose-600 text-slate-400 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Paginação de Slots */}
      {totalPaginas > 1 && (
        <div className="flex items-center justify-between bg-white px-5 py-3 rounded-2xl border border-slate-200 text-xs text-slate-600">
          <div>
            Mostrando <b>{(paginaCorrigida - 1) * ITENS_POR_PAGINA + 1}</b> a <b>{Math.min(paginaCorrigida * ITENS_POR_PAGINA, slotsFiltrados.length)}</b> de <b>{slotsFiltrados.length}</b> horários
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPaginaAtual(p => Math.max(1, p - 1))}
              disabled={paginaCorrigida === 1}
              className={`h-8 px-3 rounded-lg border flex items-center gap-1 font-medium transition-colors ${
                paginaCorrigida === 1
                  ? 'border-slate-200 text-slate-300 cursor-not-allowed bg-slate-50'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer bg-white'
              }`}
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Anterior</span>
            </button>

            <span className="px-2 font-semibold text-slate-800">
              {paginaCorrigida} / {totalPaginas}
            </span>

            <button
              onClick={() => setPaginaAtual(p => Math.min(totalPaginas, p + 1))}
              disabled={paginaCorrigida === totalPaginas}
              className={`h-8 px-3 rounded-lg border flex items-center gap-1 font-medium transition-colors ${
                paginaCorrigida === totalPaginas
                  ? 'border-slate-200 text-slate-300 cursor-not-allowed bg-slate-50'
                  : 'border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer bg-white'
              }`}
            >
              <span>Próxima</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
