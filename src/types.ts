export type Priority = 'Urgente' | 'Alta' | 'Normal';
export type PersonStatus = 'Aguardando' | 'Agendado' | 'Confirmado' | 'Realizado' | 'Cancelado';
export type AppointmentStatus = 'Pendente' | 'Agendado' | 'Confirmado' | 'Realizado' | 'Cancelado';
export type SlotStatus = 'Livre' | 'Ocupado';
export type LegalArea = 'Cível' | 'Trabalhista' | 'Família' | 'Consumidor' | 'Criminal' | 'Previdenciário';

export interface AreaDetection {
  area: LegalArea;
  palavras: string[];
}

export interface Person {
  id: string;
  idEstavel: string;
  nome: string;
  tel: string;
  cpf: string;
  email: string;
  relato: string;
  parte?: string;
  triagem: string;
  prio: Priority;
  status: PersonStatus;
  det: AreaDetection;
  raw: Record<string, string>;
}

export interface Slot {
  id: string;
  data: string;
  ini: string;
  fim: string;
  adv: string;
  status: SlotStatus;
}

export interface Appointment {
  id: string;
  pessoa_id: string;
  slot_id: string;
  data: string;
  ini: string;
  fim?: string;
  adv: string;
  tipo: LegalArea | string;
  status: AppointmentStatus;
  realizadoEm?: string;
}

export interface ContactRecord {
  id: string;
  nome: string;
  telefone: string;
  assuntoOuArea?: string;
  responsavelOuOrientador?: string;
  observacoes?: string;
  origem: 'Atual (Fila/Agendamento)' | 'Histórico NPJ' | 'Manual';
  statusAtual?: string;
  cpf?: string;
  email?: string;
  dataRegistro?: string;
  pessoaIdOriginal?: string;
}

export interface SystemState {
  pessoas: Person[];
  slots: Slot[];
  ags: Appointment[];
  contatosCustom?: ContactRecord[];
  config: {
    ordem: Priority[];
    advogados: string[];
    syncIntervalSeconds: number;
    spreadsheetId?: string;
    sheetTitle?: string;
  };
  meta: {
    lastSync: string | null;
    syncStatus: 'ONLINE' | 'SINCRONIZANDO' | 'ERRO' | 'OFFLINE';
    lastError: string | null;
    totalSheetRecords: number;
  };
}

export type TabKey = 
  | 'dashboard'
  | 'fila'
  | 'agendamentos'
  | 'realizados'
  | 'disponibilidade'
  | 'contatos'
  | 'previa'
  | 'pessoas'
  | 'config';
