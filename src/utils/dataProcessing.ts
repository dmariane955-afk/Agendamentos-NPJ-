import { AreaDetection, LegalArea, Person, Slot, SystemState } from '../types';

export const SHEET_ID = '1IniZceCQrkM5lREjrrAUSRZQGivqUlwf-X59ZXSgfFw';
export const SHEET_GID = '807753066';
export const DEFAULT_ADVOGADOS = ['Diego Taschetto', 'Camila Jaroszevski'];

export function getCampo(obj: Record<string, any>, chavesPossiveis: string[]): string {
  if (!obj || typeof obj !== 'object') return '';
  const keys = Object.keys(obj);
  const lowKeys = keys.map(k => String(k).toLowerCase().trim());

  for (const ch of chavesPossiveis) {
    const target = ch.toLowerCase().trim();
    for (let i = 0; i < keys.length; i++) {
      if (lowKeys[i].includes(target) && obj[keys[i]] != null && String(obj[keys[i]]).trim() !== '') {
        return String(obj[keys[i]]).trim();
      }
    }
  }
  return '';
}

export function pegarRelatoCompleto(obj: Record<string, any>): string {
  if (!obj) return '';
  const relatoDireto = getCampo(obj, [
    'resumo breve', 'problema ou situação', 'expectativas', 'relato', 'descreva', 
    'situação', 'qual o seu problema', 'motivo', 'caso', 'conte seu problema'
  ]);
  if (relatoDireto && relatoDireto.length > 5) return relatoDireto;

  let maxTexto = '';
  Object.values(obj).forEach(val => {
    const s = String(val || '').trim();
    if (s.length > maxTexto.length && s.length > 25 && !s.includes('@') && !s.match(/^\d{10,14}$/)) {
      maxTexto = s;
    }
  });
  return maxTexto;
}

export function detectarArea(texto: string): AreaDetection {
  if (!texto) return { area: 'Cível', palavras: [] };
  const s = String(texto).toLowerCase();
  
  const dicionario: { area: LegalArea; palavras: string[] }[] = [
    { area: 'Trabalhista', palavras: ['trabalho', 'emprego', 'salário', 'patrão', 'demissão', 'clt', 'fgts', 'horas extras', 'verbas', 'carteira de trabalho', 'justa causa', 'empresa'] },
    { area: 'Família', palavras: ['divórcio', 'pensão', 'guarda', 'alimentos', 'casamento', 'filho', 'visita', 'separação', 'paternidade', 'inventário', 'herança', 'testamento'] },
    { area: 'Consumidor', palavras: ['produto', 'loja', 'golpe', 'banco', 'cartão', 'urbs', 'compra', 'defeito', 'garantia', 'juros', 'cobrança indevida', 'telefonia', 'nome sujo', 'serasa', 'spc'] },
    { area: 'Criminal', palavras: ['crime', 'delegacia', 'boletim', 'ameaça', 'roubo', 'furto', 'agressão', 'polícia', 'processo penal', 'audiência de custódia', 'b.o', 'lesão'] },
    { area: 'Previdenciário', palavras: ['inss', 'aposentadoria', 'auxílio', 'bpc', 'loas', 'benefício', 'perícia', 'doença', 'invalidez', 'pensão por morte'] },
    { area: 'Cível', palavras: ['contrato', 'cobrança', 'dívida', 'indenização', 'vizinho', 'imóvel', 'aluguel', 'despejo', 'usucapião', 'danos morais', 'acidente'] }
  ];

  for (const item of dicionario) {
    const achadas = item.palavras.filter(p => s.includes(p));
    if (achadas.length > 0) {
      return { area: item.area, palavras: achadas };
    }
  }
  return { area: 'Cível', palavras: [] };
}

export function gerarIdEstavel(obj: Record<string, any>): string {
  const timestamp = getCampo(obj, ['carimbo', 'data/hora', 'timestamp', 'date', 'hora']);
  const email = getCampo(obj, ['e-mail', 'email']);
  const cpf = getCampo(obj, ['cpf']).replace(/\D/g, '');
  const tel = getCampo(obj, ['telefone', 'whatsapp', 'celular', 'contato']).replace(/\D/g, '');
  const nome = getCampo(obj, ['nome completo', 'seu nome', 'nome']).toLowerCase().trim();

  if (timestamp && nome) return 'ts_' + timestamp.replace(/[^0-9]/g, '') + '_' + nome.slice(0, 15);
  if (cpf && cpf.length >= 8) return 'cpf_' + cpf;
  if (email && email.includes('@')) return 'em_' + email.trim().toLowerCase();
  if (tel && tel.length >= 8 && nome) return 'tel_' + tel + '_' + nome.slice(0, 10);
  if (nome) return 'nom_' + nome.replace(/\s+/g, '_');
  return 'p_' + Math.random().toString(36).substring(2, 10);
}

