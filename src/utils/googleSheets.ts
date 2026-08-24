export interface DriveSpreadsheetFile {
  id: string;
  name: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export interface SheetMetadata {
  spreadsheetId: string;
  title: string;
  sheets: {
    sheetId: number;
    title: string;
    rowCount?: number;
    columnCount?: number;
  }[];
}

/**
 * List spreadsheets from user's Google Drive
 */
export async function listUserSpreadsheetsFromDrive(accessToken: string): Promise<DriveSpreadsheetFile[]> {
  const query = encodeURIComponent("mimeType='application/vnd.google-apps.spreadsheet' and trashed=false");
  const url = `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,modifiedTime,webViewLink)&orderBy=modifiedTime desc&pageSize=25`;
  
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || `Erro ao listar planilhas do Google Drive: ${res.statusText}`);
  }

  const data = await res.json();
  return data.files || [];
}

/**
 * Fetch spreadsheet metadata to get tab names dynamically
 */
export async function fetchSpreadsheetMetadata(spreadsheetId: string, accessToken: string): Promise<SheetMetadata> {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=spreadsheetId,properties.title,sheets.properties`;
  
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || `Erro ao carregar metadados da planilha: ${res.statusText}`);
  }

  const data = await res.json();
  return {
    spreadsheetId: data.spreadsheetId,
    title: data.properties?.title || 'Planilha Sem Título',
    sheets: (data.sheets || []).map((s: any) => ({
      sheetId: s.properties?.sheetId,
      title: s.properties?.title || 'Sheet1',
      rowCount: s.properties?.gridProperties?.rowCount,
      columnCount: s.properties?.gridProperties?.columnCount
    }))
  };
}

/**
 * Read all values from a sheet tab
 */
export async function fetchSheetValues(
  spreadsheetId: string, 
  sheetTitleOrRange: string, 
  accessToken: string
): Promise<string[][]> {
  // If no range specified, read the whole sheet tab
  const range = sheetTitleOrRange.includes('!') ? sheetTitleOrRange : `'${sheetTitleOrRange}'!A1:ZZ`;
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}?valueRenderOption=FORMATTED_VALUE`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || `Erro ao ler dados da planilha: ${res.statusText}`);
    }

    const data = await res.json();
    return (data.values as string[][]) || [];
  } catch (err: any) {
    clearTimeout(timeout);
    throw err;
  }
}

/**
 * Append row to a spreadsheet tab with user confirmation requirement
 */
export async function appendRowToSheet(
  spreadsheetId: string,
  sheetTitle: string,
  rowValues: string[],
  accessToken: string
): Promise<any> {
  const range = `'${sheetTitle}'!A:ZZ`;
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      values: [rowValues],
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || `Erro ao gravar linha na planilha: ${res.statusText}`);
  }

  return await res.json();
}

/**
 * Create a brand new Google Spreadsheet in the user's Google Drive
 */
export async function createNewSpreadsheet(
  title: string,
  accessToken: string,
  headers: string[] = [
    'Carimbo de data/hora',
    'Nome Completo',
    'Telefone / WhatsApp',
    'CPF',
    'E-mail',
    'Área',
    'Resumo breve do problema ou situação',
    'Prioridade',
    'Status'
  ]
): Promise<{ spreadsheetId: string; url: string }> {
  const url = 'https://sheets.googleapis.com/v4/spreadsheets';
  
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: { title },
      sheets: [
        {
          properties: {
            title: 'Respostas do Formulário',
            gridProperties: { rowCount: 1000, columnCount: 20 }
          },
          data: [
            {
              startRow: 0,
              startColumn: 0,
              rowData: [
                {
                  values: headers.map(h => ({
                    userEnteredValue: { stringValue: h },
                    userEnteredFormat: {
                      textFormat: { bold: true, foregroundColor: { red: 1, green: 1, blue: 1 } },
                      backgroundColor: { red: 0, green: 0.17, blue: 0.36 }
                    }
                  }))
                }
              ]
            }
          ]
        }
      ]
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || `Erro ao criar nova planilha: ${res.statusText}`);
  }

  const data = await res.json();
  return {
    spreadsheetId: data.spreadsheetId,
    url: data.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${data.spreadsheetId}/edit`
  };
}
