import React from 'react';
import { Search, RefreshCw, Zap, Download } from 'lucide-react';
import { TabKey } from '../types';

interface HeaderProps {
  currentTab: TabKey;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  onSync: () => void;
  onAutoSchedule: () => void;
  onOpenExportModal: () => void;
  isSyncing: boolean;
}

const TAB_TITLES: Record<TabKey, { title: string; subtitle: string }> = {
  dashboard: { title: 'Dashboard', subtitle: 'Visão Geral e Painel de Atendimento' },
  fila: { title: 'Fila de Espera', subtitle: 'Triagem e Prioridade de Atendimento' },
  agendamentos: { title: 'Agendamentos', subtitle: 'Consultas Marcadas e Controle de Status' },
  realizados: { title: 'Atendimentos Realizados', subtitle: 'Histórico de Atendimentos Concluídos' },
  disponibilidade: { title: 'Disponibilidade', subtitle: 'Gestão de Slots e Horários por Advogado' },
  previa: { title: 'Prévia do Formulário', subtitle: 'Resumo das Respostas do Google Forms' },
  pessoas: { title: 'Gestão de Pessoas', subtitle: 'Diretório Unificado de Assistidos' },
  config: { title: 'Configurações', subtitle: 'Google Apps Script, Sincronização e Backup' }
};

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  searchQuery,
  setSearchQuery,
  onSync,
  onAutoSchedule,
  onOpenExportModal,
  isSyncing
}) => {
  const currentInfo = TAB_TITLES[currentTab] || { title: 'NPJ Estácio', subtitle: '' };

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 lg:px-8 sticky top-0 z-30">
      {/* Search Input */}
      <div className="relative w-72 sm:w-96">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          id="global-search-input"
          type="text"
          placeholder="Buscar por nome, CPF ou área..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full h-9.5 pl-10 pr-4 bg-slate-100 border-none rounded-full text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
        />
      </div>

      {/* Header Actions */}
      <div className="flex items-center gap-3">
        {/* Sync Button */}
        <button
          id="btn-sync-now"
          onClick={onSync}
          disabled={isSyncing}
          className="h-9 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium flex items-center gap-1.5 transition-colors disabled:opacity-75"
          title="Sincronizar dados com o Google Sheets"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">Sincronizar agora</span>
        </button>

        {/* Auto Schedule Button */}
        <button
          id="btn-auto-schedule"
          onClick={onAutoSchedule}
          className="h-9 px-3.5 sm:px-4 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-medium flex items-center gap-1.5 transition-colors"
          title="Agendar fila automaticamente nos horários livres"
        >
          <Zap className="w-3.5 h-3.5 text-amber-300" />
          <span className="hidden sm:inline">Auto agendar</span>
        </button>

        {/* Apps Script Web App Export / Download */}
        <button
          id="btn-export-gas"
          onClick={onOpenExportModal}
          className="h-9 px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-1.5 transition-colors"
          title="Baixar arquivos para o Google Apps Script"
        >
          <Download className="w-3.5 h-3.5 text-slate-600" />
          <span className="hidden lg:inline">Apps Script</span>
        </button>

        {/* Admin Avatar */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
          <div className="w-8 h-8 bg-slate-200 rounded-full flex items-center justify-center text-xs font-bold text-slate-700">
            AD
          </div>
          <span className="text-xs font-medium text-slate-700 hidden md:inline">Admin NPJ</span>
        </div>
      </div>
    </header>
  );
};