export function parseCSVRobust(csv: string): string[][] {
  const rows: string[][] = [];
  let curRow: string[] = [];
  let cur = '';
  let inQuotes = false;

  for (let i = 0; i < csv.length; i++) {
    const c = csv[i];
    if (c === '"') {
      if (inQuotes && csv[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (c === ',' && !inQuotes) {
      curRow.push(cur);
      cur = '';
    } else if ((c === '\n' || c === '\r') && !inQuotes) {
      if (cur !== '' || curRow.length > 0) {
        curRow.push(cur);
        rows.push(curRow);
        curRow = [];
        cur = '';
      }
      if (c === '\r' && csv[i + 1] === '\n') i++;
    } else {
      cur += c;
    }
  }
  if (cur !== '' || curRow.length > 0) {
    curRow.push(cur);
    rows.push(curRow);
  }
  return rows;
}

export function gerarEstadoInicial(): SystemState {
  const hoje = new Date();
  const d1 = new Date(hoje); d1.setDate(hoje.getDate() + 1);
  const d2 = new Date(hoje); d2.setDate(hoje.getDate() + 2);

  const fDate = (d: Date) => d.toISOString().slice(0, 10);

  const slotsIniciais: Slot[] = [
    { id: 's1', data: fDate(d1), ini: '17:30', fim: '17:50', adv: DEFAULT_ADVOGADOS[0], status: 'Livre' },
    { id: 's2', data: fDate(d1), ini: '17:50', fim: '18:10', adv: DEFAULT_ADVOGADOS[0], status: 'Livre' },
    { id: 's3', data: fDate(d2), ini: '17:30', fim: '17:50', adv: DEFAULT_ADVOGADOS[1], status: 'Livre' },
    { id: 's4', data: fDate(d2), ini: '17:50', fim: '18:10', adv: DEFAULT_ADVOGADOS[1], status: 'Livre' }
  ];

  return {
    pessoas: [],
    slots: slotsIniciais,
    ags: [],
    config: {
      ordem: ['Urgente', 'Alta', 'Normal'],
      advogados: DEFAULT_ADVOGADOS,
      syncIntervalSeconds: 30
    },
    meta: {
      lastSync: null,
      syncStatus: 'ONLINE',
      lastError: null,
      totalSheetRecords: 0
    }
  };
}

export function imprimirFichaCompleta(p: Person) {
  const win = window.open('', '_blank', 'width=900,height=900');
  if (!win) return;

  let rawHtml = '';
  if (p.raw && Object.keys(p.raw).length > 0) {
    rawHtml = `
      <h3 style="margin-top:24px; font-size:14px; color:#002B5C; text-transform:uppercase;">Respostas Originais do Formulário Google Forms</h3>
      <table border="1" cellpadding="8" style="border-collapse:collapse; width:100%; font-size:12px; margin-top:8px; border-color:#CBD5E1;">
        ${Object.entries(p.raw).map(([k, v]) => `
          <tr>
            <td style="background:#F1F5F9; font-weight:bold; width:35%; color:#334155;">${k}</td>
            <td style="color:#0F172A;">${String(v || '-').replace(/</g, '&lt;')}</td>
          </tr>
        `).join('')}
      </table>
    `;
  }

  win.document.write(`
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="utf-8">
      <title>Ficha NPJ - ${p.nome}</title>
      <style>
        body { font-family: 'Segoe UI', Arial, sans-serif; padding: 35px; color: #1E293B; line-height: 1.5; }
        .header { border-bottom: 2px solid #002B5C; padding-bottom: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-end; }
        .title { font-size: 22px; font-weight: bold; color: #002B5C; margin: 0; }
        .subtitle { font-size: 12px; color: #64748B; margin-top: 4px; }
        .box { background: #F8FAFC; border: 1px solid #E2E8F0; padding: 15px; border-radius: 8px; margin-top: 15px; }
        .badge { display: inline-block; padding: 3px 10px; border-radius: 99px; font-size: 12px; font-weight: bold; background: #DBEAFE; color: #1E40AF; border: 1px solid #BFDBFE; }
        @media print {
          .no-print { display: none !important; }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div>
          <div class="title">NPJ ESTÁCIO CURITIBA</div>
          <div class="subtitle">Núcleo de Prática Jurídica • Ficha de Atendimento e Triagem</div>
        </div>
        <div style="text-align:right;">
          <span class="badge">${p.det?.area || 'Cível'}</span>
          <div style="font-size:11px; color:#64748B; margin-top:4px;">Emissão: ${new Date().toLocaleDateString('pt-BR')}</div>
        </div>
      </div>

      <div style="display:grid; grid-template-columns: 1fr 1fr; gap:12px; font-size:13px; margin-top:16px;">
        <div><b>Nome do Assistido:</b> ${p.nome}</div>
        <div><b>Telefone / WhatsApp:</b> ${p.tel || 'Não informado'}</div>
        <div><b>CPF:</b> ${p.cpf || 'Não informado'}</div>
        <div><b>E-mail:</b> ${p.email || 'Não informado'}</div>
        <div><b>Data de Triagem:</b> ${p.triagem || '-'}</div>
        <div><b>Prioridade:</b> ${p.prio || 'Normal'}</div>
        <div><b>Status Atual:</b> ${p.status}</div>
        <div><b>Parte Contrariada:</b> ${p.parte || 'Não informada'}</div>
      </div>

      <div class="box">
        <b style="color:#002B5C; font-size:12px; text-transform:uppercase;">Relato / Problema Apresentado:</b>
        <div style="margin-top:8px; font-size:13px; white-space:pre-wrap; line-height:1.6;">${(p.relato || 'Sem relato preenchido').replace(/</g, '&lt;')}</div>
      </div>

      ${rawHtml}

      <div style="margin-top:45px; padding-top:20px; border-top:1px dashed #CBD5E1; display:flex; justify-content:space-between; font-size:11px; color:#64748B;">
        <div>Assinatura do Atendente / Aluno: _____________________________</div>
        <div>Visto do Professor / Advogado: _____________________________</div>
      </div>

      <div class="no-print" style="margin-top:30px; text-align:center;">
        <button onclick="window.print()" style="background:#002B5C; color:white; padding:12px 28px; border-radius:99px; border:none; font-weight:bold; font-size:14px; cursor:pointer; box-shadow:0 4px 12px rgba(0,43,92,0.2);">
          🖨️ Imprimir Esta Ficha
        </button>
      </div>
    </body>
    </html>
  `);
  win.document.close();
}
