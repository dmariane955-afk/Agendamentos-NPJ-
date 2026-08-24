import React, { useState } from 'react';
import { Person, Slot, Priority, LegalArea, AppointmentStatus } from '../types';
import { 
  X, 
  Calendar, 
  Clock, 
  User, 
  UserPlus, 
  Search, 
  CheckCircle, 
  AlertCircle,
  Briefcase,
  Sparkles,
  CalendarPlus
} from 'lucide-react';
import { DEFAULT_ADVOGADOS } from '../utils/dataProcessing';

export interface NovoAgendamentoData {
  // Mode for Person: 'existing' or 'new'
  personMode: 'existing' | 'new';
  selectedPersonId?: string;
  newPerson?: {
    nome: string;
    tel: string;
    cpf: string;
    email: string;
    relato: string;
    prio: Priority;
    area: LegalArea;
  };
  // Slot selection mode: 'slot' (from available slots) or 'custom'
  timeMode: 'slot' | 'custom';
  selectedSlotId?: string;
  customData?: {
    data: string; // YYYY-MM-DD
    ini: string;  // HH:MM
    fim: string;  // HH:MM
    adv: string;
    criarSlotTambem: boolean;
  };
  tipo: LegalArea | string;
  status: AppointmentStatus;
  observacoes?: string;
}

interface NovoAgendamentoManualModalProps {
  isOpen: boolean;
  onClose: () => void;
  pessoas: Person[];
  slots: Slot[];
  advogadosList?: string[];
  onConfirm: (data: NovoAgendamentoData) => void;
}

