import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  SystemState, 
  TabKey, 
  Person, 
  Priority, 
  AppointmentStatus, 
  SlotStatus, 
  Slot,
  Appointment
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
import { 
  initAuth, 
  googleSignIn, 
  logout, 
  getAccessToken 
} from './utils/googleAuth';
import { 
  fetchSheetValues, 
  appendRowToSheet 
} from './utils/googleSheets';
import { User } from 'firebase/auth';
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
import { ErrorBoundary } from './components/ErrorBoundary';
import { ManualScheduleModal } from './components/ManualScheduleModal';
import { NewSlotModal } from './components/NewSlotModal';
import { NewPersonModal } from './components/NewPersonModal';
import { GasExportModal } from './components/GasExportModal';
import { GoogleSheetsModal } from './components/GoogleSheetsModal';
import { NovoAgendamentoManualModal, NovoAgendamentoData } from './components/NovoAgendamentoManualModal';
import { BulkSlotsModal } from './components/BulkSlotsModal';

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

  // Google Workspace Auth State
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  // Modals state
  const [selectedPersonForDetail, setSelectedPersonForDetail] = useState<Person | null>(null);
  const [selectedPersonForSchedule, setSelectedPersonForSchedule] = useState<Person | null>(null);
  const [isNewSlotModalOpen, setIsNewSlotModalOpen] = useState<boolean>(false);
  const [isNewPersonModalOpen, setIsNewPersonModalOpen] = useState<boolean>(false);
  const [isGasExportModalOpen, setIsGasExportModalOpen] = useState<boolean>(false);
  const [isGoogleSheetsModalOpen, setIsGoogleSheetsModalOpen] = useState<boolean>(false);
  const [isNovoAgendamentoModalOpen, setIsNovoAgendamentoModalOpen] = useState<boolean>(false);
  const [isBulkSlotsModalOpen, setIsBulkSlotsModalOpen] = useState<boolean>(false);

  const toastTimerRef = useRef<NodeJS.Timeout | null>(null);
  const showToast = useCallback((text: string, type: 'info' | 'success' | 'warning' | 'error' = 'info') => {
    setToastMessage({ text, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 4500);
  }, []);

  // Initialize Firebase Auth listener
  useEffect(() => {
    const unsubscribe = initAuth(
      (authUser, token) => {
        setUser(authUser);
        setAccessToken(token);
      },
      () => {
        setUser(null);
        setAccessToken(null);
      }
    );
    return () => unsubscribe();
  }, []);

  // Save to localStorage on state changes
  useEffect(() => {
    try {
      localStorage.setItem(LS_STATE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('Falha ao persistir estado:', e);
    }
  }, [state]);

  const activeSpreadsheetId = state.config.spreadsheetId || SHEET_ID;
  const activeSheetTitle = state.config.sheetTitle || 'Respostas ao formulário 1';

  /**
   * Login with Google OAuth popup (includes Google Sheets & Drive scopes)
   */
  const handleLoginWithGoogle = async () => {
    try {
      showToast('Autenticando com sua Conta Google...', 'info');
      const res = await googleSignIn();
      if (res) {
        setUser(res.user);
        setAccessToken(res.accessToken);
        showToast(`Bem-vindo, ${res.user.displayName || res.user.email}! Conta Google vinculada com sucesso.`, 'success');
      }
    } catch (err: any) {
      console.error('Erro de login Google:', err);
      showToast('Falha na autenticação Google: ' + (err?.message || 'Cancelado pelo usuário'), 'error');
    }
  };

  /**
   * Logout from Google
   */
  const handleLogoutGoogle = async () => {
    try {
      await logout();
      setUser(null);
      setAccessToken(null);
      showToast('Desconectado da conta Google com sucesso.', 'info');
    } catch (err: any) {
      showToast('Erro ao desconectar: ' + err.message, 'error');
    }
  };

  /**
   * Sincronização com a Planilha Google Sheets (via Google Sheets API autenticada ou fallback CSV)
   */
  const handleSyncWithSheets = useCallback(async (silencioso = false) => {
    if (isSyncing) return;
    setIsSyncing(true);
    if (!silencioso) showToast('Sincronizando com a planilha Google Sheets...', 'info');

    try {
      let rows: string[][] = [];

      // Helper for fetch with timeout
      const fetchWithTimeout = async (url: string, options: RequestInit = {}, timeoutMs = 8000) => {
        const controller = new AbortController();
        const id = setTimeout(() => controller.abort(), timeoutMs);
        try {
          const response = await fetch(url, { ...options, signal: controller.signal });
          clearTimeout(id);
          return response;
        } catch (e) {
          clearTimeout(id);
          throw e;
        }
      };

      // 1. Try authenticated Google Sheets API v4 if accessToken is present
      const token = accessToken || await getAccessToken();
      if (token) {
        try {
          rows = await fetchSheetValues(activeSpreadsheetId, activeSheetTitle, token);
        } catch (apiErr) {
          console.warn('Google Sheets API falhou, tentando fallback CSV:', apiErr);
        }
      }

      // 2. Fallback to public CSV export endpoint if API call did not return rows
      if (!rows || rows.length < 2) {
        const urlCsv = `https://docs.google.com/spreadsheets/d/${activeSpreadsheetId}/export?format=csv&gid=${SHEET_GID}&t=${Date.now()}`;
        const proxyUrl = `https://corsproxy.io/?${encodeURIComponent(urlCsv)}`;

        let csvText: string | null = null;
        try {
          const resp = await fetchWithTimeout(proxyUrl, { cache: 'no-store' }, 5000);
          if (resp.ok) csvText = await resp.text();
        } catch (err) {
          console.warn('Proxy 1 falhou ou demorou:', err);
        }

        if (!csvText || csvText.includes('<html')) {
          try {
            const resp2 = await fetchWithTimeout(`https://api.allorigins.win/raw?url=${encodeURIComponent(urlCsv)}`, {}, 5000);
            if (resp2.ok) csvText = await resp2.text();
          } catch (err2) {
            console.warn('Proxy 2 falhou ou demorou:', err2);
          }
        }

        if (csvText && !csvText.includes('<html') && csvText.length > 50) {
          rows = parseCSVRobust(csvText);
        }
      }

      // 3. Process returned rows idempotently
      if (rows && rows.length >= 2) {
        const headers = rows[0].map(h => String(h || '').replace(/^\uFEFF/, '').trim());
        const records: Record<string, string>[] = [];

        for (let i = 1; i < rows.length; i++) {
          const r = rows[i];
          if (!r || r.length < 2) continue;
          const obj: Record<string, string> = {};
          headers.forEach((h, idx) => {
            if (h) obj[h] = r[idx] ? String(r[idx]).trim() : '';
          });
          records.push(obj);
        }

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
            showToast(`✅ Sincronizado com Google Sheets: ${novosCount} novos, ${atualizadosCount} atualizados (${records.length} total)`, 'success');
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
      } else {
        setState(prev => ({
          ...prev,
          meta: {
            ...prev.meta,
            lastSync: new Date().toISOString(),
            syncStatus: 'ONLINE',
            lastError: null
          }
        }));
        if (!silencioso) showToast('Sincronização concluída (sem novos registros).', 'success');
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
  }, [isSyncing, accessToken, activeSpreadsheetId, activeSheetTitle, showToast]);

  // Ciclo de sincronização automática
  useEffect(() => {
    handleSyncWithSheets(true);
    const intervalMs = (state.config.syncIntervalSeconds || 30) * 1000;
    const interval = setInterval(() => {
      handleSyncWithSheets(true);
    }, intervalMs);

    return () => clearInterval(interval);
  }, [state.config.syncIntervalSeconds, handleSyncWithSheets]);

  /**
   * Alterar Planilha ou Aba vinculada
   */
  const handleChangeSpreadsheet = (sheetId: string, sheetTitle: string) => {
    setState(prev => ({
      ...prev,
      config: {
        ...prev.config,
        spreadsheetId: sheetId,
        sheetTitle: sheetTitle
      }
    }));
  };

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
   * Agendamento Manual Simples (Pessoa selecionada previamente)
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
   * Criação Completa de Agendamento Manual (com escolha de dia, horário, dados do assistido e advogado)
   */
  const handleCreateNovoAgendamentoManual = async (data: NovoAgendamentoData) => {
    let targetPersonId = '';
    let personNome = '';
    let novasPessoas = [...state.pessoas];
    let novosSlots = [...state.slots];
    let slotId = '';
    let agData = '';
    let agIni = '';
    let agFim = '';
    let agAdv = '';

    // 1. Processar ou criar a Pessoa (Assistido)
    if (data.personMode === 'new' && data.newPerson) {
      const np = data.newPerson;
      const det = detectarArea(np.relato);
      const novaPessoa: Person = {
        id: 'p_' + Date.now(),
        idEstavel: 'man_' + Date.now() + '_' + np.nome.slice(0, 10),
        nome: np.nome,
        tel: np.tel,
        cpf: np.cpf,
        email: np.email,
        relato: np.relato,
        triagem: new Date().toISOString().slice(0, 10),
        prio: np.prio || 'Normal',
        status: 'Agendado',
        det: { area: np.area || det.area, palavras: det.palavras },
        raw: {
          'Nome completo': np.nome,
          'Telefone': np.tel,
          'CPF': np.cpf,
          'E-mail': np.email,
          'Relato': np.relato,
          'Área': np.area || det.area
        }
      };

      novasPessoas = [novaPessoa, ...novasPessoas];
      targetPersonId = novaPessoa.id;
      personNome = novaPessoa.nome;

      // Se conectado com Google Workspace, grava nova linha na planilha
      if (accessToken) {
        try {
          const row = [
            new Date().toLocaleDateString('pt-BR') + ' ' + new Date().toLocaleTimeString('pt-BR'),
            np.nome,
            np.tel || '',
            np.cpf || '',
            np.email || '',
            np.area || det.area,
            np.relato,
            np.prio || 'Normal',
            'Agendado'
          ];
          appendRowToSheet(activeSpreadsheetId, activeSheetTitle, row, accessToken).catch(e => console.warn('Erro sync Sheets:', e));
        } catch (e) {
          console.warn('Erro ao gravar no Google Sheets:', e);
        }
      }
    } else if (data.selectedPersonId) {
      targetPersonId = data.selectedPersonId;
      const exist = state.pessoas.find(p => p.id === targetPersonId);
      personNome = exist ? exist.nome : 'Assistido';
      novasPessoas = novasPessoas.map(p => p.id === targetPersonId ? { ...p, status: 'Agendado' } : p);
    }

    if (!targetPersonId) {
      showToast('Erro: Assistido não identificado.', 'error');
      return;
    }

    // 2. Processar Horário e Slot
    if (data.timeMode === 'slot' && data.selectedSlotId) {
      slotId = data.selectedSlotId;
      const existingSlot = state.slots.find(s => s.id === slotId);
      if (existingSlot) {
        agData = existingSlot.data;
        agIni = existingSlot.ini;
        agFim = existingSlot.fim;
        agAdv = existingSlot.adv;
        novosSlots = novosSlots.map(s => s.id === slotId ? { ...s, status: 'Ocupado' } : s);
      }
    } else if (data.timeMode === 'custom' && data.customData) {
      const cd = data.customData;
      slotId = 's_' + Date.now();
      agData = cd.data;
      agIni = cd.ini;
      agFim = cd.fim;
      agAdv = cd.adv;

      if (cd.criarSlotTambem) {
        const customSlot: Slot = {
          id: slotId,
          data: cd.data,
          ini: cd.ini,
          fim: cd.fim,
          adv: cd.adv,
          status: 'Ocupado'
        };
        novosSlots = [...novosSlots, customSlot];
      }
    }

    if (!agData || !agIni) {
      showToast('Erro: Data ou horário inválido.', 'error');
      return;
    }

    // 3. Criar o Agendamento (Appointment)
    const novoAgendamento: Appointment = {
      id: 'ag_' + Date.now(),
      pessoa_id: targetPersonId,
      slot_id: slotId,
      data: agData,
      ini: agIni,
      fim: agFim,
      adv: agAdv,
      tipo: data.tipo,
      status: data.status || 'Agendado'
    };

    setState(prev => ({
      ...prev,
      pessoas: novasPessoas,
      slots: novosSlots,
      ags: [novoAgendamento, ...prev.ags]
    }));

    setIsNovoAgendamentoModalOpen(false);
    showToast(`✅ Agendamento manual realizado com sucesso para ${personNome} em ${agData} às ${agIni}!`, 'success');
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
   * Cancelamento de Agendamento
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
   * Limpeza de duplicatas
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
   * Salvar Novo Slot Único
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
   * Salvar Lote de Novos Slots (Geração em Massa / Semestre)
   */
  const handleSaveBulkSlots = (newSlots: Slot[]) => {
    if (!newSlots || newSlots.length === 0) return;

    setState(prev => ({
      ...prev,
      slots: [...prev.slots, ...newSlots]
    }));

    showToast(`✨ ${newSlots.length} novos horários livres adicionados à grade com sucesso!`, 'success');
  };

  /**
   * Limpar Horários Livres (para resetar ou reorganizar a grade)
   */
  const handleClearFutureFreeSlots = () => {
    const livres = state.slots.filter(s => s && s.status === 'Livre').length;
    if (livres === 0) {
      showToast('Não há horários livres para limpar.', 'info');
      return;
    }

    try {
      if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
        const ok = window.confirm(`Deseja realmente remover todos os ${livres} horários livres da grade?`);
        if (!ok) return;
      }
    } catch {
      // If confirm is blocked by iframe sandbox, continue safely
    }

    setState(prev => ({
      ...prev,
      slots: prev.slots.filter(s => s && s.status !== 'Livre')
    }));

    showToast(`🧹 ${livres} horários livres removidos da grade.`, 'info');
  };

  /**
   * Salvar Nova Pessoa Manual (com gravação no Google Sheets se conectado)
   */
  const handleSaveNewPerson = async (personData: { nome: string; tel: string; cpf: string; email: string; relato: string }) => {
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

    // If connected to Google Workspace, append to Google Sheets
    if (accessToken) {
      try {
        const row = [
          new Date().toLocaleDateString('pt-BR') + ' ' + new Date().toLocaleTimeString('pt-BR'),
          personData.nome,
          personData.tel || '',
          personData.cpf || '',
          personData.email || '',
          det.area,
          personData.relato,
          'Normal',
          'Aguardando'
        ];
        await appendRowToSheet(activeSpreadsheetId, activeSheetTitle, row, accessToken);
        showToast('Gravado automaticamente na planilha Google Sheets!', 'success');
      } catch (err: any) {
        console.warn('Não foi possível gravar diretamente no Sheets:', err);
      }
    }
  };

  /**
   * Excluir Pessoa
   */
  const handleExcluirPessoa = (id: string) => {
    try {
      if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
        const ok = window.confirm('Deseja realmente excluir este cadastro da fila de espera?');
        if (!ok) return;
      }
    } catch {}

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
    <ErrorBoundary>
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
          onOpenSheetsModal={() => setIsGoogleSheetsModalOpen(true)}
          isSyncing={isSyncing}
          user={user}
          onLogin={handleLoginWithGoogle}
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
              onExcluirPessoa={handleExcluirPessoa}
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
              onOpenNovoAgendamento={() => setIsNovoAgendamentoModalOpen(true)}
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

          {/* DISPONIBILIDADE */}
          {currentTab === 'disponibilidade' && (
            <DisponibilidadeView
              slots={state.slots}
              agendamentos={state.ags}
              pessoas={state.pessoas}
              onOpenNewSlot={() => setIsNewSlotModalOpen(true)}
              onOpenBulkSlots={() => setIsBulkSlotsModalOpen(true)}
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
              onOpenSheetsModal={() => setIsGoogleSheetsModalOpen(true)}
              onChangeSyncInterval={handleChangeSyncInterval}
              user={user}
              onLogin={handleLoginWithGoogle}
              onLogout={handleLogoutGoogle}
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

      {/* Google Sheets & Drive Management Modal */}
      <GoogleSheetsModal
        isOpen={isGoogleSheetsModalOpen}
        onClose={() => setIsGoogleSheetsModalOpen(false)}
        user={user}
        accessToken={accessToken}
        onLogin={handleLoginWithGoogle}
        onLogout={handleLogoutGoogle}
        currentSpreadsheetId={activeSpreadsheetId}
        currentSheetName={activeSheetTitle}
        onChangeSpreadsheet={handleChangeSpreadsheet}
        state={state}
        onSyncNow={() => handleSyncWithSheets(false)}
        onShowToast={showToast}
      />

      {/* Novo Agendamento Manual Completo */}
      <NovoAgendamentoManualModal
        isOpen={isNovoAgendamentoModalOpen}
        onClose={() => setIsNovoAgendamentoModalOpen(false)}
        pessoas={state.pessoas}
        slots={state.slots}
        advogadosList={state.config.advogados || DEFAULT_ADVOGADOS}
        onConfirm={handleCreateNovoAgendamentoManual}
      />

      {/* Adicionar Horários / Disponibilidade em Massa (Semestre) */}
      <BulkSlotsModal
        isOpen={isBulkSlotsModalOpen}
        onClose={() => setIsBulkSlotsModalOpen(false)}
        existingSlots={state.slots}
        advogadosList={state.config.advogados || DEFAULT_ADVOGADOS}
        onSaveBulk={handleSaveBulkSlots}
        onClearFutureFreeSlots={handleClearFutureFreeSlots}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-[#002B5C] text-white px-6 py-3 rounded-full text-xs font-semibold shadow-2xl border border-blue-900/60 z-50 flex items-center gap-2.5 animate-in fade-in zoom-in duration-150">
          <span>{toastMessage.type === 'success' ? '✅' : toastMessage.type === 'error' ? '🔴' : toastMessage.type === 'warning' ? '⚠️' : 'ℹ️'}</span>
          <span>{toastMessage.text}</span>
        </div>
      )}

    </div>
    </ErrorBoundary>
  );
}
