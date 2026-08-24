import React from 'react';
import { 
  LayoutDashboard, 
  Users, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  FileText, 
  UserSquare2, 
  Settings
} from 'lucide-react';
import { TabKey, SystemState } from '../types';
import { SHEET_ID, SHEET_GID } from '../utils/dataProcessing';

interface SidebarProps {
  currentTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  state: SystemState;
  isSyncing: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  state,
  isSyncing
}) => {
  const totalFila = state.pessoas.filter(p => p.status === 'Aguardando').length;
  const totalAtivos = state.ags.filter(a => ['Agendado', 'Confirmado', 'Pendente'].includes(a.status)).length;
  const totalReal = state.ags.filter(a => a.status === 'Realizado').length;
  const totalLivres = state.slots.filter(s => s.status === 'Livre').length;
  const totalPessoas = state.pessoas.length;

  const menuItems: { id: TabKey; label: string; icon: React.ReactNode; badge?: number; badgeColor?: string }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { 
      id: 'fila', 
      label: 'Fila de Espera', 
      icon: <Users className="w-4 h-4" />, 
      badge: totalFila, 
      badgeColor: 'bg-amber-500/20 text-amber-300' 
    },
    { 
      id: 'agendamentos', 
      label: 'Agendamentos', 
      icon: <Calendar className="w-4 h-4" />, 
      badge: totalAtivos, 
      badgeColor: 'bg-blue-500/20 text-blue-300' 
    },
    { 
      id: 'realizados', 
      label: 'Realizados', 
      icon: <CheckCircle2 className="w-4 h-4" />, 
      badge: totalReal, 
      badgeColor: 'bg-emerald-500/20 text-emerald-300' 
    },
    { 
      id: 'disponibilidade', 
      label: 'Disponibilidade', 
      icon: <Clock className="w-4 h-4" />, 
      badge: totalLivres, 
      badgeColor: 'bg-indigo-500/20 text-indigo-300' 
    },
    { id: 'previa', label: 'Prévia Formulário', icon: <FileText className="w-4 h-4" /> },
    { 
      id: 'pessoas', 
      label: 'Pessoas', 
      icon: <UserSquare2 className="w-4 h-4" />, 
      badge: totalPessoas, 
      badgeColor: 'bg-slate-700 text-slate-300' 
    },
    { id: 'config', label: 'Configurações', icon: <Settings className="w-4 h-4" /> }
  ];

  const lastSyncStr = state.meta.lastSync 
    ? new Date(state.meta.lastSync).toLocaleTimeString('pt-BR') 
    : 'Aguardando...';

  const sheetShortId = SHEET_ID ? SHEET_ID.slice(0, 8) + '...' : '1IniZce...';

  return (
    <aside className="w-64 bg-[#0F172A] text-slate-300 flex flex-col justify-between shrink-0 select-none">
      <div>
        {/* Brand Logo Header */}
        <div className="p-6 flex items-center gap-3 border-b border-slate-700/50">
          <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center font-bold text-white shadow-sm shadow-blue-500/20 text-sm tracking-wide">
            NPJ
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-bold text-white tracking-tight">ESTÁCIO</span>
            <span className="text-[10px] uppercase tracking-widest text-slate-400 font-semibold">Curitiba</span>
          </div>
        </div>

        {/* Navigation items */}
        <nav className="flex-1 p-4 space-y-1 text-sm font-medium">
          {menuItems.map((item) => {
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                id={`nav-item-${item.id}`}
                onClick={() => onSelectTab(item.id)}
                className={`w-full px-3 py-2.5 rounded-xl flex items-center gap-3 text-xs transition-all text-left ${
                  isActive
                    ? 'bg-blue-600/15 text-blue-400 font-semibold border-l-3 border-blue-500'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className={isActive ? 'text-blue-400' : 'text-slate-400'}>{item.icon}</span>
                <span className="flex-1 truncate">{item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      isActive ? 'bg-blue-500/20 text-blue-300' : item.badgeColor
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Sync Status Footer */}
      <div className="p-4 border-t border-slate-700/50 space-y-2">
        <div className="bg-slate-800/60 p-3.5 rounded-xl border border-slate-700/40">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${
                isSyncing 
                  ? 'bg-amber-400 animate-ping' 
                  : state.meta.syncStatus === 'ERRO' 
                    ? 'bg-rose-500' 
                    : 'bg-green-500 animate-pulse'
              }`}></div>
              <span className="text-[10px] font-bold text-green-400 uppercase tracking-wider">
                {isSyncing ? 'Sincronizando' : state.meta.syncStatus === 'ERRO' ? 'Erro Conexão' : 'Sincronizado'}
              </span>
            </div>
            <span className="text-[9px] text-slate-400 font-mono">GID: {SHEET_GID}</span>
          </div>

          <div className="text-[10px] text-slate-400 space-y-0.5">
            <div>Último: <span className="text-slate-300 font-medium">{lastSyncStr}</span></div>
            <div>Planilha: <span className="text-slate-300 font-mono">{sheetShortId}</span></div>
          </div>
        </div>
      </div>
    </aside>
  );
};

