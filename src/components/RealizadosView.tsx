import React from 'react';
import { Appointment, Person } from '../types';
import { Eye, Printer } from 'lucide-react';
import { imprimirFichaCompleta } from '../utils/dataProcessing';

interface RealizadosViewProps {
  agendamentos: Appointment[];
  pessoas: Person[];
  searchQuery: string;
  onViewPerson: (person: Person) => void;
}

export const RealizadosView: React.FC<RealizadosViewProps> = ({
  agendamentos,
  pessoas,
  searchQuery,
  onViewPerson
}) => {
  const realizados = agendamentos.filter(a => a.status === 'Realizado');
  const q = searchQuery.toLowerCase().trim();

  const filtrados = realizados.filter(ag => {
    if (!q) return true;
    const p = pessoas.find(x => x.id === ag.pessoa_id);
    return (
      (p && p.nome.toLowerCase().includes(q)) ||
      (ag.adv && ag.adv.toLowerCase().includes(q)) ||
      (ag.data && ag.data.includes(q))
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
      <div className="text-xs font-semibold text-slate-600">
        Total de atendimentos realizados: <b className="text-slate-900">{filtrados.length}</b>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase text-[10px] tracking-wider">
              <tr>
                <th className="p-3.5 w-12 text-center">#</th>
                <th className="p-3.5">Assistido (Nome)</th>
                <th className="p-3.5">Data Atendimento</th>
                <th className="p-3.5">Advogado(a)</th>
                <th className="p-3.5">Área Jurídica</th>
                <th className="p-3.5">Status de Conclusão</th>
                <th className="p-3.5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtrados.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-slate-400 text-xs">
                    Nenhum atendimento marcado como Realizado até o momento.
                  </td>
                </tr>
              ) : (
                filtrados.map((ag, index) => {
                  const p = pessoas.find(x => x.id === ag.pessoa_id);
                  const areaClass = getAreaBadgeColor(ag.tipo || p?.det?.area);
                  return (
                    <tr key={ag.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="p-3.5 text-center font-bold text-slate-400">
                        {index + 1}
                      </td>

                      <td className="p-3.5">
                        <div className="font-semibold text-slate-800 text-xs">{p ? p.nome : 'Assistido'}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">{p?.tel ? `📞 ${p.tel}` : ''}</div>
                      </td>

                      <td className="p-3.5">
                        <div className="font-semibold text-slate-800">📅 {ag.data}</div>
                        <div className="text-[11px] text-slate-500">⏰ {ag.ini}</div>
                      </td>

                      <td className="p-3.5 font-medium text-slate-700">
                        {ag.adv || '-'}
                      </td>

                      <td className="p-3.5">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded text-[10px] font-bold uppercase ${areaClass}`}>
                          {ag.tipo || p?.det?.area || 'Cível'}
                        </span>
                      </td>

                      <td className="p-3.5 font-semibold text-green-700">
                        ✅ Concluído {ag.realizadoEm ? `(${new Date(ag.realizadoEm).toLocaleDateString('pt-BR')})` : ''}
                      </td>

                      <td className="p-3.5 text-right whitespace-nowrap">
                        {p && (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => onViewPerson(p)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px] font-medium flex items-center gap-1 transition-colors"
                            >
                              <Eye className="w-3 h-3" /> Ficha
                            </button>
                            <button
                              onClick={() => imprimirFichaCompleta(p)}
                              title="Imprimir ficha completa"
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 transition-colors"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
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

