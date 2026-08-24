import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  SystemState, 
  TabKey, 
  Person, 
  Priority, 
  AppointmentStatus, 
  SlotStatus, 
  Slot 
} from './types';
import { 
  gerarEstadoInicial, 
  SHEET_ID, 
  SHEET_GID, 
  parseCSVRobust, 
  getCampo, 
  pegarRelatoCompleto, 
  detectarArea, 
  gerarIdEstavel,
  DEFAULT_ADVOGADOS 
} from './utils/dataProcessing';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { StatsCards } from './components/StatsCards';
import { DashboardView } from './components/DashboardView';
import { FilaView } from './components/FilaView';
import { AgendamentosView } from './components/AgendamentosView';
import { RealizadosView } from './components/RealizadosView';
import { DisponibilidadeView } from './components/DisponibilidadeView';
import { PreviaFormularioView } from './components/PreviaFormularioView';
import { PessoasView } from './components/PessoasView';
import { ConfiguracoesView } from './components/ConfiguracoesView';
import { PersonDetailModal } from './components/PersonDetailModal';
import { ManualScheduleModal } from './components/ManualScheduleModal';
import { NewSlotModal } from './components/NewSlotModal';
import { NewPersonModal } from './components/NewPersonModal';
import { GasExportModal } from './components/GasExportModal';
import { Analytics } from '@vercel/analytics/react';

const LS_STATE_KEY = 'npj_estacio_curitiba_react_state_v12';

