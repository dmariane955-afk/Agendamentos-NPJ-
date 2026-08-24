import React, { useState } from 'react';
import { X, Download, Copy, Check, Code, FileCode, BookOpen } from 'lucide-react';
import { CODE_GS_CONTENT, README_MD_CONTENT, downloadNPJZip } from '../utils/gasExporter';

interface GasExportModalProps {
  onClose: () => void;
  indexHtmlContent: string;
}

export const GasExportModal: React.FC<GasExportModalProps> = ({ onClose, indexHtmlContent }) => {
  const [activeTab, setActiveTab] = useState<'instrucoes' | 'code' | 'index'>('instrucoes');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const handleCopy = (text: string, type: 'code' | 'index') => {
    navigator.clipboard.writeText(text);
    if (type === 'code') {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2500);
    } else {
      setCopiedIndex(true);
      setTimeout(() => setCopiedIndex(false), 2500);
    }
  };

  const handleDownloadZip = async () => {
    setIsDownloading(true);
    try {
      await downloadNPJZip(indexHtmlContent);
    } catch (e) {
      console.error('Erro ao baixar ZIP:', e);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl p-6 w-full max-w-[840px] max-h-[90vh] overflow-y-auto shadow-xl border border-slate-200 flex flex-col justify-between space-y-5">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold text-xs">
              GS
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">Google Apps Script Web App - Instalação & Código</h3>
              <p className="text-[11px] text-slate-500">
                Arquivos prontos para implantação no Google Apps Script conectado ao Google Sheets.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Buttons */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setActiveTab('instrucoes')}
              className={`h-8 px-3 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
                activeTab === 'instrucoes'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Instruções Passo a Passo</span>
            </button>

            <button
              onClick={() => setActiveTab('code')}
              className={`h-8 px-3 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
                activeTab === 'code'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Code className="w-3.5 h-3.5" />
              <span>Code.gs</span>
            </button>

            <button
              onClick={() => setActiveTab('index')}
              className={`h-8 px-3 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
                activeTab === 'index'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <FileCode className="w-3.5 h-3.5" />
              <span>Index.html</span>
            </button>
          </div>

          <button
            onClick={handleDownloadZip}
            disabled={isDownloading}
            className="h-8.5 px-4 rounded-xl bg-green-600 hover:bg-green-700 active:scale-98 text-white text-xs font-medium flex items-center gap-1.5 shadow-xs transition-colors disabled:opacity-75"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isDownloading ? 'Gerando ZIP...' : 'Baixar NPJ_ESTACIO_WEBAPP.zip'}</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="text-xs">
          {activeTab === 'instrucoes' && (
            <div className="space-y-4">
              <div className="p-4 bg-green-50/70 rounded-xl border border-green-200 text-green-950 space-y-2">
                <div className="font-bold text-xs">🚀 Como implantar em 2 minutos:</div>
                <ol className="list-decimal list-inside space-y-1.5 text-[11px] leading-relaxed text-green-900">
                  <li>Abra a planilha Google Sheets: <a href="https://docs.google.com/spreadsheets/d/1IniZceCQrkM5lREjrrAUSRZQGivqUlwf-X59ZXSgfFw/edit?gid=807753066" target="_blank" rel="noreferrer" className="underline font-bold">Abrir Planilha NPJ</a>.</li>
                  <li>No menu superior, vá em <b>Extensões &gt; Apps Script</b>.</li>
                  <li>Cole o código da aba <b>Code.gs</b> no arquivo principal do editor.</li>
                  <li>Crie um arquivo HTML com o nome <b>Index</b> e cole o código da aba <b>Index.html</b>.</li>
                  <li>Clique em <b>Implantar &gt; Nova implantação</b> &gt; Tipo: <b>Aplicativo da Web</b>.</li>
                  <li>Configure: <b>Executar como: Eu</b> e <b>Quem tem acesso: Qualquer pessoa</b>.</li>
                  <li>Clique em <b>Implantar</b>, autorize as permissões e copie o link oficial <code>/exec</code> gerado!</li>
                </ol>
              </div>

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 space-y-1 text-slate-700">
                <div className="font-semibold text-slate-900 text-xs">📦 Pacote de Entrega:</div>
                <p className="text-[11px] text-slate-600">
                  Você pode clicar no botão verde <b>Baixar NPJ_ESTACIO_WEBAPP.zip</b> acima para obter os arquivos <code>Code.gs</code>, <code>Index.html</code> e <code>README.md</code> agrupados em um único arquivo compactado.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'code' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-700 text-xs">Código do Servidor Google Apps Script (Code.gs):</span>
                <button
                  onClick={() => handleCopy(CODE_GS_CONTENT, 'code')}
                  className="h-7 px-3 rounded-lg bg-blue-600 text-white text-[11px] font-medium flex items-center gap-1 shadow-xs hover:bg-blue-700 transition-colors"
                >
                  {copiedCode ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedCode ? 'Copiado!' : 'Copiar Code.gs'}</span>
                </button>
              </div>
              <pre className="p-4 bg-slate-900 text-emerald-300 rounded-xl text-[11px] font-mono max-h-[360px] overflow-y-auto leading-relaxed select-all">
                {CODE_GS_CONTENT}
              </pre>
            </div>
          )}

          {activeTab === 'index' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-700 text-xs">Interface Web App do Google Apps Script (Index.html):</span>
                <button
                  onClick={() => handleCopy(indexHtmlContent, 'index')}
                  className="h-7 px-3 rounded-lg bg-blue-600 text-white text-[11px] font-medium flex items-center gap-1 shadow-xs hover:bg-blue-700 transition-colors"
                >
                  {copiedIndex ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedIndex ? 'Copiado!' : 'Copiar Index.html'}</span>
                </button>
              </div>
              <pre className="p-4 bg-slate-900 text-slate-200 rounded-xl text-[11px] font-mono max-h-[360px] overflow-y-auto leading-relaxed select-all">
                {indexHtmlContent}
              </pre>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="h-9 px-5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition-colors"
          >
            Fechar Janela
          </button>
        </div>

      </div>
    </div>
  );
};

