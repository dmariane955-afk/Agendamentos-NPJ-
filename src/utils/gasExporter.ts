import JSZip from 'jszip';

export const CODE_GS_CONTENT = `/**
 * ============================================================================
 * NPJ ESTÁCIO CURITIBA - SISTEMA DE AGENDAMENTOS E GESTÃO JURÍDICA
 * Arquivo: Code.gs (Google Apps Script)
 * Planilha ID: 1IniZceCQrkM5lREjrrAUSRZQGivqUlwf-X59ZXSgfFw
 * Aba GID: 807753066
 * ============================================================================
 */

const CONFIG = {
  SPREADSHEET_ID: '1IniZceCQrkM5lREjrrAUSRZQGivqUlwf-X59ZXSgfFw',
  TARGET_GID: 807753066,
  OPERATIONAL_SHEET_NAME: 'NPJ_Operacional',
  SLOTS_SHEET_NAME: 'NPJ_Slots'
};

function doGet(e) {
  if (e && e.parameter && e.parameter.action === 'getData') {
    const data = getFullSystemData();
    const jsonOutput = JSON.stringify(data);
    
    if (e.parameter.callback) {
      return ContentService.createTextOutput(e.parameter.callback + '(' + jsonOutput + ')')
        .setMimeType(ContentService.MimeType.JAVASCRIPT);
    }
    
    return ContentService.createTextOutput(jsonOutput)
      .setMimeType(ContentService.MimeType.JSON);
  }

  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('NPJ ESTÁCIO CURITIBA - AGENDAMENTOS')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doPost(e) {
  try {
    const contents = e.postData ? JSON.parse(e.postData.contents) : {};
    const action = contents.action;
    let result = { success: true };

    if (action === 'saveOperational') {
      result.data = saveOperationalData(contents.records);
    } else if (action === 'saveSlots') {
      result.data = saveSlotsData(contents.slots);
    } else if (action === 'saveFullState') {
      result.data = saveFullSystemState(contents.state);
    } else {
      result = { success: false, error: 'Ação desconhecida: ' + action };
    }

    return ContentService.createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({ success: false, error: error.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function getSpreadsheet() {
  if (CONFIG.SPREADSHEET_ID && CONFIG.SPREADSHEET_ID !== '') {
    try {
      return SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
    } catch (err) {
      console.warn('Falha ao abrir por ID fixo, tentando planilha ativa:', err);
    }
  }
  return SpreadsheetApp.getActiveSpreadsheet();
}

function getResponsesSheet(ss) {
  const sheets = ss.getSheets();
  for (let i = 0; i < sheets.length; i++) {
    if (sheets[i].getSheetId() === CONFIG.TARGET_GID) {
      return sheets[i];
    }
  }
  const commonNames = ['Respostas ao formulário 1', 'Form Responses 1', 'Respostas', 'Respostas do formulário'];
  for (let i = 0; i < sheets.length; i++) {
    if (commonNames.includes(sheets[i].getName())) {
      return sheets[i];
    }
  }
  return sheets[0];
}

function getSheetData() {
  try {
    const ss = getSpreadsheet();
    const sheet = getResponsesSheet(ss);
    
    if (!sheet) throw new Error('Aba da planilha não encontrada.');
    
    const values = sheet.getDataRange().getDisplayValues();
    if (!values || values.length < 2) return [];
    
    const headers = values[0].map(function(h) {
      return String(h || '').replace(/^\\uFEFF/, '').trim();
    });
    
    const records = [];
    for (let r = 1; r < values.length; r++) {
      const row = values[r];
      const hasContent = row.some(function(cell) {
        return String(cell || '').trim() !== '';
      });
      if (!hasContent) continue;
      
      const record = { _rowIndex: r + 1 };
      for (let c = 0; c < headers.length; c++) {
        const headerName = headers[c];
        if (headerName) {
          record[headerName] = row[c] !== undefined ? String(row[c]).trim() : '';
        }
      }
      records.push(record);
    }
    return records;
  } catch (error) {
    console.error('Erro em getSheetData:', error);
    throw new Error('Erro ao ler planilha: ' + error.message);
  }
}

function getOrCreateSheet(ss, sheetName, defaultHeaders) {
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    if (defaultHeaders && defaultHeaders.length > 0) {
      sheet.appendRow(defaultHeaders);
      sheet.getRange(1, 1, 1, defaultHeaders.length).setFontWeight('bold').setBackground('#E2E8F0');
      sheet.setFrozenRows(1);
    }
  }
  return sheet;
}

function getOperationalData() {
  try {
    const ss = getSpreadsheet();
    const sheet = ss.getSheetByName(CONFIG.OPERATIONAL_SHEET_NAME);
    if (!sheet) return {};

    const values = sheet.getDataRange().getDisplayValues();
    if (!values || values.length < 2) return {};

    const headers = values[0];
    const operationalMap = {};
    for (let i = 1; i < values.length; i++) {
      const row = values[i];
      const stableKey = String(row[0] || '').trim();
      if (!stableKey) continue;

      const obj = {};
      for (let j = 0; j < headers.length; j++) {
        obj[headers[j]] = row[j] || '';
      }
      operationalMap[stableKey] = obj;
    }
    return operationalMap;
  } catch (error) {
    console.warn('Aviso em getOperationalData:', error);
    return {};
  }
}

function getSlotsData() {
  try {
    const ss = getSpreadsheet();
    const sheet = ss.getSheetByName(CONFIG.SLOTS_SHEET_NAME);
    if (!sheet) return getDefaultSlots();

    const values = sheet.getDataRange().getDisplayValues();
    if (!values || values.length < 2) return getDefaultSlots();

    const headers = values[0];
    const slots = [];
    for (let i = 1; i < values.length; i++) {
      const row = values[i];
      if (!row[0]) continue;
      const slot = {};
      for (let j = 0; j < headers.length; j++) {
        slot[headers[j]] = row[j] || '';
      }
      slots.push(slot);
    }
    return slots.length > 0 ? slots : getDefaultSlots();
  } catch (error) {
    return getDefaultSlots();
  }
}

function getDefaultSlots() {
  const hoje = new Date();
  const d1 = new Date(hoje); d1.setDate(hoje.getDate() + 1);
  const d2 = new Date(hoje); d2.setDate(hoje.getDate() + 2);
  
  const formatDate = function(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const dia = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + dia;
  };

  return [
    { id: 's1', data: formatDate(d1), ini: '17:30', fim: '17:50', adv: 'Diego Taschetto', status: 'Livre' },
    { id: 's2', data: formatDate(d1), ini: '17:50', fim: '18:10', adv: 'Diego Taschetto', status: 'Livre' },
    { id: 's3', data: formatDate(d2), ini: '17:30', fim: '17:50', adv: 'Camila Jaroszevski', status: 'Livre' },
    { id: 's4', data: formatDate(d2), ini: '17:50', fim: '18:10', adv: 'Camila Jaroszevski', status: 'Livre' }
  ];
}

function getFullSystemData() {
  const sheetData = getSheetData();
  const operationalData = getOperationalData();
  const slotsData = getSlotsData();

  return {
    success: true,
    formResponses: sheetData,
    operational: operationalData,
    slots: slotsData,
    timestamp: new Date().toISOString(),
    sheetId: CONFIG.SPREADSHEET_ID,
    sheetGid: CONFIG.TARGET_GID
  };
}

function saveOperationalData(recordsMap) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const ss = getSpreadsheet();
    const headers = ['id_estavel', 'prioridade', 'status', 'slot_id', 'data_agendamento', 'hora_agendamento', 'advogado', 'tipo_area', 'notas', 'atualizado_em'];
    const sheet = getOrCreateSheet(ss, CONFIG.OPERATIONAL_SHEET_NAME, headers);

    const rows = [];
    const keys = Object.keys(recordsMap || {});
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const rec = recordsMap[k] || {};
      rows.push([
        k,
        rec.prioridade || rec.prio || 'Normal',
        rec.status || 'Aguardando',
        rec.slot_id || '',
        rec.data_agendamento || rec.data || '',
        rec.hora_agendamento || rec.ini || '',
        rec.advogado || rec.adv || '',
        rec.tipo_area || rec.tipo || '',
        rec.notas || '',
        new Date().toISOString()
      ]);
    }

    sheet.clearContents();
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#E2E8F0');
    sheet.setFrozenRows(1);

    if (rows.length > 0) {
      sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
    }
    return { success: true, count: rows.length };
  } catch (error) {
    throw new Error('Falha ao salvar dados operacionais: ' + error.message);
  } finally {
    lock.releaseLock();
  }
}

function saveSlotsData(slotsArray) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const ss = getSpreadsheet();
    const headers = ['id', 'data', 'ini', 'fim', 'adv', 'status'];
    const sheet = getOrCreateSheet(ss, CONFIG.SLOTS_SHEET_NAME, headers);

    const rows = (slotsArray || []).map(function(s) {
      return [
        s.id || 's_' + Date.now(),
        s.data || '',
        s.ini || '',
        s.fim || '',
        s.adv || '',
        s.status || 'Livre'
      ];
    });

    sheet.clearContents();
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#E2E8F0');
    sheet.setFrozenRows(1);

    if (rows.length > 0) {
      sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
    }
    return { success: true, count: rows.length };
  } catch (error) {
    throw new Error('Falha ao salvar slots: ' + error.message);
  } finally {
    lock.releaseLock();
  }
}

function saveFullSystemState(state) {
  if (!state) return { success: false, error: 'Estado vazio' };
  const opMap = {};
  if (state.pessoas && Array.isArray(state.pessoas)) {
    state.pessoas.forEach(function(p) {
      const stableKey = p.idEstavel || p.id || p.nome;
      opMap[stableKey] = {
        prioridade: p.prio || 'Normal',
        status: p.status || 'Aguardando',
        tipo_area: p.det ? p.det.area : 'Cível'
      };
    });
  }

  if (state.ags && Array.isArray(state.ags)) {
    state.ags.forEach(function(ag) {
      const p = (state.pessoas || []).find(function(x) { return x.id === ag.pessoa_id; });
      const key = p ? (p.idEstavel || p.id || p.nome) : ag.pessoa_id;
      if (key) {
        if (!opMap[key]) opMap[key] = {};
        opMap[key].status = ag.status || 'Agendado';
        opMap[key].slot_id = ag.slot_id || '';
        opMap[key].data_agendamento = ag.data || '';
        opMap[key].hora_agendamento = ag.ini || '';
        opMap[key].advogado = ag.adv || '';
      }
    });
  }

  const resOp = saveOperationalData(opMap);
  const resSlots = saveSlotsData(state.slots || []);
  return { success: true, op: resOp, slots: resSlots };
}
`;