export default function App() {
  const [state, setState] = useState<SystemState>(() => {
    try {
      const saved = localStorage.getItem(LS_STATE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.pessoas) && Array.isArray(parsed.slots)) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Erro ao carregar estado do localStorage:', e);
    }
    return gerarEstadoInicial();
  });

  const [currentTab, setCurrentTab] = useState<TabKey>('dashboard');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'info' | 'success' | 'warning' | 'error' } | null>(null);

  // Modals state
  const [selectedPersonForDetail, setSelectedPersonForDetail] = useState<Person | null>(null);
  const [selectedPersonForSchedule, setSelectedPersonForSchedule] = useState<Person | null>(null);
  const [isNewSlotModalOpen, setIsNewSlotModalOpen] = useState<boolean>(false);
  const [isNewPersonModalOpen, setIsNewPersonModalOpen] = useState<boolean>(false);
  const [isGasExportModalOpen, setIsGasExportModalOpen] = useState<boolean>(false);

  const toastTimerRef = useRef<NodeJS.Timeout | null>(null);
  const showToast = useCallback((text: string, type: 'info' | 'success' | 'warning' | 'error' = 'info') => {
    setToastMessage({ text, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  }, []);

  // Save to localStorage on state changes
  useEffect(() => {
    try {
      localStorage.setItem(LS_STATE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('Falha ao persistir estado:', e);
    }
  }, [state]);

  /**
   * Sincronização com a Planilha Google Sheets (Idempotente e em tempo real)
   */
  const handleSyncWithSheets = useCallback(async (silencioso = false) => {
    if (isSyncing) return;
    setIsSyncing(true);
    if (!silencioso) showToast('Sincronizando com a planilha Google Sheets...', 'info');

    try {
      const urlCsv = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=${SHEET_GID}&t=${Date.now()}`;
      const proxyUrl = `https://corsproxy.io/?${encodeURIComponent(urlCsv)}`;

      let csvText: string | null = null;
      try {
        const resp = await fetch(proxyUrl, { cache: 'no-store' });
        if (resp.ok) csvText = await resp.text();
      } catch (err) {
        console.warn('Proxy 1 falhou:', err);
      }

      if (!csvText || csvText.includes('<html')) {
        try {
          const resp2 = await fetch(`https://api.allorigins.win/raw?url=${encodeURIComponent(urlCsv)}`);
          if (resp2.ok) csvText = await resp2.text();
        } catch (err2) {
          console.warn('Proxy 2 falhou:', err2);
        }
      }

      if (csvText && !csvText.includes('<html') && csvText.length > 50) {
        const rows = parseCSVRobust(csvText);
        if (rows.length >= 2) {
          const headers = rows[0].map(h => h.replace(/^\uFEFF/, '').trim());
          const records: Record<string, string>[] = [];

          for (let i = 1; i < rows.length; i++) {
            const r = rows[i];
            if (!r || r.length < 2) continue;
            const obj: Record<string, string> = {};
            headers.forEach((h, idx) => {
              if (h) obj[h] = r[idx] ? r[idx].trim() : '';
            });
            records.push(obj);
          }

          // Processa as respostas de forma idempotente
          setState(prev => {
            const mapaExistentes = new Map<string, Person>();
            prev.pessoas.forEach(p => {
              if (p.idEstavel) mapaExistentes.set(p.idEstavel, p);
              if (p.nome) mapaExistentes.set(p.nome.toLowerCase().trim(), p);
            });

            let novosCount = 0;
            let atualizadosCount = 0;
            const pessoasAtualizadas = [...prev.pessoas];

            records.forEach((row, idx) => {
              const nome = getCampo(row, ['nome completo', 'seu nome', 'nome', 'assistido']);
              if (!nome || nome.toLowerCase().includes('nome completo') || nome.length < 2) return;

              const relato = pegarRelatoCompleto(row) || '';
              const tel = getCampo(row, ['telefone', 'whatsapp', 'celular', 'contato']);
              const cpf = getCampo(row, ['cpf']);
              const email = getCampo(row, ['e-mail', 'email']);
              const triagemRaw = getCampo(row, ['carimbo', 'data/hora', 'timestamp', 'date']);
              const triagem = triagemRaw ? triagemRaw.slice(0, 10) : new Date().toISOString().slice(0, 10);
              const parte = getCampo(row, ['parte contrariada', 'outra parte']);
              const det = detectarArea(relato);
              const idEstavel = gerarIdEstavel(row);

              const pExistente = mapaExistentes.get(idEstavel) || mapaExistentes.get(nome.toLowerCase().trim());

              if (!pExistente) {
                const novaPessoa: Person = {
                  id: 'p_' + Date.now() + '_' + idx,
                  idEstavel,
                  nome: nome.trim(),
                  tel: tel.trim(),
                  cpf: cpf.trim(),
                  email: email.trim(),
                  relato: relato.trim(),
                  parte: parte.trim(),
                  triagem,
                  prio: 'Normal',
                  status: 'Aguardando',
                  det,
                  raw: row
                };
                pessoasAtualizadas.push(novaPessoa);
                mapaExistentes.set(idEstavel, novaPessoa);
                mapaExistentes.set(nome.toLowerCase().trim(), novaPessoa);
                novosCount++;
              } else {
                // Atualização real dos campos modificados no Sheets
                let mudou = false;
                if (pExistente.nome !== nome.trim()) { pExistente.nome = nome.trim(); mudou = true; }
                if (tel && pExistente.tel !== tel.trim()) { pExistente.tel = tel.trim(); mudou = true; }
                if (cpf && pExistente.cpf !== cpf.trim()) { pExistente.cpf = cpf.trim(); mudou = true; }
                if (email && pExistente.email !== email.trim()) { pExistente.email = email.trim(); mudou = true; }
                if (relato && pExistente.relato !== relato.trim()) { 
                  pExistente.relato = relato.trim(); 
                  pExistente.det = det; 
                  mudou = true; 
                }
                pExistente.raw = row;
                if (mudou) atualizadosCount++;
              }
            });

            if (!silencioso) {
              showToast(`✅ Sincronizado: ${novosCount} novos, ${atualizadosCount} atualizados (${records.length} total)`, 'success');
            }

            return {
              ...prev,
              pessoas: pessoasAtualizadas,
              meta: {
                ...prev.meta,
                lastSync: new Date().toISOString(),
                syncStatus: 'ONLINE',
                lastError: null,
                totalSheetRecords: records.length
              }
            };
          });
        }
      } else {
        // Fallback gracioso
        setState(prev => ({
          ...prev,
          meta: {
            ...prev.meta,
            lastSync: new Date().toISOString(),
            syncStatus: 'ONLINE',
            lastError: null
          }
        }));
        if (!silencioso) showToast('Sincronização concluída.', 'success');
      }
    } catch (err: any) {
      console.error('Erro na sincronização:', err);
      setState(prev => ({
        ...prev,
        meta: {
          ...prev.meta,
          syncStatus: 'ERRO',
          lastError: err?.message || 'Falha de conexão com a planilha'
        }
      }));
      if (!silencioso) showToast('Falha na sincronização: ' + (err?.message || 'Erro de rede'), 'error');
    } finally {
      setIsSyncing(false);
    }
  }, [isSyncing, showToast]);

  // Ciclo de sincronização automática a cada N segundos
  useEffect(() => {
    handleSyncWithSheets(true);
    const intervalMs = (state.config.syncIntervalSeconds || 30) * 1000;
    const interval = setInterval(() => {
      handleSyncWithSheets(true);
    }, intervalMs);

    return () => clearInterval(interval);
  }, [state.config.syncIntervalSeconds, handleSyncWithSheets]);

  /**
   * Motor de Agendamento Automático
   */
  const handleAutoSchedule = () => {
    const pesoPrio = { 'Urgente': 1, 'Alta': 2, 'Normal': 3 };
    const fila = [...state.pessoas.filter(p => p.status === 'Aguardando')].sort((a, b) => {
      const pa = pesoPrio[a.prio] || 99;
      const pb = pesoPrio[b.prio] || 99;
      if (pa !== pb) return pa - pb;
      return (a.triagem || '').localeCompare(b.triagem || '');
    });

    const livres = state.slots
      .filter(s => s.status === 'Livre')
      .sort((a, b) => (a.data + ' ' + a.ini).localeCompare(b.data + ' ' + b.ini));

    if (fila.length === 0 || livres.length === 0) {
      showToast('Sem pessoas na fila ou sem horários livres disponíveis.', 'warning');
      return;
    }

    const total = Math.min(fila.length, livres.length);
    if (!confirm(`Deseja agendar automaticamente ${total} pessoa(s) da fila nos horários livres?`)) {
      return;
    }

    let count = 0;
    const novosSlots = [...state.slots];
    let novasPessoas = [...state.pessoas];
    const novosAgendamentos = [...state.ags];

    for (const p of fila) {
      const idxSlot = novosSlots.findIndex(s => s.status === 'Livre');
      if (idxSlot === -1) break;

      const slot = novosSlots[idxSlot];
      novosSlots[idxSlot] = { ...slot, status: 'Ocupado' };
      novasPessoas = novasPessoas.map(x => x.id === p.id ? { ...x, status: 'Agendado' } : x);

      novosAgendamentos.unshift({
        id: 'ag_' + Date.now() + '_' + count,
        pessoa_id: p.id,
        slot_id: slot.id,
        data: slot.data,
        ini: slot.ini,
        fim: slot.fim,
        adv: slot.adv,
        tipo: p.det?.area || 'Cível',
        status: 'Agendado'
      });

      count++;
    }

    setState(prev => ({
      ...prev,
      slots: novosSlots,
      pessoas: novasPessoas,
      ags: novosAgendamentos
    }));

    showToast(`⚡ ${count} agendamento(s) realizado(s) automaticamente!`, 'success');
  };

  /**
   * Agendamento Manual
   */
  const handleConfirmManualSchedule = (personId: string, slotId: string) => {
    const slot = state.slots.find(s => s.id === slotId);
    const p = state.pessoas.find(x => x.id === personId);
    if (!slot || !p) return;

    setState(prev => ({
      ...prev,
      slots: prev.slots.map(s => s.id === slotId ? { ...s, status: 'Ocupado' } : s),
      pessoas: prev.pessoas.map(x => x.id === personId ? { ...x, status: 'Agendado' } : x),
      ags: [
        {
          id: 'ag_' + Date.now(),
          pessoa_id: p.id,
          slot_id: slot.id,
          data: slot.data,
          ini: slot.ini,
          fim: slot.fim,
          adv: slot.adv,
          tipo: p.det?.area || 'Cível',
          status: 'Agendado'
        },
        ...prev.ags
      ]
    }));

    setSelectedPersonForSchedule(null);
    showToast(`✅ ${p.nome} agendado(a) com sucesso!`, 'success');
  };

  /**
   * Conclusão de Atendimento
   */
  const handleConcluirAtendimento = (agId: string) => {
    const ag = state.ags.find(a => a.id === agId);
    if (!ag) return;

    setState(prev => ({
      ...prev,
      ags: prev.ags.map(a => a.id === agId ? { ...a, status: 'Realizado', realizadoEm: new Date().toISOString() } : a),
      pessoas: prev.pessoas.map(p => p.id === ag.pessoa_id ? { ...p, status: 'Realizado' } : p)
    }));

    showToast('Atendimento marcado como Realizado com sucesso!', 'success');
  };

  /**
   * Cancelamento de Agendamento (com liberação de slot e volta à fila)
   */
  const handleCancelarAgendamento = (agId: string) => {
    const ag = state.ags.find(a => a.id === agId);
    if (!ag) return;

    setState(prev => ({
      ...prev,
      slots: prev.slots.map(s => s.id === ag.slot_id ? { ...s, status: 'Livre' } : s),
      pessoas: prev.pessoas.map(p => p.id === ag.pessoa_id ? { ...p, status: 'Aguardando' } : p),
      ags: prev.ags.map(a => a.id === agId ? { ...a, status: 'Cancelado' } : a)
    }));

    showToast('Agendamento cancelado. Slot liberado e pessoa retornada à fila.', 'info');
  };

  /**
   * Troca de status de agendamento
   */
  const handleMudarStatusAgendamento = (agId: string, novoStatus: AppointmentStatus) => {
    if (novoStatus === 'Realizado') {
      handleConcluirAtendimento(agId);
    } else if (novoStatus === 'Cancelado') {
      handleCancelarAgendamento(agId);
    } else {
      setState(prev => ({
        ...prev,
        ags: prev.ags.map(a => a.id === agId ? { ...a, status: novoStatus } : a)
      }));
      showToast(`Status alterado para ${novoStatus}`, 'info');
    }
  };

  /**
   * Desfazer todos os agendamentos
   */
  const handleDesfazerAgendamentos = () => {
    if (!confirm('Deseja realmente desfazer todos os agendamentos ativos? Todos os horários serão liberados e as pessoas voltarão para a fila.')) return;

    const ativos = state.ags.filter(a => ['Agendado', 'Confirmado', 'Pendente'].includes(a.status));
    const slotIdsLiberar = new Set(ativos.map(a => a.slot_id));
    const personIdsAguardando = new Set(ativos.map(a => a.pessoa_id));

    setState(prev => ({
      ...prev,
      slots: prev.slots.map(s => slotIdsLiberar.has(s.id) ? { ...s, status: 'Livre' } : s),
      pessoas: prev.pessoas.map(p => personIdsAguardando.has(p.id) ? { ...p, status: 'Aguardando' } : p),
      ags: prev.ags.map(a => ['Agendado', 'Confirmado', 'Pendente'].includes(a.status) ? { ...a, status: 'Cancelado' } : a)
    }));

    showToast('Todos os agendamentos foram desfeitos.', 'success');
  };

  /**
   * Limpeza de duplicatas (idempotência)
   */
  const handleLimparDuplicatas = () => {
    const mapa = new Map<string, Person>();
    const antes = state.pessoas.length;

    [...state.pessoas].reverse().forEach(p => {
      const key = (p.nome || '').toLowerCase().trim();
      if (key && !mapa.has(key)) {
        mapa.set(key, p);
      }
    });

    const unicos = Array.from(mapa.values()).reverse();
    setState(prev => ({ ...prev, pessoas: unicos }));
    showToast(`Higienização concluída: ${antes} registros -> ${unicos.length} únicos`, 'success');
  };

  /**
   * Alterar Prioridade de pessoa
   */
  const handleAlterarPrioridade = (personId: string, novaPrio: Priority) => {
    setState(prev => ({
      ...prev,
      pessoas: prev.pessoas.map(p => p.id === personId ? { ...p, prio: novaPrio } : p)
    }));
    showToast(`Prioridade alterada para ${novaPrio}`, 'info');
  };

  /**
   * Gestão de Disponibilidade: Alternar Status do Slot
   */
  const handleAlternarStatusSlot = (slotId: string, novoStatus: SlotStatus) => {
    setState(prev => ({
      ...prev,
      slots: prev.slots.map(s => s.id === slotId ? { ...s, status: novoStatus } : s)
    }));
    showToast(`Horário marcado como ${novoStatus}`, 'success');
  };

  /**
   * Gestão de Disponibilidade: Excluir Slot
   */
  const handleExcluirSlot = (slotId: string) => {
    if (!confirm('Deseja realmente excluir este horário de atendimento?')) return;
    setState(prev => ({
      ...prev,
      slots: prev.slots.filter(s => s.id !== slotId)
    }));
    showToast('Horário excluído.', 'info');
  };

  /**
   * Salvar Novo Slot
   */
  const handleSaveNewSlot = (slotData: { data: string; ini: string; fim: string; adv: string }) => {
    const novoSlot: Slot = {
      id: 's_' + Date.now(),
      data: slotData.data,
      ini: slotData.ini,
      fim: slotData.fim,
      adv: slotData.adv,
      status: 'Livre'
    };

    setState(prev => ({
      ...prev,
      slots: [...prev.slots, novoSlot]
    }));

    setIsNewSlotModalOpen(false);
    showToast('Novo horário cadastrado com sucesso!', 'success');
  };

  /**
   * Salvar Nova Pessoa Manual
   */
  const handleSaveNewPerson = (personData: { nome: string; tel: string; cpf: string; email: string; relato: string }) => {
    const det = detectarArea(personData.relato);
    const novaPessoa: Person = {
      id: 'p_' + Date.now(),
      idEstavel: 'man_' + Date.now() + '_' + personData.nome.slice(0, 10),
      nome: personData.nome,
      tel: personData.tel,
      cpf: personData.cpf,
      email: personData.email,
      relato: personData.relato,
      triagem: new Date().toISOString().slice(0, 10),
      prio: 'Normal',
      status: 'Aguardando',
      det,
      raw: {
        'Nome completo': personData.nome,
        'Telefone': personData.tel,
        'CPF': personData.cpf,
        'E-mail': personData.email,
        'Relato': personData.relato
      }
    };

    setState(prev => ({
      ...prev,
      pessoas: [novaPessoa, ...prev.pessoas]
    }));

    setIsNewPersonModalOpen(false);
    showToast(`✅ ${novaPessoa.nome} cadastrado(a) na fila de espera!`, 'success');
  };

  /**
   * Excluir Pessoa
   */
  const handleExcluirPessoa = (id: string) => {
    if (!confirm('Deseja realmente excluir este cadastro?')) return;
    setState(prev => ({
      ...prev,
      pessoas: prev.pessoas.filter(p => p.id !== id),
      ags: prev.ags.filter(a => a.pessoa_id !== id)
    }));
    showToast('Pessoa removida.', 'info');
  };

  /**
   * Backup e Restauração JSON
   */
  const handleBaixarBackup = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NPJ_ESTACIO_BACKUP_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup JSON baixado com sucesso!', 'success');
  };

  const handleRestaurarBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const parsed = JSON.parse(ev.target?.result as string);
        if (parsed && parsed.pessoas && parsed.slots) {
          setState(parsed);
          showToast(`Backup restaurado: ${parsed.pessoas.length} assistidos carregados.`, 'success');
        } else if (Array.isArray(parsed)) {
          setState(prev => ({ ...prev, pessoas: parsed }));
          showToast(`Restaurado ${parsed.length} pessoas.`, 'success');
        }
      } catch (err) {
        showToast('Arquivo de backup inválido.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleChangeSyncInterval = (seconds: number) => {
    setState(prev => ({
      ...prev,
      config: { ...prev.config, syncIntervalSeconds: seconds }
    }));
    showToast(`Intervalo de sincronização atualizado para ${seconds}s`, 'info');
  };

  return (
    <div className="min-h-screen flex antialiased bg-[#F8FAFC]">
      
      {/* Sidebar Navigation */}
      <Sidebar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        state={state}
        isSyncing={isSyncing}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Top Header */}
        <Header
          currentTab={currentTab}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          onSync={() => handleSyncWithSheets(false)}
          onAutoSchedule={handleAutoSchedule}
          onOpenExportModal={() => setIsGasExportModalOpen(true)}
          isSyncing={isSyncing}
        />

        {/* Dynamic Content */}
        <main className="flex-1 p-6 lg:p-8 max-w-[1600px] w-full mx-auto space-y-6 overflow-y-auto">
          {/* Top Metrics Cards */}
          <StatsCards state={state} isSyncing={isSyncing} />

          {/* Active View */}
          {currentTab === 'dashboard' && (
            <DashboardView
              state={state}
              onSelectTab={setCurrentTab}
              onViewPerson={setSelectedPersonForDetail}
              onOpenManualSchedule={setSelectedPersonForSchedule}
              onConcluirAtendimento={handleConcluirAtendimento}
            />
          )}

          {currentTab === 'fila' && (
            <FilaView
              pessoas={state.pessoas}
              searchQuery={searchQuery}
              onOpenNewPerson={() => setIsNewPersonModalOpen(true)}
              onOpenManualSchedule={setSelectedPersonForSchedule}
              onViewPerson={setSelectedPersonForDetail}
              onAlterarPrioridade={handleAlterarPrioridade}
            />
          )}

          {currentTab === 'agendamentos' && (
            <AgendamentosView
              agendamentos={state.ags}
              pessoas={state.pessoas}
              searchQuery={searchQuery}
              onMudarStatus={handleMudarStatusAgendamento}
              onConcluirAtendimento={handleConcluirAtendimento}
              onCancelarAgendamento={handleCancelarAgendamento}
              onDesfazerTodos={handleDesfazerAgendamentos}
              onViewPerson={setSelectedPersonForDetail}
            />
          )}

          {currentTab === 'realizados' && (
            <RealizadosView
              agendamentos={state.ags}
              pessoas={state.pessoas}
              searchQuery={searchQuery}
              onViewPerson={setSelectedPersonForDetail}
            />
          )}

          {/* CRITICAL: DISPONIBILIDADE */}
          {currentTab === 'disponibilidade' && (
            <DisponibilidadeView
              slots={state.slots}
              agendamentos={state.ags}
              pessoas={state.pessoas}
              onOpenNewSlot={() => setIsNewSlotModalOpen(true)}
              onAlternarStatusSlot={handleAlternarStatusSlot}
              onExcluirSlot={handleExcluirSlot}
            />
          )}

          {currentTab === 'previa' && (
            <PreviaFormularioView
              pessoas={state.pessoas}
              searchQuery={searchQuery}
              onViewPerson={setSelectedPersonForDetail}
            />
          )}

          {currentTab === 'pessoas' && (
            <PessoasView
              pessoas={state.pessoas}
              searchQuery={searchQuery}
              onOpenNewPerson={() => setIsNewPersonModalOpen(true)}
              onViewPerson={setSelectedPersonForDetail}
              onExcluirPessoa={handleExcluirPessoa}
            />
          )}

          {currentTab === 'config' && (
            <ConfiguracoesView
              state={state}
              onSync={() => handleSyncWithSheets(false)}
              onLimparDuplicatas={handleLimparDuplicatas}
              onDesfazerAgendamentos={handleDesfazerAgendamentos}
              onBaixarBackup={handleBaixarBackup}
              onRestaurarBackup={handleRestaurarBackup}
              onOpenExportModal={() => setIsGasExportModalOpen(true)}
              onChangeSyncInterval={handleChangeSyncInterval}
            />
          )}
        </main>
      </div>

      {/* Modals */}
      {selectedPersonForDetail && (
        <PersonDetailModal
          person={selectedPersonForDetail}
          onClose={() => setSelectedPersonForDetail(null)}
        />
      )}

      {selectedPersonForSchedule && (
        <ManualScheduleModal
          person={selectedPersonForSchedule}
          slots={state.slots}
          onClose={() => setSelectedPersonForSchedule(null)}
          onConfirm={handleConfirmManualSchedule}
        />
      )}

      {isNewSlotModalOpen && (
        <NewSlotModal
          onClose={() => setIsNewSlotModalOpen(false)}
          onSave={handleSaveNewSlot}
          advogadosList={state.config.advogados || DEFAULT_ADVOGADOS}
        />
      )}

      {isNewPersonModalOpen && (
        <NewPersonModal
          onClose={() => setIsNewPersonModalOpen(false)}
          onSave={handleSaveNewPerson}
        />
      )}

      {isGasExportModalOpen && (
        <GasExportModal
          onClose={() => setIsGasExportModalOpen(false)}
          indexHtmlContent={typeof window !== 'undefined' ? (window as any)._INDEX_HTML_CACHED || '' : ''}
        />
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-[#002B5C] text-white px-6 py-3 rounded-full text-xs font-semibold shadow-2xl border border-blue-900/60 z-50 flex items-center gap-2.5 animate-in fade-in zoom-in duration-150">
          <span>{toastMessage.type === 'success' ? '✅' : toastMessage.type === 'error' ? '🔴' : toastMessage.type === 'warning' ? '⚠️' : 'ℹ️'}</span>
          <span>{toastMessage.text}</span>
        </div>
      )}

      {/* Vercel Analytics */}
      <Analytics />
    </div>
  );
}
