import React, { useState, useEffect } from 'react';
import { 
  X, 
  FileSpreadsheet, 
  RefreshCw, 
  ExternalLink, 
  PlusCircle, 
  Check, 
  AlertCircle, 
  FolderOpen, 
  Upload, 
  LogOut,
  ChevronRight,
  Database
} from 'lucide-react';
import { User } from 'firebase/auth';
import { GoogleSignInButton } from './GoogleSignInButton';
import { 
  listUserSpreadsheetsFromDrive, 
  fetchSpreadsheetMetadata, 
  createNewSpreadsheet, 
  appendRowToSheet, 
  DriveSpreadsheetFile, 
  SheetMetadata 
} from '../utils/googleSheets';
import { SystemState, Person } from '../types';

interface GoogleSheetsModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  accessToken: string | null;
  onLogin: () => Promise<void>;
  onLogout: () => Promise<void>;
  currentSpreadsheetId: string;
  currentSheetName: string;
  onChangeSpreadsheet: (sheetId: string, sheetTitle: string) => void;
  state: SystemState;
  onSyncNow: () => Promise<void>;
  onShowToast: (msg: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

export const GoogleSheetsModal: React.FC<GoogleSheetsModalProps> = ({
  isOpen,
  onClose,
  user,
  accessToken,
  onLogin,
  onLogout,
  currentSpreadsheetId,
  currentSheetName,
  onChangeSpreadsheet,
  state,
  onSyncNow,
  onShowToast
}) => {
  const [driveFiles, setDriveFiles] = useState<DriveSpreadsheetFile[]>([]);
  const [isLoadingDrive, setIsLoadingDrive] = useState(false);
  const [customSheetId, setCustomSheetId] = useState(currentSpreadsheetId);
  const [selectedTab, setSelectedTab] = useState<'connected' | 'drive' | 'export' | 'create'>('connected');
  const [metadata, setMetadata] = useState<SheetMetadata | null>(null);
  const [isLoadingMetadata, setIsLoadingMetadata] = useState(false);
  const [isCreatingSheet, setIsCreatingSheet] = useState(false);
  const [newSheetTitle, setNewSheetTitle] = useState('NPJ Estácio - Atendimentos');
  const [isExporting, setIsExporting] = useState(false);
  const [confirmExportModal, setConfirmExportModal] = useState(false);

  // Load metadata for current sheet
  useEffect(() => {
    if (isOpen && accessToken && currentSpreadsheetId) {
      loadMetadata(currentSpreadsheetId);
    }
  }, [isOpen, accessToken, currentSpreadsheetId]);

  // Load drive files when switching to drive tab
  useEffect(() => {
    if (isOpen && selectedTab === 'drive' && accessToken) {
      loadDriveFiles();
    }
  }, [isOpen, selectedTab, accessToken]);

  const loadMetadata = async (sheetId: string) => {
    if (!accessToken) return;
    setIsLoadingMetadata(true);
    try {
      const meta = await fetchSpreadsheetMetadata(sheetId, accessToken);
      setMetadata(meta);
    } catch (err: any) {
      console.warn('Erro ao carregar metadados:', err);
      setMetadata(null);
    } finally {
      setIsLoadingMetadata(false);
    }
  };

  const loadDriveFiles = async () => {
    if (!accessToken) return;
    setIsLoadingDrive(true);
    try {
      const files = await listUserSpreadsheetsFromDrive(accessToken);
      setDriveFiles(files);
    } catch (err: any) {
      onShowToast('Não foi possível carregar planilhas do Google Drive: ' + err.message, 'error');
    } finally {
      setIsLoadingDrive(false);
    }
  };

  const handleApplyCustomSheet = async () => {
    if (!customSheetId.trim()) return;
    let cleanId = customSheetId.trim();
    // Support full URLs
    const match = cleanId.match(/\/d\/([a-zA-Z0-9-_]+)/);
    if (match && match[1]) {
      cleanId = match[1];
    }

    if (accessToken) {
      try {
        const meta = await fetchSpreadsheetMetadata(cleanId, accessToken);
        const defaultTab = meta.sheets[0]?.title || 'Sheet1';
        onChangeSpreadsheet(cleanId, defaultTab);
        setMetadata(meta);
        onShowToast(`Planilha "${meta.title}" conectada com sucesso!`, 'success');
      } catch (err: any) {
        onShowToast('ID de planilha inválido ou sem permissão de acesso.', 'error');
      }
    } else {
      onChangeSpreadsheet(cleanId, 'Respostas ao formulário 1');
      onShowToast('ID da planilha atualizado localmente.', 'success');
    }
  };

  const handleSelectDriveFile = async (file: DriveSpreadsheetFile) => {
    if (!accessToken) return;
    try {
      const meta = await fetchSpreadsheetMetadata(file.id, accessToken);
      const defaultTab = meta.sheets[0]?.title || 'Sheet1';
      onChangeSpreadsheet(file.id, defaultTab);
      setCustomSheetId(file.id);
      setMetadata(meta);
      setSelectedTab('connected');
      onShowToast(`Planilha "${file.name}" vinculada!`, 'success');
    } catch (err: any) {
      onShowToast('Erro ao abrir planilha selecionada: ' + err.message, 'error');
    }
  };

  const handleCreateNewSheet = async () => {
    if (!accessToken) {
      onShowToast('Conecte sua conta Google para criar uma planilha.', 'warning');
      return;
    }
    const confirmed = window.confirm(
      `Deseja criar uma nova planilha Google Sheets intitulada "${newSheetTitle}" no seu Google Drive com a estrutura oficial do NPJ?`
    );
    if (!confirmed) return;

    setIsCreatingSheet(true);
    try {
      const result = await createNewSpreadsheet(newSheetTitle, accessToken);
      onChangeSpreadsheet(result.spreadsheetId, 'Respostas do Formulário');
      setCustomSheetId(result.spreadsheetId);
      await loadMetadata(result.spreadsheetId);
      setSelectedTab('connected');
      onShowToast(`Nova planilha criada no Google Drive com sucesso!`, 'success');
    } catch (err: any) {
      onShowToast('Erro ao criar planilha: ' + err.message, 'error');
    } finally {
      setIsCreatingSheet(false);
    }
  };

  const handleExportDataToSheet = async () => {
    if (!accessToken) {
      onShowToast('Conecte sua conta Google para sincronizar com a planilha.', 'warning');
      return;
    }
    setConfirmExportModal(false);
    setIsExporting(true);

    try {
      const targetTab = currentSheetName || metadata?.sheets[0]?.title || 'Respostas ao formulário 1';
      let successCount = 0;

      for (const p of state.pessoas) {
        const row = [
          p.triagem || new Date().toLocaleDateString('pt-BR'),
          p.nome,
          p.tel || '',
          p.cpf || '',
          p.email || '',
          p.det?.area || 'Cível',
          p.relato || '',
          p.prio || 'Normal',
          p.status || 'Aguardando'
        ];
        await appendRowToSheet(currentSpreadsheetId, targetTab, row, accessToken);
        successCount++;
      }

      onShowToast(`Exportados ${successCount} registros para a aba "${targetTab}" da planilha Google!`, 'success');
    } catch (err: any) {
      onShowToast('Falha na exportação: ' + err.message, 'error');
    } finally {
      setIsExporting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl p-6 w-full max-w-[760px] max-h-[90vh] overflow-y-auto shadow-xl border border-slate-200 flex flex-col justify-between space-y-5">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center text-white">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">Integração Google Sheets & Drive</h3>
              <p className="text-xs text-slate-500">Sincronização em tempo real com a API oficial do Google Workspace</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Account Banner */}
        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            {user ? (
              <>
                {user.photoURL ? (
                  <img src={user.photoURL} alt={user.displayName || ''} className="w-10 h-10 rounded-full border border-slate-200" referrerPolicy="no-referrer" />
                ) : (
                  <div className="w-10 h-10 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center">
                    {(user.displayName || user.email || 'G')[0].toUpperCase()}
                  </div>
                )}
                <div>
                  <div className="font-semibold text-slate-900 text-sm flex items-center gap-1.5">
                    <span>{user.displayName || 'Usuário Google Conectado'}</span>
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-green-100 text-green-800">
                      Conectado
                    </span>
                  </div>
                  <div className="text-slate-500">{user.email}</div>
                </div>
              </>
            ) : (
              <div>
                <div className="font-semibold text-slate-900 text-sm">Conta Google não conectada</div>
                <div className="text-slate-500 text-xs">Conecte sua conta para acessar planilhas do seu Google Drive e sincronizar com permissão.</div>
              </div>
            )}
          </div>

          <div>
            {user ? (
              <button
                onClick={onLogout}
                className="h-8.5 px-3 rounded-lg border border-slate-200 hover:bg-white text-slate-600 hover:text-rose-600 text-xs font-medium flex items-center gap-1.5 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Desconectar</span>
              </button>
            ) : (
              <GoogleSignInButton onClick={onLogin} text="Conectar com Google" compact />
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2 text-xs">
          <button
            onClick={() => setSelectedTab('connected')}
            className={`h-8 px-3 rounded-lg font-medium flex items-center gap-1.5 transition-colors ${
              selectedTab === 'connected'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Database className="w-3.5 h-3.5" />
            <span>Planilha Ativa</span>
          </button>

          <button
            onClick={() => setSelectedTab('drive')}
            className={`h-8 px-3 rounded-lg font-medium flex items-center gap-1.5 transition-colors ${
              selectedTab === 'drive'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>Minhas Planilhas (Drive)</span>
          </button>

          <button
            onClick={() => setSelectedTab('create')}
            className={`h-8 px-3 rounded-lg font-medium flex items-center gap-1.5 transition-colors ${
              selectedTab === 'create'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Criar Nova Planilha</span>
          </button>

          <button
            onClick={() => setSelectedTab('export')}
            className={`h-8 px-3 rounded-lg font-medium flex items-center gap-1.5 transition-colors ${
              selectedTab === 'export'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Exportar Dados</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="space-y-4 text-xs">
          
          {/* TAB: Connected */}
          {selectedTab === 'connected' && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="font-semibold text-slate-800 text-sm">
                    {metadata?.title || 'Planilha NPJ Estácio Curitiba'}
                  </div>
                  <a
                    href={`https://docs.google.com/spreadsheets/d/${currentSpreadsheetId}/edit`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 hover:underline flex items-center gap-1 font-medium"
                  >
                    <span>Abrir no Google Sheets</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-600">
                  <div><b>ID da Planilha:</b> <code className="bg-white px-1.5 py-0.5 rounded border border-slate-200 text-[11px] select-all">{currentSpreadsheetId}</code></div>
                  <div><b>Aba Selecionada:</b> <span className="font-semibold text-slate-900">{currentSheetName || 'Padrão'}</span></div>
                  <div><b>Status de Conexão:</b> <span className="text-green-600 font-semibold">{state.meta.syncStatus}</span></div>
                  <div><b>Total de Registros:</b> <span className="font-semibold">{state.meta.totalSheetRecords || state.pessoas.length}</span></div>
                </div>

                {metadata?.sheets && metadata.sheets.length > 1 && (
                  <div className="pt-2 border-t border-slate-200/60">
                    <label className="block text-slate-700 font-semibold mb-1">Selecionar Aba da Planilha:</label>
                    <select
                      value={currentSheetName}
                      onChange={(e) => onChangeSpreadsheet(currentSpreadsheetId, e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs text-slate-800 focus:ring-1 focus:ring-blue-500"
                    >
                      {metadata.sheets.map((s) => (
                        <option key={s.sheetId} value={s.title}>
                          {s.title} ({s.rowCount || 0} linhas)
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Custom Sheet ID Input */}
              <div className="space-y-2">
                <label className="font-semibold text-slate-700 block">
                  Vincular outra Planilha Google Sheets por URL ou ID:
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="https://docs.google.com/spreadsheets/d/SEU_ID/edit ou apenas o ID"
                    value={customSheetId}
                    onChange={(e) => setCustomSheetId(e.target.value)}
                    className="flex-1 h-9 px-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  <button
                    onClick={handleApplyCustomSheet}
                    className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs transition-colors"
                  >
                    Conectar
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB: Drive Picker */}
          {selectedTab === 'drive' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-700">Planilhas encontradas no seu Google Drive:</span>
                <button
                  onClick={loadDriveFiles}
                  disabled={isLoadingDrive || !accessToken}
                  className="text-blue-600 hover:underline flex items-center gap-1 font-medium disabled:opacity-50"
                >
                  <RefreshCw className={`w-3 h-3 ${isLoadingDrive ? 'animate-spin' : ''}`} />
                  <span>Atualizar lista</span>
                </button>
              </div>

              {!accessToken ? (
                <div className="p-6 text-center bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                  <p className="text-slate-600">Faça login com sua conta Google para listar as planilhas do seu Google Drive.</p>
                  <GoogleSignInButton onClick={onLogin} compact />
                </div>
              ) : isLoadingDrive ? (
                <div className="p-8 text-center text-slate-500">
                  <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-blue-600" />
                  <span>Buscando planilhas no Google Drive...</span>
                </div>
              ) : driveFiles.length === 0 ? (
                <div className="p-6 text-center text-slate-500 bg-slate-50 rounded-xl border border-slate-200">
                  Nenhuma planilha encontrada na sua conta Google Drive.
                </div>
              ) : (
                <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1">
                  {driveFiles.map((file) => {
                    const isSelected = file.id === currentSpreadsheetId;
                    return (
                      <div
                        key={file.id}
                        onClick={() => handleSelectDriveFile(file)}
                        className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-blue-50 border-blue-500 text-blue-900'
                            : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <FileSpreadsheet className={`w-4 h-4 ${isSelected ? 'text-blue-600' : 'text-emerald-600'}`} />
                          <div>
                            <div className="font-semibold text-xs">{file.name}</div>
                            <div className="text-[10px] text-slate-400">
                              Modificado em: {file.modifiedTime ? new Date(file.modifiedTime).toLocaleDateString('pt-BR') : '-'}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          {isSelected && (
                            <span className="text-[10px] px-2 py-0.5 rounded font-bold uppercase bg-blue-200 text-blue-800">
                              Ativa
                            </span>
                          )}
                          <ChevronRight className="w-4 h-4 text-slate-400" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB: Create New Sheet */}
          {selectedTab === 'create' && (
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
                <div className="font-semibold text-slate-900 text-xs">Criar nova planilha oficial no Google Drive</div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Isso criará uma nova planilha Google Sheets diretamente na sua conta do Google Drive com as colunas estruturadas para o NPJ (Nome, Telefone, CPF, Relato, Área, Prioridade e Status).
                </p>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Título da Nova Planilha *</label>
                <input
                  type="text"
                  value={newSheetTitle}
                  onChange={(e) => setNewSheetTitle(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <button
                onClick={handleCreateNewSheet}
                disabled={isCreatingSheet || !newSheetTitle.trim()}
                className="h-10 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs flex items-center gap-2 shadow-xs transition-colors disabled:opacity-50"
              >
                <PlusCircle className="w-4 h-4" />
                <span>{isCreatingSheet ? 'Criando Planilha...' : 'Criar Planilha no Meu Google Drive'}</span>
              </button>
            </div>
          )}

          {/* TAB: Export Data */}
          {selectedTab === 'export' && (
            <div className="space-y-4">
              <div className="p-4 bg-amber-50/70 rounded-xl border border-amber-200 text-amber-950 space-y-1.5">
                <div className="font-bold text-xs flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-amber-600" />
                  <span>Sincronização / Exportação para o Google Sheets</span>
                </div>
                <p className="text-[11px] text-amber-900 leading-relaxed">
                  Você pode enviar os <b>{state.pessoas.length} assistidos</b> cadastrados no sistema diretamente para a planilha Google conectada.
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => setConfirmExportModal(true)}
                  disabled={isExporting || state.pessoas.length === 0}
                  className="h-10 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-medium text-xs flex items-center gap-2 shadow-xs transition-colors disabled:opacity-50"
                >
                  <Upload className="w-4 h-4" />
                  <span>{isExporting ? 'Exportando...' : 'Gravar Assistidos na Planilha Google'}</span>
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <button
            onClick={onSyncNow}
            className="h-9 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-1.5 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sincronizar Agora</span>
          </button>

          <button
            onClick={onClose}
            className="h-9 px-5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition-colors"
          >
            Fechar
          </button>
        </div>

      </div>

      {/* Confirmation Modal for Export */}
      {confirmExportModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-60 animate-in fade-in duration-100">
          <div className="bg-white rounded-2xl p-6 w-full max-w-[480px] shadow-2xl border border-slate-200 space-y-4">
            <h4 className="font-bold text-slate-900 text-base">Confirmar Exportação para Google Sheets</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Deseja gravar {state.pessoas.length} registros de assistidos na planilha Google Sheets <b className="text-slate-900">"{metadata?.title || currentSpreadsheetId}"</b>?
            </p>
            <div className="flex gap-2 justify-end pt-2">
              <button
                onClick={() => setConfirmExportModal(false)}
                className="h-9 px-4 rounded-xl border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                onClick={handleExportDataToSheet}
                className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium shadow-xs"
              >
                Confirmar e Gravar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
