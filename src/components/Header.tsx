import React from 'react';
import { Search, RefreshCw, Zap, Download, FileSpreadsheet } from 'lucide-react';
import { TabKey } from '../types';
import { User } from 'firebase/auth';

interface HeaderProps {
  currentTab: TabKey;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  onSync: () => void;
  onAutoSchedule: () => void;
  onOpenExportModal: () => void;
  onOpenSheetsModal: () => void;
  isSyncing: boolean;
  user: User | null;
  onLogin: () => void;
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
  onOpenSheetsModal,
  isSyncing,
  user,
  onLogin
}) => {
  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 lg:px-8 sticky top-0 z-30">
      {/* Search Input */}
      <div className="relative w-72 sm:w-80 md:w-96">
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
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Google Sheets Integration Manager Button */}
        <button
          id="btn-open-google-sheets"
          onClick={onOpenSheetsModal}
          className="h-9 px-3 rounded-lg border border-emerald-300 bg-emerald-50/70 hover:bg-emerald-100/70 text-emerald-800 text-xs font-semibold flex items-center gap-1.5 transition-colors"
          title="Gerenciar Conexão com Google Sheets e Google Drive"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
          <span className="hidden sm:inline">Google Sheets</span>
        </button>

        {/* Sync Button */}
        <button
          id="btn-sync-now"
          onClick={onSync}
          disabled={isSyncing}
          className="h-9 px-3.5 sm:px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium flex items-center gap-1.5 transition-colors disabled:opacity-75"
          title="Sincronizar dados com o Google Sheets"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">Sincronizar</span>
        </button>

        {/* Auto Schedule Button */}
        <button
          id="btn-auto-schedule"
          onClick={onAutoSchedule}
          className="h-9 px-3 sm:px-3.5 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-medium flex items-center gap-1.5 transition-colors"
          title="Agendar fila automaticamente nos horários livres"
        >
          <Zap className="w-3.5 h-3.5 text-amber-300" />
          <span className="hidden md:inline">Auto agendar</span>
        </button>

        {/* Apps Script Web App Export / Download */}
        <button
          id="btn-export-gas"
          onClick={onOpenExportModal}
          className="h-9 px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-1.5 transition-colors hidden lg:flex"
          title="Baixar arquivos para o Google Apps Script"
        >
          <Download className="w-3.5 h-3.5 text-slate-600" />
          <span>Apps Script</span>
        </button>

        {/* User Account / Google Avatar */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
          {user ? (
            <button
              onClick={onOpenSheetsModal}
              className="flex items-center gap-2 hover:opacity-80 transition-opacity"
              title={`${user.displayName || user.email} (Clique para gerenciar)`}
            >
              {user.photoURL ? (
                <img 
                  src={user.photoURL} 
                  alt={user.displayName || ''} 
                  className="w-8 h-8 rounded-full border border-slate-200 object-cover" 
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center text-xs font-bold text-white">
                  {(user.displayName || user.email || 'G')[0].toUpperCase()}
                </div>
              )}
              <span className="text-xs font-medium text-slate-700 hidden xl:inline max-w-[120px] truncate">
                {user.displayName?.split(' ')[0] || 'Usuário Google'}
              </span>
            </button>
          ) : (
            <button
              id="btn-header-login"
              onClick={onLogin}
              className="h-8.5 px-2.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-1.5 transition-colors"
              title="Conectar Conta Google"
            >
              <div className="w-3.5 h-3.5 flex items-center justify-center">
                <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" className="w-3.5 h-3.5 block">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                  <path fill="none" d="M0 0h48v48H0z"></path>
                </svg>
              </div>
              <span className="hidden sm:inline">Entrar</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};


