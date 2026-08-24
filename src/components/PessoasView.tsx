import React from 'react';
import { Person } from '../types';
import { UserPlus, Eye, Printer, Trash2 } from 'lucide-react';
import { imprimirFichaCompleta } from '../utils/dataProcessing';

interface PessoasViewProps {
  pessoas: Person[];
  searchQuery: string;
  onOpenNewPerson: () => void;
  onViewPerson: (person: Person) => void;
  onExcluirPessoa: (id: string) => void;
}

export const PessoasView: React.FC<PessoasViewProps> = ({
  pessoas,
  searchQuery,
  onOpenNewPerson,
  onViewPerson,
  onExcluirPessoa
}) => {
  const q = searchQuery.toLowerCase().trim();
  const filtrados = pessoas.filter(p => {
    if (!q) return true;
    return (
      p.nome.toLowerCase().includes(q) ||
      (p.tel && p.tel.includes(q)) ||
      (p.cpf && p.cpf.includes(q)) ||
      (p.email && p.email.toLowerCase().includes(q))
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
      <div className="flex items-center justify-between">
        <div className="text-xs font-semibold text-slate-600">
          Diretório de pessoas: <b className="text-slate-900">{filtrados.length}</b> assistidos cadastrados
        </div>
        <button
          onClick={onOpenNewPerson}
          className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium flex items-center gap-1.5 transition-colors shadow-xs"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Cadastrar Pessoa</span>
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="p-3.5 w-12 text-center">#</th>
                <th className="p-3.5">Nome do Assistido</th>
                <th className="p-3.5">Telefone</th>
                <th className="p-3.5">CPF</th>
                <th className="p-3.5">Área Jurídica</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtrados.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-slate-400 text-xs">
                    Nenhuma pessoa encontrada com os filtros informados.
                  </td>
                </tr>
              ) : (
                filtrados.map((p, index) => {
                  let statusBadge = 'bg-slate-100 text-slate-700';
                  if (p.status === 'Agendado') statusBadge = 'bg-blue-100 text-blue-800';
                  if (p.status === 'Realizado') statusBadge = 'bg-green-100 text-green-800';
                  if (p.status === 'Aguardando') statusBadge = 'bg-amber-100 text-amber-800';

                  const areaClass = getAreaBadgeColor(p.det?.area);

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3.5 text-center font-bold text-slate-400">
                        {index + 1}
                      </td>

                      <td className="p-3.5 font-semibold text-slate-800 text-xs">
                        {p.nome}
                      </td>

                      <td className="p-3.5 text-slate-600">
                        {p.tel || '-'}
                      </td>

                      <td className="p-3.5 text-slate-600 font-mono text-[11px]">
                        {p.cpf || '-'}
                      </td>

                      <td className="p-3.5">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded text-[10px] font-bold uppercase ${areaClass}`}>
                          {p.det?.area || 'Cível'}
                        </span>
                      </td>

                      <td className="p-3.5">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded text-[10px] font-bold uppercase ${statusBadge}`}>
                          {p.status}
                        </span>
                      </td>

                      <td className="p-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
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
                            title="Remover pessoa"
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

