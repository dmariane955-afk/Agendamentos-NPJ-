import React, { useState, useMemo } from 'react';
import { ContactRecord, Person, Appointment } from '../types';
import { HISTORICAL_CONTACTS_DATA } from '../data/historicalContacts';
import { 
  Phone, 
  MessageSquare, 
  Search, 
  UserPlus, 
  Download, 
  Filter, 
  BookUser, 
  History, 
  UserCheck, 
  Copy, 
  Check, 
  Trash2, 
  Edit3, 
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Printer
} from 'lucide-react';

interface ContatosViewProps {
  pessoas: Person[];
  agendamentos: Appointment[];
  contatosCustom?: ContactRecord[];
  searchQuery: string;
  onAddCustomContact?: (contato: Omit<ContactRecord, 'id'>) => void;
  onEditCustomContact?: (contato: ContactRecord) => void;
  onDeleteCustomContact?: (id: string) => void;
  onViewPerson?: (person: Person) => void;
}

export const ContatosView: React.FC<ContatosViewProps> = ({
  pessoas = [],
  agendamentos = [],
  contatosCustom = [],
  searchQuery: externalSearchQuery = '',
  onAddCustomContact,
  onEditCustomContact,
  onDeleteCustomContact,
  onViewPerson
}) => {
  const [localSearch, setLocalSearch] = useState<string>('');
  const [filtroOrigem, setFiltroOrigem] = useState<string>('todos');
  const [filtroArea, setFiltroArea] = useState<string>('todas');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isNewContactModalOpen, setIsNewContactModalOpen] = useState<boolean>(false);
  const [editingContact, setEditingContact] = useState<ContactRecord | null>(null);
  const [selectedContactDetail, setSelectedContactDetail] = useState<ContactRecord | null>(null);

  // Form states
  const [formNome, setFormNome] = useState('');
  const [formTelefone, setFormTelefone] = useState('');
  const [formAssunto, setFormAssunto] = useState('');
  const [formResponsavel, setFormResponsavel] = useState('');
  const [formObs, setFormObs] = useState('');

  // Paginação
  const [paginaAtual, setPaginaAtual] = useState<number>(1);
  const ITENS_POR_PAGINA = 24;

  const query = (localSearch || externalSearchQuery).toLowerCase().trim();

  // Consolidação de contatos de todas as origens
  const todosContatos = useMemo<ContactRecord[]>(() => {
    const lista: ContactRecord[] = [];

    // 1. Contatos Atuais (derivados de pessoas do sistema)
    const pessoaMap = new Map<string, Person>();
    pessoas.forEach(p => { if (p && p.id) pessoaMap.set(p.id, p); });

    // Mapear agendamentos ativos por pessoa
    const agPorPessoa = new Map<string, Appointment>();
    agendamentos.forEach(a => {
      if (a && a.pessoa_id) {
        agPorPessoa.set(a.pessoa_id, a);
      }
    });

    pessoas.forEach(p => {
      if (!p) return;
      const ag = agPorPessoa.get(p.id);
      let statusStr = p.status || 'Aguardando';
      let orientador = ag ? ag.adv : undefined;

      lista.push({
        id: `pessoa-${p.id}`,
        nome: p.nome || 'Sem Nome',
        telefone: p.tel || '',
        assuntoOuArea: p.det?.area || (p.raw && p.raw['Área']) || 'Geral',
        responsavelOuOrientador: orientador,
        observacoes: p.relato ? p.relato.slice(0, 120) : '',
        origem: 'Atual (Fila/Agendamento)',
        statusAtual: statusStr,
        cpf: p.cpf,
        email: p.email,
        pessoaIdOriginal: p.id
      });
    });

    // 2. Contatos Históricos do NPJ fornecidos
    HISTORICAL_CONTACTS_DATA.forEach((h, idx) => {
      lista.push({
        id: `hist-${idx}-${h.nome.replace(/\s+/g, '_').toLowerCase().slice(0, 15)}`,
        nome: h.nome,
        telefone: h.telefone,
        assuntoOuArea: h.assuntoOuArea || 'Geral',
        responsavelOuOrientador: h.responsavelOuOrientador,
        observacoes: h.observacoes,
        origem: 'Histórico NPJ',
        statusAtual: 'Histórico'
      });
    });

    // 3. Contatos cadastrados manualmente
    if (Array.isArray(contatosCustom)) {
      contatosCustom.forEach(c => {
        if (c) lista.push(c);
      });
    }

    return lista;
  }, [pessoas, agendamentos, contatosCustom]);

  // Áreas presentes para filtro
  const areasUnicas = useMemo(() => {
    const s = new Set<string>();
    todosContatos.forEach(c => {
      if (c && c.assuntoOuArea) {
        // simplifica area
        const a = c.assuntoOuArea.split('/')[0].trim();
        if (a) s.add(a);
      }
    });
    return Array.from(s).sort();
  }, [todosContatos]);

  // Filtragem dos contatos
  const contatosFiltrados = useMemo(() => {
    return todosContatos.filter(c => {
      // Filtro de Busca
      if (query) {
        const matchNome = (c.nome || '').toLowerCase().includes(query);
        const matchTel = (c.telefone || '').toLowerCase().includes(query);
        const matchArea = (c.assuntoOuArea || '').toLowerCase().includes(query);
        const matchResp = (c.responsavelOuOrientador || '').toLowerCase().includes(query);
        const matchObs = (c.observacoes || '').toLowerCase().includes(query);
        const matchCpf = (c.cpf || '').toLowerCase().includes(query);
        if (!matchNome && !matchTel && !matchArea && !matchResp && !matchObs && !matchCpf) {
          return false;
        }
      }

      // Filtro de Origem
      if (filtroOrigem === 'atuais' && c.origem !== 'Atual (Fila/Agendamento)') return false;
      if (filtroOrigem === 'historico' && c.origem !== 'Histórico NPJ') return false;
      if (filtroOrigem === 'manual' && c.origem !== 'Manual') return false;

      // Filtro de Área
      if (filtroArea !== 'todas') {
        const a = (c.assuntoOuArea || '').toLowerCase();
        if (!a.includes(filtroArea.toLowerCase())) return false;
      }

      return true;
    });
  }, [todosContatos, query, filtroOrigem, filtroArea]);

  // Paginação
  const totalPaginas = Math.max(1, Math.ceil(contatosFiltrados.length / ITENS_POR_PAGINA));
  const paginaCorrigida = Math.min(paginaAtual, totalPaginas);
  const contatosExibidos = useMemo(() => {
    const inicio = (paginaCorrigida - 1) * ITENS_POR_PAGINA;
    return contatosFiltrados.slice(inicio, inicio + ITENS_POR_PAGINA);
  }, [contatosFiltrados, paginaCorrigida]);

  // Contadores
  const totalGeral = todosContatos.length;
  const totalAtuais = todosContatos.filter(c => c.origem === 'Atual (Fila/Agendamento)').length;
  const totalHistorico = todosContatos.filter(c => c.origem === 'Histórico NPJ').length;

  // Funções Utilitárias para Contato
  const formatarNumeroParaWhatsapp = (tel: string) => {
    if (!tel) return '';
    // Pega apenas dígitos do primeiro número caso haja múltiplos
    const primeiroNumero = tel.split('/')[0].split('(')[0].replace(/\D/g, '');
    if (primeiroNumero.length >= 8) {
      if (primeiroNumero.startsWith('55')) return primeiroNumero;
      if (primeiroNumero.length === 10 || primeiroNumero.length === 11) return `55${primeiroNumero}`;
      if (primeiroNumero.length === 8 || primeiroNumero.length === 9) return `5541${primeiroNumero}`;
      return `55${primeiroNumero}`;
    }
    return '';
  };

  const handleCopiarTelefone = (id: string, tel: string) => {
    if (!tel) return;
    try {
      navigator.clipboard.writeText(tel);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // fallback
    }
  };

  const handleExportarCSV = () => {
    const headers = ['Nome', 'Telefone', 'Área/Assunto', 'Responsável/Orientador', 'Origem', 'Status', 'Observações'];
    const rows = contatosFiltrados.map(c => [
      `"${(c.nome || '').replace(/"/g, '""')}"`,
      `"${(c.telefone || '').replace(/"/g, '""')}"`,
      `"${(c.assuntoOuArea || '').replace(/"/g, '""')}"`,
      `"${(c.responsavelOuOrientador || '').replace(/"/g, '""')}"`,
      `"${(c.origem || '').replace(/"/g, '""')}"`,
      `"${(c.statusAtual || '').replace(/"/g, '""')}"`,
      `"${(c.observacoes || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows.map(r => r.join(';'))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `contatos_npj_estacio_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSalvarNovoOuEditado = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formNome.trim() || !formTelefone.trim()) return;

    if (editingContact && onEditCustomContact) {
      onEditCustomContact({
        ...editingContact,
        nome: formNome.trim(),
        telefone: formTelefone.trim(),
        assuntoOuArea: formAssunto.trim() || 'Cível',
        responsavelOuOrientador: formResponsavel.trim() || undefined,
        observacoes: formObs.trim() || undefined
      });
    } else if (onAddCustomContact) {
      onAddCustomContact({
        nome: formNome.trim(),
        telefone: formTelefone.trim(),
        assuntoOuArea: formAssunto.trim() || 'Cível',
        responsavelOuOrientador: formResponsavel.trim() || undefined,
        observacoes: formObs.trim() || undefined,
        origem: 'Manual',
        statusAtual: 'Cadastrado'
      });
    }

    setFormNome('');
    setFormTelefone('');
    setFormAssunto('');
    setFormResponsavel('');
    setFormObs('');
    setEditingContact(null);
    setIsNewContactModalOpen(false);
  };

  const handleAbrirEdicao = (c: ContactRecord) => {
    setEditingContact(c);
    setFormNome(c.nome);
    setFormTelefone(c.telefone);
    setFormAssunto(c.assuntoOuArea || '');
    setFormResponsavel(c.responsavelOuOrientador || '');
    setFormObs(c.observacoes || '');
    setIsNewContactModalOpen(true);
  };

  return (
    <div className="space-y-5">
      {/* Banner de Estatísticas e Ações Rápidas */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                <BookUser className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Diretório Unificado de Contatos (NPJ Estácio)</h3>
                <p className="text-xs text-slate-500">
                  Agenda completa com todos os assistidos atuais e histórico de atendimentos anteriores.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleExportarCSV}
              className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-2 transition-colors shadow-2xs cursor-pointer"
              title="Baixar lista completa em arquivo CSV para Excel"
            >
              <Download className="w-4 h-4 text-slate-500" />
              <span>Exportar Excel/CSV</span>
            </button>

            <button
              onClick={() => {
                setEditingContact(null);
                setFormNome('');
                setFormTelefone('');
                setFormAssunto('');
                setFormResponsavel('');
                setFormObs('');
                setIsNewContactModalOpen(true);
              }}
              className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>+ Novo Contato</span>
            </button>
          </div>
        </div>

        {/* Barra de Filtros e Busca */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-3 border-t border-slate-100 items-center">
          {/* Campo de Busca Rápida */}
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => { setLocalSearch(e.target.value); setPaginaAtual(1); }}
              placeholder="Buscar por nome, telefone, assunto ou responsável..."
              className="w-full h-9 pl-9 pr-3 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800"
            />
          </div>

          {/* Filtro por Origem */}
          <div className="md:col-span-3">
            <select
              value={filtroOrigem}
              onChange={(e) => { setFiltroOrigem(e.target.value); setPaginaAtual(1); }}
              className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
            >
              <option value="todos">Todas as Origens ({totalGeral})</option>
              <option value="atuais">🟢 Atuais (Fila / Agendados / Realizados) ({totalAtuais})</option>
              <option value="historico">🏛️ Histórico de Atendimentos Anteriores ({totalHistorico})</option>
              <option value="manual">✏️ Cadastrados Manualmente</option>
            </select>
          </div>

          {/* Filtro por Área */}
          <div className="md:col-span-2">
            <select
              value={filtroArea}
              onChange={(e) => { setFiltroArea(e.target.value); setPaginaAtual(1); }}
              className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
            >
              <option value="todas">Todas as Áreas</option>
              {areasUnicas.map(a => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>

          {/* Badges de Contagem */}
          <div className="md:col-span-2 flex items-center justify-end gap-1.5 text-[11px] text-slate-600">
            <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-semibold border border-blue-100">
              <b>{contatosFiltrados.length}</b> encontrados
            </span>
          </div>
        </div>
      </div>

      {/* Grid de Cards de Contatos */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
        {contatosFiltrados.length === 0 ? (
          <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 text-xs space-y-3">
            <BookUser className="w-10 h-10 text-slate-300 mx-auto" />
            <p>Nenhum contato encontrado com os critérios de busca.</p>
            <button
              onClick={() => { setLocalSearch(''); setFiltroOrigem('todos'); setFiltroArea('todas'); }}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-medium text-xs transition-colors cursor-pointer"
            >
              Limpar Filtros
            </button>
          </div>
        ) : (
          contatosExibidos.map((c) => {
            const isAtual = c.origem === 'Atual (Fila/Agendamento)';
            const waNumber = formatarNumeroParaWhatsapp(c.telefone);
            const isCopied = copiedId === c.id;

            return (
              <div
                key={c.id}
                className="bg-white rounded-2xl border border-slate-200 hover:border-blue-300 hover:shadow-md transition-all p-4 flex flex-col justify-between space-y-3"
              >
                <div>
                  {/* Top Header do Card: Tag e Ações Rápidas */}
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        isAtual
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-700 border border-slate-200'
                      }`}
                    >
                      {isAtual ? <UserCheck className="w-3 h-3" /> : <History className="w-3 h-3" />}
                      <span>{isAtual ? `Atual (${c.statusAtual || 'Fila'})` : 'Histórico'}</span>
                    </span>

                    {c.assuntoOuArea && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-100 truncate max-w-[120px]">
                        {c.assuntoOuArea}
                      </span>
                    )}
                  </div>

                  {/* Nome do Assistido */}
                  <div className="mt-2.5">
                    <h4 className="text-xs font-bold text-slate-900 leading-snug line-clamp-2" title={c.nome}>
                      {c.nome}
                    </h4>
                  </div>

                  {/* Telefone / Contato */}
                  <div className="mt-2 p-2 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 min-w-0">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate select-all" title={c.telefone}>
                        {c.telefone || 'Sem telefone'}
                      </span>
                    </div>

                    <button
                      onClick={() => handleCopiarTelefone(c.id, c.telefone)}
                      title="Copiar número"
                      className="p-1 text-slate-400 hover:text-blue-600 transition-colors cursor-pointer shrink-0"
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  {/* Detalhes Adicionais: Responsável / Observações */}
                  <div className="mt-2.5 space-y-1 text-[11px] text-slate-600">
                    {c.responsavelOuOrientador && (
                      <div className="truncate">
                        <span className="text-slate-400">Atendido por:</span> <b className="text-slate-800">{c.responsavelOuOrientador}</b>
                      </div>
                    )}
                    {c.observacoes && (
                      <p className="text-slate-500 line-clamp-2 italic text-[10.5px] bg-slate-50/60 p-1.5 rounded-lg border border-slate-100 mt-1">
                        "{c.observacoes}"
                      </p>
                    )}
                  </div>
                </div>

                {/* Botões de Ação Direta: WhatsApp e Ligar */}
                <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
                  {waNumber ? (
                    <a
                      href={`https://wa.me/${waNumber}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 h-8 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                      title="Abrir conversa no WhatsApp Web"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  ) : (
                    <div className="flex-1 h-8 rounded-xl bg-slate-100 text-slate-400 text-[11px] font-medium flex items-center justify-center">
                      Sem WhatsApp
                    </div>
                  )}

                  {c.telefone && (
                    <a
                      href={`tel:${c.telefone.replace(/\D/g, '')}`}
                      className="w-8 h-8 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 flex items-center justify-center transition-colors"
                      title="Efetuar Ligação Telefônica"
                    >
                      <Phone className="w-3.5 h-3.5" />
                    </a>
                  )}

                  {/* Ver Ficha se for pessoa atual */}
                  {c.pessoaIdOriginal && onViewPerson && (
                    <button
                      onClick={() => {
                        const pessoaObj = pessoas.find(p => p.id === c.pessoaIdOriginal);
                        if (pessoaObj) onViewPerson(pessoaObj);
                      }}
                      title="Visualizar ficha completa do assistido"
                      className="w-8 h-8 rounded-xl border border-blue-200 hover:bg-blue-50 text-blue-600 flex items-center justify-center transition-colors cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {/* Edição se for manual */}
                  {c.origem === 'Manual' && (
                    <>
                      <button
                        onClick={() => handleAbrirEdicao(c)}
                        title="Editar Contato"
                        className="w-8 h-8 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      {onDeleteCustomContact && (
                        <button
                          onClick={() => onDeleteCustomContact(c.id)}
                          title="Excluir Contato"
                          className="w-8 h-8 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Paginação */}
      {totalPaginas > 1 && (
        <div className="flex items-center justify-between bg-white px-5 py-3 rounded-2xl border border-slate-200 text-xs text-slate-600">
          <div>
            Mostrando <b>{(paginaCorrigida - 1) * ITENS_POR_PAGINA + 1}</b> a <b>{Math.min(paginaCorrigida * ITENS_POR_PAGINA, contatosFiltrados.length)}</b> de <b>{contatosFiltrados.length}</b> contatos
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

      {/* Modal para Adicionar ou Editar Contato */}
      {isNewContactModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white max-w-lg w-full rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <BookUser className="w-5 h-5 text-blue-600" />
                <h3 className="font-bold text-slate-900 text-sm">
                  {editingContact ? 'Editar Contato' : 'Adicionar Contato à Agenda'}
                </h3>
              </div>
              <button
                onClick={() => setIsNewContactModalOpen(false)}
                className="w-7 h-7 rounded-lg hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSalvarNovoOuEditado} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nome Completo do Assistido / Contato <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formNome}
                  onChange={(e) => setFormNome(e.target.value)}
                  placeholder="Ex: Maria das Graças Silva"
                  className="w-full h-9 px-3 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Telefone / WhatsApp <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formTelefone}
                  onChange={(e) => setFormTelefone(e.target.value)}
                  placeholder="Ex: (41) 99999-9999"
                  className="w-full h-9 px-3 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Área / Assunto
                  </label>
                  <input
                    type="text"
                    value={formAssunto}
                    onChange={(e) => setFormAssunto(e.target.value)}
                    placeholder="Ex: Família, Alimentos, Cível"
                    className="w-full h-9 px-3 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Advogado / Aluno Responsável
                  </label>
                  <input
                    type="text"
                    value={formResponsavel}
                    onChange={(e) => setFormResponsavel(e.target.value)}
                    placeholder="Ex: Dra. Hellen / Piter"
                    className="w-full h-9 px-3 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Observações / Histórico de Atendimento
                </label>
                <textarea
                  rows={3}
                  value={formObs}
                  onChange={(e) => setFormObs(e.target.value)}
                  placeholder="Informações adicionais, recados ou histórico..."
                  className="w-full p-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500 text-slate-900 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsNewContactModalOpen(false)}
                  className="h-9 px-4 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-medium cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="h-9 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer shadow-xs"
                >
                  {editingContact ? 'Salvar Alterações' : 'Cadastrar Contato'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
