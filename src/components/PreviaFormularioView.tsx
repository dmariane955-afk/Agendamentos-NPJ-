import React from 'react';
import { Person } from '../types';
import { Printer, Eye, FileText } from 'lucide-react';
import { imprimirFichaCompleta } from '../utils/dataProcessing';

interface PreviaFormularioViewProps {
  pessoas: Person[];
  searchQuery: string;
  onViewPerson: (person: Person) => void;
}

export const PreviaFormularioView: React.FC<PreviaFormularioViewProps> = ({
  pessoas,
  searchQuery,
  onViewPerson
}) => {
  const q = searchQuery.toLowerCase().trim();
  const filtrados = pessoas.filter(p => {
    if (!q) return true;
    return (
      p.nome.toLowerCase().includes(q) ||
      (p.tel && p.tel.includes(q)) ||
      (p.relato && p.relato.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-4">
      <div className="text-xs font-semibold text-slate-600">
        Respostas importadas do formulário: <b className="text-slate-900">{filtrados.length}</b> fichas
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filtrados.length === 0 ? (
          <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 text-xs">
            <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            Nenhuma resposta de formulário encontrada. Sincronize com a planilha para importar novos registros.
          </div>
        ) : (
          filtrados.map((p) => (
            <div key={p.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">{p.nome || 'Sem nome'}</h3>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      📞 {p.tel || 'Sem telefone'} • Triagem: {p.triagem || '-'}
                    </div>
                  </div>
                  <button
                    onClick={() => imprimirFichaCompleta(p)}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-medium flex items-center gap-1.5 shrink-0 transition-colors shadow-xs"
                  >
                    <Printer className="w-3 h-3" />
                    <span>Imprimir</span>
                  </button>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs mt-3">
                  <div className="font-bold text-slate-500 text-[10px] uppercase mb-1">Relato do Assistido:</div>
                  <p className="text-slate-700 leading-relaxed line-clamp-3">
                    {p.relato ? p.relato : 'SEM RELATO PREENCHIDO'}
                  </p>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 mt-3 pt-2 border-t border-slate-100">
                  <span>Área: <b className="text-slate-800">{p.det?.area || 'Cível'}</b></span>
                  <span>Status: <b className="text-slate-800">{p.status}</b></span>
                </div>
              </div>

              <button
                onClick={() => onViewPerson(p)}
                className="w-full h-9 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Ver formulário completo</span>
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