export const NovoAgendamentoManualModal: React.FC<NovoAgendamentoManualModalProps> = ({
  isOpen,
  onClose,
  pessoas,
  slots,
  advogadosList = DEFAULT_ADVOGADOS,
  onConfirm
}) => {
  // Assistido state
  const [personMode, setPersonMode] = useState<'existing' | 'new'>('existing');
  const [personSearch, setPersonSearch] = useState('');
  const [selectedPersonId, setSelectedPersonId] = useState<string>('');
  
  // New Person fields
  const [newNome, setNewNome] = useState('');
  const [newTel, setNewTel] = useState('');
  const [newCpf, setNewCpf] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRelato, setNewRelato] = useState('');
  const [newPrio, setNewPrio] = useState<Priority>('Normal');
  const [newArea, setNewArea] = useState<LegalArea>('Cível');

  // Time / Slot state
  const [timeMode, setTimeMode] = useState<'slot' | 'custom'>('custom');
  const [selectedSlotId, setSelectedSlotId] = useState<string>('');
  
  // Custom Time fields
  const getTodayString = () => new Date().toISOString().slice(0, 10);
  const [customDate, setCustomDate] = useState(getTodayString());
  const [customIni, setCustomIni] = useState('09:00');
  const [customFim, setCustomFim] = useState('10:00');
  const [customAdv, setCustomAdv] = useState(advogadosList[0] || 'Prof. Dr. Ricardo Silva');
  const [criarSlotTambem, setCriarSlotTambem] = useState(true);

  // Appointment config
  const [appointmentStatus, setAppointmentStatus] = useState<AppointmentStatus>('Agendado');
  const [appointmentArea, setAppointmentArea] = useState<LegalArea>('Cível');
  const [observacoes, setObservacoes] = useState('');

  if (!isOpen) return null;

  const slotsLivres = slots
    .filter(s => s.status === 'Livre')
    .sort((a, b) => (a.data + ' ' + a.ini).localeCompare(b.data + ' ' + b.ini));

  // Filtered persons for autocomplete
  const q = personSearch.toLowerCase().trim();
  const pessoasFiltradas = pessoas.filter(p => {
    if (!q) return true;
    return (
      p.nome.toLowerCase().includes(q) ||
      (p.tel && p.tel.includes(q)) ||
      (p.cpf && p.cpf.includes(q)) ||
      (p.det?.area && p.det.area.toLowerCase().includes(q))
    );
  }).slice(0, 15);

  const selectedPerson = pessoas.find(p => p.id === selectedPersonId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Validations
    if (personMode === 'existing' && !selectedPersonId) {
      alert('Por favor, selecione um assistido cadastrado ou opte por cadastrar um novo.');
      return;
    }

    if (personMode === 'new' && !newNome.trim()) {
      alert('Por favor, informe o Nome Completo do assistido.');
      return;
    }

    if (timeMode === 'slot' && !selectedSlotId) {
      alert('Por favor, selecione um horário livre da lista ou mude para a opção de Data/Horário Personalizado.');
      return;
    }

    if (timeMode === 'custom' && (!customDate || !customIni || !customFim)) {
      alert('Por favor, preencha a data, o horário de início e o horário de término.');
      return;
    }

    const payload: NovoAgendamentoData = {
      personMode,
      selectedPersonId: personMode === 'existing' ? selectedPersonId : undefined,
      newPerson: personMode === 'new' ? {
        nome: newNome.trim(),
        tel: newTel.trim(),
        cpf: newCpf.trim(),
        email: newEmail.trim(),
        relato: newRelato.trim(),
        prio: newPrio,
        area: newArea
      } : undefined,
      timeMode,
      selectedSlotId: timeMode === 'slot' ? selectedSlotId : undefined,
      customData: timeMode === 'custom' ? {
        data: customDate,
        ini: customIni,
        fim: customFim,
        adv: customAdv,
        criarSlotTambem
      } : undefined,
      tipo: personMode === 'existing' ? (selectedPerson?.det?.area || appointmentArea) : newArea,
      status: appointmentStatus,
      observacoes: observacoes.trim()
    };

    onConfirm(payload);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl w-full max-w-[700px] max-h-[92vh] shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-xs">
              <CalendarPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">Novo Agendamento Manual</h3>
              <p className="text-xs text-slate-500">Defina a data, horário, responsável e informações do assistido</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-slate-200 hover:bg-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form id="form-novo-agendamento" onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
          
          {/* SEÇÃO 1: SELEÇÃO DO ASSISTIDO */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                <User className="w-4 h-4 text-blue-600" />
                <span>1. Dados do Assistido</span>
              </label>

              {/* Tabs para modo de assistido */}
              <div className="inline-flex p-0.5 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setPersonMode('existing')}
                  className={`px-3 py-1 rounded-md font-medium text-[11px] transition-colors ${
                    personMode === 'existing' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Selecionar da Fila / Lista
                </button>
                <button
                  type="button"
                  onClick={() => setPersonMode('new')}
                  className={`px-3 py-1 rounded-md font-medium text-[11px] transition-colors ${
                    personMode === 'new' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  + Cadastrar Novo
                </button>
              </div>
            </div>

            {/* MODO: Assistido Existente */}
            {personMode === 'existing' && (
              <div className="space-y-2.5 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Buscar assistido por nome, telefone ou CPF..."
                    value={personSearch}
                    onChange={(e) => setPersonSearch(e.target.value)}
                    className="w-full h-8.5 pl-8 pr-3 bg-white rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <div className="max-h-36 overflow-y-auto space-y-1 pr-1 border border-slate-200/80 rounded-lg p-1 bg-white">
                  {pessoasFiltradas.length === 0 ? (
                    <div className="p-3 text-center text-slate-400 text-[11px]">
                      Nenhum assistido encontrado com o termo digitado.
                    </div>
                  ) : (
                    pessoasFiltradas.map((p) => {
                      const isSelected = selectedPersonId === p.id;
                      return (
                        <div
                          key={p.id}
                          onClick={() => {
                            setSelectedPersonId(p.id);
                            if (p.det?.area) setAppointmentArea(p.det.area);
                          }}
                          className={`p-2 rounded-lg cursor-pointer flex items-center justify-between transition-colors ${
                            isSelected
                              ? 'bg-blue-50 border border-blue-400 text-blue-900 font-semibold'
                              : 'hover:bg-slate-50 text-slate-800'
                          }`}
                        >
                          <div>
                            <div className="text-xs font-semibold">{p.nome}</div>
                            <div className="text-[10px] text-slate-500 flex items-center gap-2">
                              <span>Tel: {p.tel || 'Não informado'}</span>
                              <span>•</span>
                              <span>Área: <b className="text-blue-600">{p.det?.area || 'Cível'}</b></span>
                              <span>•</span>
                              <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${
                                p.status === 'Aguardando' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                              }`}>
                                {p.status}
                              </span>
                            </div>
                          </div>
                          {isSelected && <CheckCircle className="w-4 h-4 text-blue-600 shrink-0" />}
                        </div>
                      );
                    })
                  )}
                </div>

                {selectedPerson && (
                  <div className="p-2.5 bg-blue-50/80 rounded-lg border border-blue-200 text-blue-950 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-xs">Assistido Selecionado: </span>
                      <span className="font-medium">{selectedPerson.nome}</span>
                      {selectedPerson.tel && <span className="text-blue-700 text-[11px]"> ({selectedPerson.tel})</span>}
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-200 text-blue-800">
                      {selectedPerson.det?.area || 'Cível'}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* MODO: Novo Assistido */}
            {personMode === 'new' && (
              <div className="space-y-3 p-4 bg-slate-50 rounded-xl border border-slate-200">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Nome Completo *</label>
                    <input
                      type="text"
                      required
                      placeholder="Ex: Maria das Graças Silva"
                      value={newNome}
                      onChange={(e) => setNewNome(e.target.value)}
                      className="w-full h-8.5 px-3 bg-white rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Telefone / WhatsApp</label>
                    <input
                      type="text"
                      placeholder="Ex: (41) 99876-5432"
                      value={newTel}
                      onChange={(e) => setNewTel(e.target.value)}
                      className="w-full h-8.5 px-3 bg-white rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">CPF</label>
                    <input
                      type="text"
                      placeholder="000.000.000-00"
                      value={newCpf}
                      onChange={(e) => setNewCpf(e.target.value)}
                      className="w-full h-8.5 px-3 bg-white rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">E-mail</label>
                    <input
                      type="email"
                      placeholder="email@exemplo.com"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      className="w-full h-8.5 px-3 bg-white rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Área Jurídica</label>
                    <select
                      value={newArea}
                      onChange={(e) => setNewArea(e.target.value as LegalArea)}
                      className="w-full h-8.5 px-3 bg-white rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    >
                      <option value="Cível">Cível</option>
                      <option value="Família">Família</option>
                      <option value="Trabalhista">Trabalhista</option>
                      <option value="Consumidor">Consumidor</option>
                      <option value="Criminal">Criminal</option>
                      <option value="Previdenciário">Previdenciário</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Prioridade</label>
                    <select
                      value={newPrio}
                      onChange={(e) => setNewPrio(e.target.value as Priority)}
                      className="w-full h-8.5 px-3 bg-white rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                    >
                      <option value="Normal">Normal</option>
                      <option value="Alta">Alta</option>
                      <option value="Urgente">Urgente</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Resumo Breve do Caso / Situação</label>
                  <textarea
                    rows={2}
                    placeholder="Descreva o motivo do atendimento..."
                    value={newRelato}
                    onChange={(e) => setNewRelato(e.target.value)}
                    className="w-full p-2 bg-white rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
              </div>
            )}
          </div>

          {/* SEÇÃO 2: DIA E HORÁRIO DO AGENDAMENTO */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <label className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                <Clock className="w-4 h-4 text-emerald-600" />
                <span>2. Data, Horário e Advogado Responsável</span>
              </label>

              {/* Tabs para modo de Horário */}
              <div className="inline-flex p-0.5 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setTimeMode('custom')}
                  className={`px-3 py-1 rounded-md font-medium text-[11px] transition-colors ${
                    timeMode === 'custom' ? 'bg-white text-emerald-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Personalizado (Escolher Dia e Hora)
                </button>
                <button
                  type="button"
                  onClick={() => setTimeMode('slot')}
                  className={`px-3 py-1 rounded-md font-medium text-[11px] transition-colors ${
                    timeMode === 'slot' ? 'bg-white text-emerald-700 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Horários Livres ({slotsLivres.length})
                </button>
              </div>
            </div>

            {/* MODO: Data e Horário Personalizado */}
            {timeMode === 'custom' && (
              <div className="p-4 bg-emerald-50/50 rounded-xl border border-emerald-200/70 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Data do Agendamento *</label>
                    <input
                      type="date"
                      required
                      value={customDate}
                      onChange={(e) => setCustomDate(e.target.value)}
                      className="w-full h-8.5 px-3 bg-white rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Horário Início *</label>
                    <input
                      type="time"
                      required
                      value={customIni}
                      onChange={(e) => setCustomIni(e.target.value)}
                      className="w-full h-8.5 px-3 bg-white rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-slate-700 block mb-1">Horário Término *</label>
                    <input
                      type="time"
                      required
                      value={customFim}
                      onChange={(e) => setCustomFim(e.target.value)}
                      className="w-full h-8.5 px-3 bg-white rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Advogado(a) / Orientador(a) *</label>
                  <select
                    value={customAdv}
                    onChange={(e) => setCustomAdv(e.target.value)}
                    className="w-full h-8.5 px-3 bg-white rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                  >
                    {advogadosList.map((adv, i) => (
                      <option key={i} value={adv}>{adv}</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="chk-criar-slot"
                    checked={criarSlotTambem}
                    onChange={(e) => setCriarSlotTambem(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
                  />
                  <label htmlFor="chk-criar-slot" className="text-slate-700 text-[11px] cursor-pointer">
                    Registrar também este horário na grade de Disponibilidade (como ocupado)
                  </label>
                </div>
              </div>
            )}

            {/* MODO: Selecionar de Slot Livre */}
            {timeMode === 'slot' && (
              <div className="space-y-2 p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                {slotsLivres.length === 0 ? (
                  <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
                    <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
                    <div>
                      Não há horários livres pré-cadastrados. Recomendamos utilizar a aba <b>"Personalizado (Escolher Dia e Hora)"</b> acima.
                    </div>
                  </div>
                ) : (
                  <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                    {slotsLivres.map((s) => {
                      const isSelected = selectedSlotId === s.id;
                      return (
                        <label
                          key={s.id}
                          className={`flex items-center justify-between p-2.5 rounded-lg border cursor-pointer transition-all ${
                            isSelected
                              ? 'border-emerald-600 bg-emerald-50/80 shadow-2xs font-semibold'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <input
                              type="radio"
                              name="slot_radio_manual"
                              value={s.id}
                              checked={isSelected}
                              onChange={() => setSelectedSlotId(s.id)}
                              className="w-3.5 h-3.5 text-emerald-600 focus:ring-emerald-500"
                            />
                            <div>
                              <div className="text-xs text-slate-900">
                                📅 <b>{s.data}</b> • ⏰ {s.ini} às {s.fim}
                              </div>
                              <div className="text-[10px] text-slate-500">
                                Advogado(a): {s.adv}
                              </div>
                            </div>
                          </div>
                          <span className="text-[9px] px-2 py-0.5 rounded font-bold uppercase bg-emerald-100 text-emerald-800">
                            Livre
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* SEÇÃO 3: DETALHES COMPLEMENTARES */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <label className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
              <Briefcase className="w-4 h-4 text-slate-600" />
              <span>3. Informações Complementares do Agendamento</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Status Inicial</label>
                <select
                  value={appointmentStatus}
                  onChange={(e) => setAppointmentStatus(e.target.value as AppointmentStatus)}
                  className="w-full h-8.5 px-3 bg-white rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                >
                  <option value="Agendado">Agendado</option>
                  <option value="Confirmado">Confirmado</option>
                  <option value="Pendente">Pendente</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Observações Internas (Opcional)</label>
                <input
                  type="text"
                  placeholder="Ex: Trazer documentos pessoais, certidão..."
                  value={observacoes}
                  onChange={(e) => setObservacoes(e.target.value)}
                  className="w-full h-8.5 px-3 bg-white rounded-lg border border-slate-200 text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

        </form>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-medium text-xs transition-colors"
          >
            Cancelar
          </button>
          
          <button
            type="submit"
            form="form-novo-agendamento"
            className="h-9 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs flex items-center gap-1.5 shadow-xs transition-colors"
          >
            <CalendarPlus className="w-3.5 h-3.5" />
            <span>Confirmar Agendamento</span>
          </button>
        </div>

      </div>
    </div>
  );
};
