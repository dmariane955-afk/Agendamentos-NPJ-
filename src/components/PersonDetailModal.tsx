import React from 'react';
import { Person } from '../types';
import { Printer, X } from 'lucide-react';
import { imprimirFichaCompleta } from '../utils/dataProcessing';

interface PersonDetailModalProps {
  person: Person | null;
  onClose: () => void;
}

export const PersonDetailModal: React.FC<PersonDetailModalProps> = ({ person, onClose }) => {
  if (!person) return null;

  const getAreaBadgeColor = (area?: string) => {
    const a = (area || '').toLowerCase();
    if (a.includes('famíl') || a.includes('famil')) return 'bg-purple-100 text-purple-700';
    if (a.includes('trabalh')) return 'bg-green-100 text-green-700';
    if (a.includes('penal') || a.includes('crim')) return 'bg-rose-100 text-rose-700';
    if (a.includes('previd')) return 'bg-amber-100 text-amber-800';
    return 'bg-blue-100 text-blue-700';
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl p-6 w-full max-w-[760px] max-h-[90vh] overflow-y-auto shadow-xl border border-slate-200 space-y-5">
        
        {/* Header */}
        <div className="flex items-start justify-between pb-3 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2.5">
              <h3 className="font-bold text-slate-900 text-base">{person.nome}</h3>
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded text-[10px] font-bold uppercase ${getAreaBadgeColor(person.det?.area)}`}>
                {person.det?.area || 'Cível'}
              </span>
            </div>
            <div className="text-xs text-slate-500 mt-1">
              📞 {person.tel || 'Sem telefone'} • CPF: {person.cpf || 'Não informado'} • E-mail: {person.email || 'Não informado'}
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Informações Básicas e Relato */}
        <div className="space-y-3.5 text-xs">
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
            <div className="font-bold text-slate-700 text-[10px] uppercase tracking-wider mb-1.5">
              Relato do Caso (Problema Jurídico):
            </div>
            <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">
              {person.relato || 'Sem relato preenchido no formulário.'}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <div className="text-slate-400 text-[10px] uppercase font-bold">Data Triagem</div>
              <div className="font-semibold text-slate-800 mt-0.5">{person.triagem || '-'}</div>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <div className="text-slate-400 text-[10px] uppercase font-bold">Prioridade</div>
              <div className="font-semibold text-slate-800 mt-0.5">{person.prio || 'Normal'}</div>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <div className="text-slate-400 text-[10px] uppercase font-bold">Status Atual</div>
              <div className="font-semibold text-slate-800 mt-0.5">{person.status}</div>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <div className="text-slate-400 text-[10px] uppercase font-bold">Parte Contrariada</div>
              <div className="font-semibold text-slate-800 mt-0.5 truncate">{person.parte || '-'}</div>
            </div>
          </div>
        </div>

        {/* Tabela de Respostas Brutas do Google Forms */}
        {person.raw && Object.keys(person.raw).length > 0 && (
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <div className="font-bold text-slate-800 text-xs uppercase tracking-wider">
              Respostas Completas do Google Forms ({Object.keys(person.raw).length} campos)
            </div>
            <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
              {Object.entries(person.raw).map(([key, val]) => (
                <div key={key} className="p-2.5 bg-white rounded-lg border border-slate-100 text-xs">
                  <div className="text-[10px] font-bold uppercase text-slate-500">{key}</div>
                  <div className="text-slate-800 font-medium mt-0.5 whitespace-pre-wrap">{String(val || '-')}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex gap-2.5 pt-3 border-t border-slate-100">
          <button
            onClick={() => imprimirFichaCompleta(person)}
            className="flex-1 h-10 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium flex items-center justify-center gap-2 transition-colors shadow-xs"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir Ficha Completa</span>
          </button>
          <button
            onClick={onClose}
            className="flex-1 h-10 rounded-xl border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors"
          >
            Fechar
          </button>
        </div>

      </div>
    </div>
  );
};

