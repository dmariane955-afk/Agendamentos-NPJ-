/**
 * ============================================================================
 * NPJ ESTÁCIO CURITIBA - SISTEMA DE AGENDAMENTOS E GESTÃO JURÍDICA
 * Arquivo: Code.gs (Google Apps Script)
 * Planilha ID: 1IniZceCQrkM5lREjrrAUSRZQGivqUlwf-X59ZXSgfFw
 * Aba GID: 807753066
 * ============================================================================
 */

// Configurações globais da Planilha
const CONFIG = {
  SPREADSHEET_ID: '1IniZceCQrkM5lREjrrAUSRZQGivqUlwf-X59ZXSgfFw',
  TARGET_GID: 807753066,
  OPERATIONAL_SHEET_NAME: 'NPJ_Operacional',
  SLOTS_SHEET_NAME: 'NPJ_Slots'
};

/**
 * Ponto de entrada do Web App (HTTP GET)
 * Serve a interface HTML ou retorna dados JSON quando requisitado por API
 */
function doGet(e) {
  // Se requisitado parâmetro de API ou JSONP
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

  // Renderiza a interface do Web App
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('NPJ ESTÁCIO CURITIBA - AGENDAMENTOS')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Ponto de entrada HTTP POST para sincronização e gravação de dados
 */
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

/**
 * Obtém a planilha principal do Google Sheets
 */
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

/**
 * Localiza a aba de Respostas pelo GID ou pelo nome
 */
function getResponsesSheet(ss) {
  const sheets = ss.getSheets();
  
  // 1. Tentar localizar exatamente pelo GID fornecido
  for (let i = 0; i < sheets.length; i++) {
    if (sheets[i].getSheetId() === CONFIG.TARGET_GID) {
      return sheets[i];
    }
  }
  
  // 2. Tentar por nomes conhecidos de formulário
  const commonNames = ['Respostas ao formulário 1', 'Form Responses 1', 'Respostas', 'Respostas do formulário'];
  for (let i = 0; i < sheets.length; i++) {
    if (commonNames.includes(sheets[i].getName())) {
      return sheets[i];
    }
  }
  
  // 3. Fallback: primeira aba da planilha
  return sheets[0];
}

/**
 * Lê os dados da planilha de respostas do formulário (Google Sheets)
 * Converte cada linha em um objeto com chaves correspondentes aos cabeçalhos
 */
function getSheetData() {
  try {
    const ss = getSpreadsheet();
    const sheet = getResponsesSheet(ss);
    
    if (!sheet) {
      throw new Error('Aba da planilha não encontrada.');
    }
    
    const values = sheet.getDataRange().getDisplayValues();
    if (!values || values.length < 2) {
      return [];
    }
    
    // Cabeçalhos limpos (remove BOM, espaços extras)
    const headers = values[0].map(function(h) {
      return String(h || '').replace(/^\uFEFF/, '').trim();
    });
    
    const records = [];
    
    for (let r = 1; r < values.length; r++) {
      const row = values[r];
      // Ignora linhas totalmente em branco
      const hasContent = row.some(function(cell) {
        return String(cell || '').trim() !== '';
      });
      
      if (!hasContent) continue;
      
      const record = {
        _rowIndex: r + 1 // Número da linha física na planilha
      };
      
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

/**
 * Obtém ou cria a aba para dados operacionais (Prioridade, Status, Agendamentos)
 */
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

/**
 * Lê os dados operacionais salvos (NPJ_Operacional)
 */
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

/**
 * Lê os slots de disponibilidade salvos (NPJ_Slots)
 */
function getSlotsData() {
  try {
    const ss = getSpreadsheet();
    const sheet = ss.getSheetByName(CONFIG.SLOTS_SHEET_NAME);
    if (!sheet) {
      return getDefaultSlots();
    }

    const values = sheet.getDataRange().getDisplayValues();
    if (!values || values.length < 2) {
      return getDefaultSlots();
    }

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
    console.warn('Aviso em getSlotsData:', error);
    return getDefaultSlots();
  }
}

/**
 * Slots padrão iniciais caso a aba ainda não exista
 */
function getDefaultSlots() {
  const hoje = new Date();
  const d1 = new Date(hoje);
  d1.setDate(hoje.getDate() + 1);
  const d2 = new Date(hoje);
  d2.setDate(hoje.getDate() + 2);
  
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

/**
 * Obtém todo o estado do sistema em uma única chamada de alta performance
 */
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

/**
 * Salva dados operacionais com bloqueio de concorrência (LockService)
 */
function saveOperationalData(recordsMap) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000); // Aguarda até 10s para exclusividade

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

    // Reescreve os dados operacionais de forma atômica
    sheet.clearContents();
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#E2E8F0');
    sheet.setFrozenRows(1);

    if (rows.length > 0) {
      sheet.getRange(2, 1, rows.length, headers.length).setValues(rows);
    }

    return { success: true, count: rows.length };
  } catch (error) {
    console.error('Erro em saveOperationalData:', error);
    throw new Error('Falha ao salvar dados operacionais: ' + error.message);
  } finally {
    lock.releaseLock();
  }
}

/**
 * Salva os slots de disponibilidade na planilha com LockService
 */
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
    console.error('Erro em saveSlotsData:', error);
    throw new Error('Falha ao salvar slots: ' + error.message);
  } finally {
    lock.releaseLock();
  }
}

/**
 * Salva o estado completo (agendamentos + slots + pessoas modificadas)
 */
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
