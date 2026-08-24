import React, { useState } from 'react';
import { X, Clock } from 'lucide-react';
import { DEFAULT_ADVOGADOS } from '../utils/dataProcessing';

interface NewSlotModalProps {
  onClose: () => void;
  onSave: (slotData: { data: string; ini: string; fim: string; adv: string }) => void;
  advogadosList: string[];
}

export const NewSlotModal: React.FC<NewSlotModalProps> = ({
  onClose,
  onSave,
  advogadosList
}) => {
  const hojeStr = new Date().toISOString().slice(0, 10);
  const [data, setData] = useState<string>(hojeStr);
  const [ini, setIni] = useState<string>('17:30');
  const [fim, setFim] = useState<string>('17:50');
  const [adv, setAdv] = useState<string>(advogadosList[0] || DEFAULT_ADVOGADOS[0]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!data || !ini || !fim || !adv) return;
    onSave({ data, ini, fim, adv });
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl p-6 w-full max-w-[500px] shadow-xl border border-slate-200 space-y-5">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Clock className="w-5 h-5 text-blue-600" />
            <h3 className="font-bold text-slate-900 text-base">Adicionar Novo Horário</h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-slate-700 block mb-1">Data do Atendimento *</label>
            <div className="relative">
              <input
                type="date"
                required
                value={data}
                onChange={(e) => setData(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-slate-700 block mb-1">Advogado(a) Responsável *</label>
            <select
              value={adv}
              onChange={(e) => setAdv(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
            >
              {advogadosList.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-slate-700 block mb-1">Horário Inicial *</label>
              <input
                type="time"
                required
                value={ini}
                onChange={(e) => setIni(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="font-semibold text-slate-700 block mb-1">Horário Final *</label>
              <input
                type="time"
                required
                value={fim}
                onChange={(e) => setFim(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 h-10 rounded-xl border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 h-10 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium shadow-xs transition-colors"
            >
              Salvar Horário
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};