export const README_MD_CONTENT = `# NPJ ESTÁCIO CURITIBA - SISTEMA DE AGENDAMENTOS (GOOGLE APPS SCRIPT WEB APP)

Este projeto transforma o sistema de agendamentos e triagem jurídica do **NPJ Estácio Curitiba** em uma **Aplicação Web real hospedada no Google Apps Script**, conectada diretamente à sua planilha Google Sheets.

---

## 📁 Estrutura do Projeto

\`\`\`text
NPJ_ESTACIO_WEBAPP/
├── Code.gs         # Backend Google Apps Script (leitura da planilha, LockService, API)
├── Index.html      # Frontend HTML5 + Tailwind CSS completo (todas as abas e recursos)
└── README.md       # Guia passo a passo de instalação e implantação
\`\`\`

---

## ⚙️ Dados da Planilha Configurada

- **Planilha Oficial:** https://docs.google.com/spreadsheets/d/1IniZceCQrkM5lREjrrAUSRZQGivqUlwf-X59ZXSgfFw/edit?gid=807753066
- **ID da Planilha:** \`1IniZceCQrkM5lREjrrAUSRZQGivqUlwf-X59ZXSgfFw\`
- **Aba de Respostas (GID):** \`807753066\`

---

## 🚀 Passo a Passo de Instalação no Google Apps Script

Siga os passos abaixo para colocar o sistema no ar em menos de 2 minutos:

### 1. Abrir o Apps Script a partir da Planilha
1. Abra a sua planilha Google Sheets no navegador.
2. No menu superior da planilha, clique em **Extensões** → **Apps Script**.
3. Será aberta uma nova aba com o editor de código do Google Apps Script.

### 2. Configurar o arquivo \`Code.gs\`
1. No painel esquerdo do Apps Script, selecione o arquivo \`Código.gs\` (ou \`Code.gs\`).
2. Apague todo o conteúdo que estiver lá.
3. Copie todo o conteúdo do arquivo \`Code.gs\` desta pasta e cole no editor.
4. Clique no ícone de **Salvar** (\`Ctrl + S\` / \`Cmd + S\`).

### 3. Criar e configurar o arquivo \`Index.html\`
1. No painel esquerdo, ao lado de **Arquivos**, clique no botão **\`+\`** (Adicionar um arquivo).
2. Escolha **HTML**.
3. Digite o nome exatamente como: \`Index\` (o Apps Script adicionará a extensão \`.html\` automaticamente).
4. Apague qualquer código padrão existente no arquivo \`Index.html\`.
5. Copie todo o conteúdo do arquivo \`Index.html\` desta pasta e cole nele.
6. Clique no ícone de **Salvar** (\`Ctrl + S\`).

### 4. Publicar como Aplicativo da Web (Web App)
1. No canto superior direito do Apps Script, clique no botão azul **Implantar** (Deploy) → **Nova implantação** (New deployment).
2. Na engrenagem ao lado de "Selecione o tipo", escolha **Aplicativo da Web** (Web app).
3. Preencha as configurações:
   - **Descrição:** \`NPJ Estácio Curitiba - V1.0\`
   - **Executar como:** **Eu**
   - **Quem pode acessar:** Escolha **Qualquer pessoa** (ou organização Estácio).
4. Clique no botão **Implantar**.
5. Na janela de autorização do Google:
   - Clique em **Revisar permissões**.
   - Escolha sua conta do Google.
   - Se aparecer "O Google não verificou este app", clique em **Avançado** e depois em **Acessar NPJ ESTÁCIO CURITIBA (não seguro)**.
   - Clique em **Permitir**.
6. Copie a **URL do aplicativo da Web** gerada (termina com \`/exec\`).

Pronto! Acesse o link \`/exec\` no seu navegador para utilizar o sistema completo.
`;

export async function downloadNPJZip(indexHtmlContent: string) {
  const zip = new JSZip();
  const folder = zip.folder('NPJ_ESTACIO_WEBAPP') || zip;
  
  folder.file('Code.gs', CODE_GS_CONTENT);
  folder.file('Index.html', indexHtmlContent);
  folder.file('README.md', README_MD_CONTENT);

  const content = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(content);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'NPJ_ESTACIO_WEBAPP.zip';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
