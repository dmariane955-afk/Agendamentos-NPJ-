import React, { useState, useMemo } from 'react';
import { 
  X, 
  CalendarDays, 
  Sparkles, 
  Layers, 
  Clock, 
  UserCheck, 
  Check, 
  AlertCircle,
  Plus,
  Trash2,
  CalendarRange,
  Calendar
} from 'lucide-react';
import { Slot } from '../types';
import { DEFAULT_ADVOGADOS } from '../utils/dataProcessing';

export interface BulkSlotPattern {
  ini: string;
  fim: string;
}

interface BulkSlotsModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingSlots: Slot[];
  advogadosList: string[];
  onSaveBulk: (newSlots: Slot[]) => void;
  onClearFutureFreeSlots?: () => void;
}

export const BulkSlotsModal: React.FC<BulkSlotsModalProps> = ({
  isOpen,
  onClose,
  existingSlots = [],
  advogadosList = DEFAULT_ADVOGADOS,
  onSaveBulk,
  onClearFutureFreeSlots
}) => {
  const getTodayStr = () => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const getFutureDateStr = (monthsAhead: number) => {
    const now = new Date();
    now.setMonth(now.getMonth() + monthsAhead);
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  // 1. Período
  const [dataInicio, setDataInicio] = useState(getTodayStr());
  const [dataFim, setDataFim] = useState(getFutureDateStr(5)); // ~1 semestre (5 meses)

  // 2. Dias da Semana (1 = Seg, 2 = Ter, 3 = Qua, 4 = Qui, 5 = Sex, 6 = Sáb, 0 = Dom)
  const [diasSemana, setDiasSemana] = useState<number[]>([1, 2, 3, 4, 5]);

  // 3. Advogados Selecionados
  const safeAdvList = useMemo(() => {
    return Array.isArray(advogadosList) && advogadosList.length > 0
      ? advogadosList
      : DEFAULT_ADVOGADOS;
  }, [advogadosList]);

  const [advogadosSelecionados, setAdvogadosSelecionados] = useState<string[]>(() => [
    safeAdvList[0] || DEFAULT_ADVOGADOS[0]
  ]);

  // 4. Modo de definição de horários: 'grade_automatica' ou 'lista_personalizada'
  const [modoHorario, setModoHorario] = useState<'grade_automatica' | 'lista_personalizada'>('grade_automatica');
  
  // Grade Automática
  const [horaInicioTurno, setHoraInicioTurno] = useState('08:30');
  const [horaFimTurno, setHoraFimTurno] = useState('11:30');
  const [duracaoMinutos, setDuracaoMinutos] = useState<number>(60);

  // Lista Personalizada de Horários
  const [horariosPersonalizados, setHorariosPersonalizados] = useState<BulkSlotPattern[]>([
    { ini: '08:30', fim: '09:30' },
    { ini: '09:30', fim: '10:30' },
    { ini: '10:30', fim: '11:30' },
    { ini: '14:00', fim: '15:00' },
    { ini: '15:00', fim: '16:00' }
  ]);
  const [novoIni, setNovoIni] = useState('16:00');
  const [novoFim, setNovoFim] = useState('17:00');

  // Opções
  const [evitarDuplicados, setEvitarDuplicados] = useState(true);
  const [confirmingAction, setConfirmingAction] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  if (!isOpen) return null;

  // Dias da Semana Helpers
  const DIAS_SEMANA_OPCOES = [
    { num: 1, label: 'Seg', desc: 'Segunda-feira' },
    { num: 2, label: 'Ter', desc: 'Terça-feira' },
    { num: 3, label: 'Qua', desc: 'Quarta-feira' },
    { num: 4, label: 'Qui', desc: 'Quinta-feira' },
    { num: 5, label: 'Sex', desc: 'Sexta-feira' },
    { num: 6, label: 'Sáb', desc: 'Sábado' },
    { num: 0, label: 'Dom', desc: 'Domingo' }
  ];

  const toggleDia = (num: number) => {
    if (diasSemana.includes(num)) {
      setDiasSemana(diasSemana.filter(d => d !== num));
    } else {
      setDiasSemana([...diasSemana, num].sort());
    }
  };

  const toggleAdvogado = (adv: string) => {
    if (advogadosSelecionados.includes(adv)) {
      if (advogadosSelecionados.length > 1) {
        setAdvogadosSelecionados(advogadosSelecionados.filter(a => a !== adv));
      }
    } else {
      setAdvogadosSelecionados([...advogadosSelecionados, adv]);
    }
  };

  const selecionarTodosAdvogados = () => {
    setAdvogadosSelecionados([...safeAdvList]);
  };

  // Gerador de Horários da Grade Automática
  const gerarHorariosAutomaticos = (): BulkSlotPattern[] => {
    const list: BulkSlotPattern[] = [];
    if (!horaInicioTurno || !horaFimTurno) return list;

    const [hIni, mIni] = horaInicioTurno.split(':').map(Number);
    const [hFim, mFim] = horaFimTurno.split(':').map(Number);

    if (isNaN(hIni) || isNaN(mIni) || isNaN(hFim) || isNaN(mFim)) return list;

    let startTotal = hIni * 60 + mIni;
    const endTotal = hFim * 60 + mFim;

    if (duracaoMinutos <= 0) return list;

    let safety = 0;
    while (startTotal + duracaoMinutos <= endTotal && safety < 30) {
      safety++;
      const slotEndTotal = startTotal + duracaoMinutos;
      
      const sH = Math.floor(startTotal / 60).toString().padStart(2, '0');
      const sM = (startTotal % 60).toString().padStart(2, '0');
      const eH = Math.floor(slotEndTotal / 60).toString().padStart(2, '0');
      const eM = (slotEndTotal % 60).toString().padStart(2, '0');

      list.push({ ini: `${sH}:${sM}`, fim: `${eH}:${eM}` });
      startTotal = slotEndTotal;
    }

    return list;
  };

  // Horários ativos para geração
  const horariosAtivos = modoHorario === 'grade_automatica' ? gerarHorariosAutomaticos() : horariosPersonalizados;

  // Cálculo da estimativa de slots gerados (Safe UTC arithmetic)
  const estimativa = useMemo(() => {
    if (!dataInicio || !dataFim || diasSemana.length === 0 || advogadosSelecionados.length === 0 || horariosAtivos.length === 0) {
      return { totalDias: 0, totalSlots: 0, slotsPreview: [] };
    }

    const startParts = dataInicio.split('-').map(Number);
    const endParts = dataFim.split('-').map(Number);
    if (startParts.length !== 3 || endParts.length !== 3) return { totalDias: 0, totalSlots: 0, slotsPreview: [] };

    const startUtc = Date.UTC(startParts[0], startParts[1] - 1, startParts[2]);
    const endUtc = Date.UTC(endParts[0], endParts[1] - 1, endParts[2]);
    if (startUtc > endUtc || isNaN(startUtc) || isNaN(endUtc)) return { totalDias: 0, totalSlots: 0, slotsPreview: [] };

    // Mapa de slots existentes para evitar duplicatas
    const existingMap = new Set<string>();
    if (Array.isArray(existingSlots)) {
      existingSlots.forEach(s => {
        if (s && s.data && s.ini && s.fim && s.adv) {
          existingMap.add(`${s.data}_${s.ini}_${s.fim}_${s.adv}`);
        }
      });
    }

    const generated: Slot[] = [];
    let diasCount = 0;
    const ONE_DAY_MS = 24 * 60 * 60 * 1000;
    const maxDays = Math.min(365, Math.floor((endUtc - startUtc) / ONE_DAY_MS) + 1);

    for (let i = 0; i < maxDays; i++) {
      const currentUtc = new Date(startUtc + i * ONE_DAY_MS);
      const dayOfWeek = currentUtc.getUTCDay();

      if (diasSemana.includes(dayOfWeek)) {
        diasCount++;
        const y = currentUtc.getUTCFullYear();
        const m = String(currentUtc.getUTCMonth() + 1).padStart(2, '0');
        const d = String(currentUtc.getUTCDate()).padStart(2, '0');
        const dateStr = `${y}-${m}-${d}`;

        for (const adv of advogadosSelecionados) {
          for (const h of horariosAtivos) {
            const key = `${dateStr}_${h.ini}_${h.fim}_${adv}`;
            if (!evitarDuplicados || !existingMap.has(key)) {
              generated.push({
                id: `s_bulk_${Date.now()}_${generated.length}_${Math.random().toString(36).substr(2, 4)}`,
                data: dateStr,
                ini: h.ini,
                fim: h.fim,
                adv,
                status: 'Livre'
              });
            }
          }
        }
      }
    }

    return {
      totalDias: diasCount,
      totalSlots: generated.length,
      slotsPreview: generated
    };
  }, [dataInicio, dataFim, diasSemana, advogadosSelecionados, horariosAtivos, evitarDuplicados, existingSlots]);

  const handleAddHorarioPersonalizado = () => {
    if (!novoIni || !novoFim) return;
    if (horariosPersonalizados.some(h => h.ini === novoIni && h.fim === novoFim)) return;
    setHorariosPersonalizados([...horariosPersonalizados, { ini: novoIni, fim: novoFim }]);
  };

  const handleRemoveHorarioPersonalizado = (index: number) => {
    setHorariosPersonalizados(horariosPersonalizados.filter((_, i) => i !== index));
  };

  const handleExecutarGeracao = () => {
    if (estimativa.totalSlots === 0) return;

    setIsGenerating(true);
    try {
      onSaveBulk(estimativa.slotsPreview);
      onClose();
    } catch (e) {
      console.error('Erro ao gerar slots em massa:', e);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl w-full max-w-[850px] max-h-[92vh] shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        
        {/* Modal Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-xs shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-900 text-base">Adicionar Disponibilidade em Massa</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 uppercase tracking-wider">
                  Semestre / Recorrente
                </span>
              </div>
              <p className="text-xs text-slate-500">Crie a grade completa de horários de atendimento de uma só vez</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1 text-xs">

          {/* 1. PERÍODO / INTERVALO DE DATAS */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                <CalendarRange className="w-4 h-4 text-emerald-600" />
                <span>1. Período da Disponibilidade</span>
              </label>

              {/* Atalhos Rápidos */}
              <div className="flex items-center gap-1 text-[11px] flex-wrap">
                <span className="text-slate-400 mr-1">Atalhos:</span>
                <button
                  type="button"
                  onClick={() => { setDataInicio(getTodayStr()); setDataFim(getFutureDateStr(6)); }}
                  className="px-2.5 py-1 rounded-md bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium cursor-pointer shadow-2xs"
                >
                  Semestre (6 Meses)
                </button>
                <button
                  type="button"
                  onClick={() => { setDataInicio(getTodayStr()); setDataFim(getFutureDateStr(3)); }}
                  className="px-2.5 py-1 rounded-md bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium cursor-pointer shadow-2xs"
                >
                  3 Meses
                </button>
                <button
                  type="button"
                  onClick={() => { setDataInicio(getTodayStr()); setDataFim(getFutureDateStr(1)); }}
                  className="px-2.5 py-1 rounded-md bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium cursor-pointer shadow-2xs"
                >
                  1 Mês
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <span className="font-semibold text-slate-700 block mb-1">Data de Início:</span>
                <input
                  type="date"
                  value={dataInicio}
                  onChange={(e) => setDataInicio(e.target.value)}
                  className="w-full h-9 px-3 bg-white rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <span className="font-semibold text-slate-700 block mb-1">Data de Término:</span>
                <input
                  type="date"
                  value={dataFim}
                  onChange={(e) => setDataFim(e.target.value)}
                  className="w-full h-9 px-3 bg-white rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* 2. DIAS DA SEMANA RECORRENTES */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
            <div className="flex items-center justify-between">
              <label className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                <CalendarDays className="w-4 h-4 text-blue-600" />
                <span>2. Dias da Semana de Atendimento</span>
              </label>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDiasSemana([1, 2, 3, 4, 5])}
                  className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 hover:bg-blue-100 text-[11px] font-semibold cursor-pointer"
                >
                  Seg a Sex (Dias Úteis)
                </button>
                <button
                  type="button"
                  onClick={() => setDiasSemana([1, 2, 3, 4, 5, 6])}
                  className="px-2 py-0.5 rounded bg-slate-200/70 text-slate-700 hover:bg-slate-200 text-[11px] font-medium cursor-pointer"
                >
                  Seg a Sáb
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
              {DIAS_SEMANA_OPCOES.map((d) => {
                const ativo = diasSemana.includes(d.num);
                return (
                  <button
                    key={d.num}
                    type="button"
                    onClick={() => toggleDia(d.num)}
                    className={`py-2 px-3 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                      ativo
                        ? 'bg-blue-600 border-blue-600 text-white font-bold shadow-xs'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <span className="text-xs uppercase">{d.label}</span>
                    <span className="text-[9px] opacity-80">{d.num === 0 ? 'Fim de sem.' : d.num === 6 ? 'Sábado' : 'Dia útil'}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. ADVOGADOS / PROFESSORES ORIENTADORES */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
            <div className="flex items-center justify-between">
              <label className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                <UserCheck className="w-4 h-4 text-purple-600" />
                <span>3. Advogado(s) / Orientador(es) Responsável(eis)</span>
              </label>

              <button
                type="button"
                onClick={selecionarTodosAdvogados}
                className="px-2 py-0.5 rounded bg-purple-50 text-purple-700 hover:bg-purple-100 text-[11px] font-semibold cursor-pointer"
              >
                Selecionar Todos
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {safeAdvList.map((adv) => {
                const ativo = advogadosSelecionados.includes(adv);
                return (
                  <div
                    key={adv}
                    onClick={() => toggleAdvogado(adv)}
                    className={`p-2.5 rounded-xl border cursor-pointer flex items-center justify-between transition-colors ${
                      ativo
                        ? 'bg-purple-50 border-purple-300 text-purple-950 font-semibold'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="truncate pr-1">{adv}</span>
                    <div className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 ${
                      ativo ? 'bg-purple-600 text-white' : 'border border-slate-300'
                    }`}>
                      {ativo && <Check className="w-3 h-3" />}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 4. DEFINIÇÃO DOS HORÁRIOS DO DIA */}
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                <Clock className="w-4 h-4 text-emerald-600" />
                <span>4. Faixas de Horários de Cada Dia</span>
              </label>

              <div className="inline-flex p-0.5 bg-slate-200/70 rounded-lg">
                <button
                  type="button"
                  onClick={() => setModoHorario('grade_automatica')}
                  className={`px-3 py-1 rounded-md font-medium text-[11px] transition-colors cursor-pointer ${
                    modoHorario === 'grade_automatica' ? 'bg-white text-emerald-700 shadow-2xs font-bold' : 'text-slate-600'
                  }`}
                >
                  ⚡ Gerador Automático (Turno)
                </button>
                <button
                  type="button"
                  onClick={() => setModoHorario('lista_personalizada')}
                  className={`px-3 py-1 rounded-md font-medium text-[11px] transition-colors cursor-pointer ${
                    modoHorario === 'lista_personalizada' ? 'bg-white text-emerald-700 shadow-2xs font-bold' : 'text-slate-600'
                  }`}
                >
                  📝 Lista de Horários Fixos
                </button>
              </div>
            </div>

            {/* MODO A: GERADOR AUTOMÁTICO DE TURNO */}
            {modoHorario === 'grade_automatica' && (
              <div className="p-3.5 bg-white rounded-xl border border-slate-200 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <span className="font-semibold text-slate-700 block mb-1">Início do Turno:</span>
                    <input
                      type="time"
                      value={horaInicioTurno}
                      onChange={(e) => setHoraInicioTurno(e.target.value)}
                      className="w-full h-8.5 px-3 rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <span className="font-semibold text-slate-700 block mb-1">Término do Turno:</span>
                    <input
                      type="time"
                      value={horaFimTurno}
                      onChange={(e) => setHoraFimTurno(e.target.value)}
                      className="w-full h-8.5 px-3 rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <span className="font-semibold text-slate-700 block mb-1">Duração por Atendimento:</span>
                    <select
                      value={duracaoMinutos}
                      onChange={(e) => setDuracaoMinutos(Number(e.target.value))}
                      className="w-full h-8.5 px-3 rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none bg-white cursor-pointer"
                    >
                      <option value={30}>30 minutos</option>
                      <option value={45}>45 minutos</option>
                      <option value={50}>50 minutos</option>
                      <option value={60}>60 minutos (1 hora)</option>
                      <option value={90}>90 minutos (1h 30m)</option>
                    </select>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                  <span>Grade gerada por dia: <b>{gerarHorariosAutomaticos().length} horários</b></span>
                  <div className="flex flex-wrap gap-1.5">
                    {gerarHorariosAutomaticos().map((h, i) => (
                      <span key={i} className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-mono font-medium border border-emerald-200/60">
                        {h.ini} - {h.fim}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* MODO B: LISTA PERSONALIZADA */}
            {modoHorario === 'lista_personalizada' && (
              <div className="p-3.5 bg-white rounded-xl border border-slate-200 space-y-3">
                <div className="flex flex-wrap gap-2 items-center">
                  {horariosPersonalizados.map((h, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold"
                    >
                      <span>⏰ {h.ini} às {h.fim}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveHorarioPersonalizado(idx)}
                        className="text-emerald-700 hover:text-rose-600 ml-1 cursor-pointer"
                        title="Remover horário"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-600 font-medium">Início:</span>
                    <input
                      type="time"
                      value={novoIni}
                      onChange={(e) => setNovoIni(e.target.value)}
                      className="h-8 px-2 rounded-lg border border-slate-200 text-xs"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-600 font-medium">Término:</span>
                    <input
                      type="time"
                      value={novoFim}
                      onChange={(e) => setNovoFim(e.target.value)}
                      className="h-8 px-2 rounded-lg border border-slate-200 text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddHorarioPersonalizado}
                    className="h-8 px-3 rounded-lg bg-emerald-600 text-white font-medium text-xs flex items-center gap-1 hover:bg-emerald-700 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Adicionar Bloco</span>
                  </button>
                </div>
              </div>
            )}

            {/* Checkbox Evitar Duplicados */}
            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="chk-evitar-duplicatas"
                checked={evitarDuplicados}
                onChange={(e) => setEvitarDuplicados(e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 cursor-pointer"
              />
              <label htmlFor="chk-evitar-duplicatas" className="text-slate-700 text-[11px] cursor-pointer">
                Não duplicar horários que já existem para o mesmo advogado no mesmo dia e horário
              </label>
            </div>
          </div>

          {/* 5. RESUMO / ESTIMATIVA DE CRIAÇÃO */}
          <div className="p-4 rounded-xl border border-emerald-300 bg-emerald-50/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="font-bold text-emerald-950 text-sm flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <span>Resumo da Grade em Massa:</span>
              </div>
              <div className="text-emerald-800 text-xs">
                Serão criados <b className="text-emerald-950 font-bold">{estimativa.totalSlots} novos horários livres</b> distribuídos em <b>{estimativa.totalDias} dias úteis</b> ({diasSemana.length} dias/semana) para <b>{advogadosSelecionados.length} advogado(s)</b>.
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className="text-2xl font-black text-emerald-800">{estimativa.totalSlots}</div>
              <div className="text-[10px] text-emerald-700 font-semibold uppercase tracking-wider">Novos Horários</div>
            </div>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="px-5 sm:px-6 py-4 bg-slate-50 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
          {onClearFutureFreeSlots ? (
            <button
              type="button"
              onClick={onClearFutureFreeSlots}
              className="h-9 px-3 rounded-xl border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Limpar Horários Livres Existentes</span>
            </button>
          ) : <div />}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-medium text-xs transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            
            <button
              type="button"
              onClick={handleExecutarGeracao}
              disabled={estimativa.totalSlots === 0 || isGenerating}
              className={`h-9 px-5 rounded-xl font-semibold text-xs flex items-center gap-2 shadow-xs transition-colors cursor-pointer ${
                estimativa.totalSlots > 0 && !isGenerating
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  : 'bg-slate-300 text-slate-500 cursor-not-allowed'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>{isGenerating ? 'Gerando...' : `Confirmar e Criar ${estimativa.totalSlots} Horários`}</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
