import React from 'react';
import { Person, Priority } from '../types';
import { UserPlus, Printer, Eye, Calendar, Trash2 } from 'lucide-react';
import { imprimirFichaCompleta } from '../utils/dataProcessing';

interface FilaViewProps {
  pessoas: Person[];
  searchQuery: string;
  onOpenNewPerson: () => void;
  onOpenManualSchedule: (person: Person) => void;
  onViewPerson: (person: Person) => void;
  onAlterarPrioridade: (personId: string, novaPrio: Priority) => void;
  onExcluirPessoa: (personId: string) => void;
}

export const FilaView: React.FC<FilaViewProps> = ({
  pessoas,
  searchQuery,
  onOpenNewPerson,
  onOpenManualSchedule,
  onViewPerson,
  onAlterarPrioridade,
  onExcluirPessoa
}) => {
  const pesoPrio = { 'Urgente': 1, 'Alta': 2, 'Normal': 3 };
  const filaOrdenada = [...pessoas.filter(p => p.status === 'Aguardando')].sort((a, b) => {
    const pa = pesoPrio[a.prio] || 99;
    const pb = pesoPrio[b.prio] || 99;
    if (pa !== pb) return pa - pb;
    return (a.triagem || '').localeCompare(b.triagem || '');
  });

  const q = searchQuery.toLowerCase().trim();
  const filtrados = filaOrdenada.filter(p => {
    if (!q) return true;
    return (
      p.nome.toLowerCase().includes(q) ||
      (p.tel && p.tel.includes(q)) ||
      (p.cpf && p.cpf.includes(q)) ||
      (p.relato && p.relato.toLowerCase().includes(q)) ||
      (p.det?.area && p.det.area.toLowerCase().includes(q))
    );
  });

  const getAreaBadgeColor = (area?: string) => {
    const a = (area || '').toLowerCase();
    if (a.includes('famíl') || a.includes('famil')) return 'bg-purple-100 text-purple-700';
    if (a.includes('trabalh')) return 'bg-green-100 text-green-700';
    if (a.includes('penal') || a.includes('crim')) return 'bg-rose-100 text-rose-700';
    if (a.includes('previd')) return 'bg-amber-100 text-amber-800';
    return 'bg-blue-100 text-blue-700';
  };

  return (
    <div className="space-y-4">
      {/* Top Controls */}
      <div className="flex items-center justify-between">
        <div className="text-xs font-semibold text-slate-600">
          Total aguardando na fila: <b className="text-slate-900">{filtrados.length}</b> assistidos
        </div>
        <button
          onClick={onOpenNewPerson}
          className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium flex items-center gap-1.5 transition-colors shadow-xs"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Cadastrar Pessoa</span>
        </button>
      </div>

      {/* Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="p-3.5 w-12 text-center">#</th>
                <th className="p-3.5">Nome / Triagem</th>
                <th className="p-3.5">Contato</th>
                <th className="p-3.5">Área Jurídica</th>
                <th className="p-3.5">Prioridade</th>
                <th className="p-3.5">Relato Resumido</th>
                <th className="p-3.5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtrados.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-slate-400 text-xs">
                    Nenhuma pessoa encontrada na fila de espera com os critérios informados.
                  </td>
                </tr>
              ) : (
                filtrados.map((p, index) => {
                  const areaClass = getAreaBadgeColor(p.det?.area);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3.5 text-center font-bold text-slate-400">
                        {index + 1}
                      </td>

                      <td className="p-3.5">
                        <div className="font-semibold text-slate-800 text-xs">{p.nome}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">Triagem: {p.triagem || '-'}</div>
                      </td>

                      <td className="p-3.5 text-slate-600">
                        <div>📞 {p.tel || '-'}</div>
                        {p.cpf && <div className="text-[10px] text-slate-400 mt-0.5">CPF: {p.cpf}</div>}
                      </td>

                      <td className="p-3.5">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded text-[10px] font-bold uppercase ${areaClass}`}>
                          {p.det?.area || 'Cível'}
                        </span>
                      </td>

                      <td className="p-3.5">
                        <select
                          value={p.prio || 'Normal'}
                          onChange={(e) => onAlterarPrioridade(p.id, e.target.value as Priority)}
                          className="text-[11px] font-medium px-2.5 py-1 rounded-lg border border-slate-200 bg-white cursor-pointer focus:outline-none focus:ring-1 focus:ring-blue-500"
                        >
                          <option value="Urgente">🔴 Urgente</option>
                          <option value="Alta">🟡 Alta</option>
                          <option value="Normal">🟢 Normal</option>
                        </select>
                      </td>

                      <td className="p-3.5 max-w-[280px]">
                        <div className="text-slate-600 line-clamp-2 leading-relaxed" title={p.relato}>
                          {p.relato || <span className="text-slate-400 italic">Sem relato</span>}
                        </div>
                      </td>

                      <td className="p-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => onOpenManualSchedule(p)}
                            className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-medium flex items-center gap-1 transition-colors"
                          >
                            <Calendar className="w-3 h-3" /> Agendar
                          </button>
                          <button
                            onClick={() => onViewPerson(p)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px] font-medium flex items-center gap-1 transition-colors"
                          >
                            <Eye className="w-3 h-3" /> Ver
                          </button>
                          <button
                            onClick={() => imprimirFichaCompleta(p)}
                            title="Imprimir ficha completa"
                            className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onExcluirPessoa(p.id)}
                            title="Excluir da fila de espera"
                            className="p-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

