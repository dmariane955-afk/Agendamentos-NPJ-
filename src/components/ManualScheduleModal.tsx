import React, { useState } from 'react';
import { Person, Slot } from '../types';
import { X, Calendar, Clock, AlertCircle } from 'lucide-react';

interface ManualScheduleModalProps {
  person: Person | null;
  slots: Slot[];
  onClose: () => void;
  onConfirm: (personId: string, slotId: string) => void;
}

export const ManualScheduleModal: React.FC<ManualScheduleModalProps> = ({
  person,
  slots,
  onClose,
  onConfirm
}) => {
  const [selectedSlotId, setSelectedSlotId] = useState<string>('');

  if (!person) return null;

  const slotsLivres = slots
    .filter(s => s.status === 'Livre')
    .sort((a, b) => (a.data + ' ' + a.ini).localeCompare(b.data + ' ' + b.ini));

  const handleConfirm = () => {
    if (!selectedSlotId) return;
    onConfirm(person.id, selectedSlotId);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl p-6 w-full max-w-[560px] max-h-[90vh] overflow-y-auto shadow-xl border border-slate-200 space-y-5">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-blue-600" />
            <h3 className="font-bold text-slate-900 text-base">Agendamento Manual</h3>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Card Assistido */}
        <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 text-xs">
          <div className="font-semibold text-slate-900 text-sm">{person.nome}</div>
          <div className="text-slate-500 mt-1 flex items-center gap-2">
            <span>Área: <b className="text-blue-600">{person.det?.area || 'Cível'}</b></span>
            <span>•</span>
            <span>Tel: <b>{person.tel || 'Não informado'}</b></span>
          </div>
        </div>

        {/* Seleção de Horário */}
        <div className="space-y-2.5">
          <label className="font-semibold text-slate-700 text-xs flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>Selecione um Horário Livre Disponível *</span>
          </label>

          {slotsLivres.length === 0 ? (
            <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
              <span>
                Não existem horários livres cadastrados. Adicione novos horários na aba <b>⏰ Disponibilidade</b>.
              </span>
            </div>
          ) : (
            <div className="max-h-[240px] overflow-y-auto space-y-2 pr-1">
              {slotsLivres.map((s) => {
                const isSelected = selectedSlotId === s.id;
                return (
                  <label
                    key={s.id}
                    className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/70 shadow-xs'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="slot_radio"
                        value={s.id}
                        checked={isSelected}
                        onChange={() => setSelectedSlotId(s.id)}
                        className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                      />
                      <div>
                        <div className="font-semibold text-slate-900 text-xs">
                          📅 {s.data} • ⏰ {s.ini} às {s.fim}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Advogado(a): <b>{s.adv}</b>
                        </div>
                      </div>
                    </div>

                    <span className="text-[10px] px-2 py-0.5 rounded font-bold uppercase bg-green-100 text-green-800">
                      Livre
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        {/* Botões */}
        <div className="flex gap-2.5 pt-3 border-t border-slate-100">
          <button
            onClick={onClose}
            className="flex-1 h-10 rounded-xl border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-50 transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleConfirm}
            disabled={!selectedSlotId || slotsLivres.length === 0}
            className="flex-1 h-10 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium disabled:opacity-50 disabled:cursor-not-allowed shadow-xs transition-colors"
          >
            Confirmar Agendamento
          </button>
        </div>

      </div>
    </div>
  );
};

