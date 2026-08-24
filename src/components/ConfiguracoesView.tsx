import React from 'react';
import { SystemState } from '../types';
import { SHEET_ID, SHEET_GID } from '../utils/dataProcessing';
import { RefreshCw, Code2, Download, Upload, Trash2, Undo2, Database, ShieldCheck } from 'lucide-react';

interface ConfiguracoesViewProps {
  state: SystemState;
  onSync: () => void;
  onLimparDuplicatas: () => void;
  onDesfazerAgendamentos: () => void;
  onBaixarBackup: () => void;
  onRestaurarBackup: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onOpenExportModal: () => void;
  onChangeSyncInterval: (seconds: number) => void;
}

export const ConfiguracoesView: React.FC<ConfiguracoesViewProps> = ({
  state,
  onSync,
  onLimparDuplicatas,
  onDesfazerAgendamentos,
  onBaixarBackup,
  onRestaurarBackup,
  onOpenExportModal,
  onChangeSyncInterval
}) => {
  return (
    <div className="max-w-[1000px] space-y-6">
      {/* Card Conexão Google Sheets / Google Apps Script */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Database className="w-5 h-5 text-blue-600" />
              <h3 className="font-bold text-slate-900 text-sm">Google Sheets & Google Apps Script</h3>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Conexão com a planilha oficial do NPJ Estácio Curitiba via backend Apps Script.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-green-100 text-green-800">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>ONLINE</span>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
            <div className="text-slate-500 font-medium">ID da Planilha Google:</div>
            <div className="font-mono text-slate-800 text-[11px] truncate mt-0.5 select-all">{SHEET_ID}</div>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
            <div className="text-slate-500 font-medium">Aba Oficial (GID):</div>
            <div className="font-mono text-slate-800 text-[11px] mt-0.5">{SHEET_GID}</div>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
            <div className="text-slate-500 font-medium">Intervalo de Sincronização:</div>
            <div className="flex items-center gap-2 mt-1">
              <select
                value={state.config.syncIntervalSeconds}
                onChange={(e) => onChangeSyncInterval(Number(e.target.value))}
                className="h-7 px-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value={15}>15 segundos</option>
                <option value={30}>30 segundos (Recomendado)</option>
                <option value={60}>1 minuto</option>
                <option value={120}>2 minutos</option>
              </select>
              <span className="text-green-700 font-semibold text-[11px]">🟢 Ativa</span>
            </div>
          </div>

          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
            <div className="text-slate-500 font-medium">Última Sincronização:</div>
            <div className="text-slate-800 font-semibold mt-1 text-[11px]">
              {state.meta.lastSync ? new Date(state.meta.lastSync).toLocaleString('pt-BR') : 'Aguardando primeira execução...'}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5 pt-2">
          <button
            onClick={onSync}
            className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium flex items-center gap-2 transition-colors shadow-xs"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sincronizar Agora</span>
          </button>

          <button
            onClick={onOpenExportModal}
            className="h-9 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-2 transition-colors"
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Ver Código Code.gs & Instalar no Apps Script</span>
          </button>
        </div>
      </div>

      {/* Card Manutenção & Idempotência */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <h3 className="font-bold text-slate-900 text-sm">Manutenção da Base de Dados & Idempotência</h3>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
          <div className="p-4 rounded-xl border border-slate-100 bg-slate-50 flex flex-col justify-between">
            <div>
              <div className="font-semibold text-slate-800 text-xs flex items-center gap-1.5">
                <Trash2 className="w-4 h-4 text-slate-500" />
                <span>Higienizar / Remover Duplicatas</span>
              </div>
              <p className="text-slate-500 mt-1.5 leading-relaxed">
                Identifica e une pessoas repetidas na fila com base em dados de triagem, mantendo as respostas mais recentes.
              </p>
            </div>
            <button
              onClick={onLimparDuplicatas}
              className="mt-4 h-8.5 px-4 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium transition-colors"
            >
              Executar Higienização
            </button>
          </div>

          <div className="p-4 rounded-xl border border-slate-100 bg-slate-50 flex flex-col justify-between">
            <div>
              <div className="font-semibold text-slate-800 text-xs flex items-center gap-1.5">
                <Undo2 className="w-4 h-4 text-slate-500" />
                <span>Desfazer Todos os Agendamentos</span>
              </div>
              <p className="text-slate-500 mt-1.5 leading-relaxed">
                Libera todos os horários ocupados pelos advogados e retorna todos os assistidos para a fila com status Aguardando.
              </p>
            </div>
            <button
              onClick={onDesfazerAgendamentos}
              className="mt-4 h-8.5 px-4 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-medium transition-colors"
            >
              Desfazer Agendamentos
            </button>
          </div>
        </div>
      </div>

      {/* Card Backup e Restauração */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <h3 className="font-bold text-slate-900 text-sm">Backup & Restauração JSON</h3>
        <p className="text-xs text-slate-500">
          Exporte ou restaure o estado integral do sistema (pessoas cadastradas, slots livres/ocupados e agendamentos).
        </p>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={onBaixarBackup}
            className="h-9 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium flex items-center gap-2 transition-colors shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Baixar Backup JSON</span>
          </button>

          <label className="h-9 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-2 cursor-pointer transition-colors">
            <Upload className="w-3.5 h-3.5" />
            <span>Restaurar Backup JSON</span>
            <input type="file" accept=".json" className="hidden" onChange={onRestaurarBackup} />
          </label>
        </div>
      </div>
    </div>
  );
};

