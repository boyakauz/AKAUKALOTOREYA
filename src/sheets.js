const { google } = require('googleapis');
const path = require('path');

// Google Sheets autentifikatsiya
let sheetsAuth = null;
let sheetsAPI = null;

async function initializeSheets() {
  try {
    const credentialsPath = path.join(__dirname, '..', 'credentials.json');
    const auth = new google.auth.GoogleAuth({
      keyFile: credentialsPath,
      scopes: ['https://www.googleapis.com/auth/spreadsheets'],
    });

    sheetsAuth = await auth.getClient();
    sheetsAPI = google.sheets({ version: 'v4', auth: sheetsAuth });
    
    console.log('✅ Google Sheets API tayyor');
    return true;
  } catch (error) {
    console.error('❌ Google Sheets xatosi:', error.message);
    return false;
  }
}

// Sheets ID dan faqat ID ni olish
function extractSheetId(input) {
  if (!input) return null;
  
  // Agar link bo'lsa
  if (input.includes('docs.google.com')) {
    const match = input.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    return match ? match[1] : null;
  }
  
  // Agar ID bo'lsa
  return input;
}

// Yangi jadval yaratish (formatli)
async function createFormattedSheet(sheetId, sheetName, ticketsData) {
  try {
    if (!sheetsAPI) {
      await initializeSheets();
    }

    // 1. Yangi sheet yaratish
    await sheetsAPI.spreadsheets.batchUpdate({
      spreadsheetId: sheetId,
      resource: {
        requests: [
          {
            addSheet: {
              properties: {
                title: sheetName,
                gridProperties: {
                  rowCount: ticketsData.length + 1,
                  columnCount: 6,
                  frozenRowCount: 1,
                },
              },
            },
          },
        ],
      },
    });

    // 2. Sarlavhalarni yozish
    const headers = [
      ['НОМИ', 'БИЛЕТ', 'НОМЕР', 'Касса', 'Оператор', 'Чек по операции']
    ];

    await sheetsAPI.spreadsheets.values.update({
      spreadsheetId: sheetId,
      range: `${sheetName}!A1:F1`,
      valueInputOption: 'RAW',
      resource: {
        values: headers,
      },
    });

    // 3. Biletlarni yozish
    const rows = ticketsData.map((ticket, index) => [
      '', // НОМИ - bo'sh
      ticket.ticket, // БИЛЕТ
      '', // НОМЕР - bo'sh
      ticket.kassaName, // Касса
      ticket.operatorName, // Оператор
      '', // Чек - bo'sh
    ]);

    await sheetsAPI.spreadsheets.values.update({
      spreadsheetId: sheetId,
      range: `${sheetName}!A2:F${rows.length + 1}`,
      valueInputOption: 'RAW',
      resource: {
        values: rows,
      },
    });

    // 4. Formatlash (ranglar va qalin matn)
    const sheetInfo = await sheetsAPI.spreadsheets.get({
      spreadsheetId: sheetId,
    });
    
    const sheet = sheetInfo.data.sheets.find(s => s.properties.title === sheetName);
    const sheetIdNum = sheet.properties.sheetId;

    await sheetsAPI.spreadsheets.batchUpdate({
      spreadsheetId: sheetId,
      resource: {
        requests: [
          // Sarlavhalarni qalin qilish
          {
            repeatCell: {
              range: {
                sheetId: sheetIdNum,
                startRowIndex: 0,
                endRowIndex: 1,
              },
              cell: {
                userEnteredFormat: {
                  textFormat: {
                    bold: true,
                    fontSize: 11,
                  },
                  backgroundColor: {
                    red: 0.9,
                    green: 0.9,
                    blue: 0.9,
                  },
                },
              },
              fields: 'userEnteredFormat(textFormat,backgroundColor)',
            },
          },
          // B ustuni (БИЛЕТ) - qizil
          {
            repeatCell: {
              range: {
                sheetId: sheetIdNum,
                startRowIndex: 0,
                endRowIndex: 1,
                startColumnIndex: 1,
                endColumnIndex: 2,
              },
              cell: {
                userEnteredFormat: {
                  backgroundColor: {
                    red: 1.0,
                    green: 0.8,
                    blue: 0.8,
                  },
                },
              },
              fields: 'userEnteredFormat.backgroundColor',
            },
          },
          // D ustuni (Касса) - ko'k
          {
            repeatCell: {
              range: {
                sheetId: sheetIdNum,
                startRowIndex: 0,
                endRowIndex: 1,
                startColumnIndex: 3,
                endColumnIndex: 4,
              },
              cell: {
                userEnteredFormat: {
                  backgroundColor: {
                    red: 0.8,
                    green: 0.9,
                    blue: 1.0,
                  },
                },
              },
              fields: 'userEnteredFormat.backgroundColor',
            },
          },
          // F ustuni (Чек) - qizil
          {
            repeatCell: {
              range: {
                sheetId: sheetIdNum,
                startRowIndex: 0,
                endRowIndex: 1,
                startColumnIndex: 5,
                endColumnIndex: 6,
              },
              cell: {
                userEnteredFormat: {
                  backgroundColor: {
                    red: 1.0,
                    green: 0.8,
                    blue: 0.8,
                  },
                },
              },
              fields: 'userEnteredFormat.backgroundColor',
            },
          },
          // Ustunlar kengligini sozlash
          {
            updateDimensionProperties: {
              range: {
                sheetId: sheetIdNum,
                dimension: 'COLUMNS',
                startIndex: 0,
                endIndex: 1,
              },
              properties: {
                pixelSize: 150,
              },
              fields: 'pixelSize',
            },
          },
          {
            updateDimensionProperties: {
              range: {
                sheetId: sheetIdNum,
                dimension: 'COLUMNS',
                startIndex: 1,
                endIndex: 2,
              },
              properties: {
                pixelSize: 120,
              },
              fields: 'pixelSize',
            },
          },
          {
            updateDimensionProperties: {
              range: {
                sheetId: sheetIdNum,
                dimension: 'COLUMNS',
                startIndex: 2,
                endIndex: 3,
              },
              properties: {
                pixelSize: 150,
              },
              fields: 'pixelSize',
            },
          },
        ],
      },
    });

    console.log(`✅ Jadval yaratildi: ${sheetName}`);
    return true;
  } catch (error) {
    console.error('❌ Jadval yaratishda xato:', error.message);
    return false;
  }
}

// Bilet ma'lumotlarini yozish (tasdiqlanganda)
async function writeTicketData(sheetId, sheetName, ticketNumber, userName, phoneNumber, checkId) {
  try {
    if (!sheetsAPI) {
      await initializeSheets();
    }

    // Bilet qatorini topish
    const response = await sheetsAPI.spreadsheets.values.get({
      spreadsheetId: sheetId,
      range: `${sheetName}!B:B`,
    });

    const rows = response.data.values || [];
    let rowIndex = -1;

    for (let i = 1; i < rows.length; i++) {
      if (rows[i][0] === ticketNumber) {
        rowIndex = i + 1; // +1 chunki Google Sheets 1 dan boshlanadi
        break;
      }
    }

    if (rowIndex === -1) {
      console.log('❌ Bilet topilmadi:', ticketNumber);
      return false;
    }

    // Ma'lumotlarni yozish
    await sheetsAPI.spreadsheets.values.update({
      spreadsheetId: sheetId,
      range: `${sheetName}!A${rowIndex}:C${rowIndex}`,
      valueInputOption: 'RAW',
      resource: {
        values: [[userName, ticketNumber, phoneNumber]],
      },
    });

    // Chek ID ni yozish
    await sheetsAPI.spreadsheets.values.update({
      spreadsheetId: sheetId,
      range: `${sheetName}!F${rowIndex}`,
      valueInputOption: 'RAW',
      resource: {
        values: [[checkId]],
      },
    });

    console.log(`✅ Ma'lumotlar yozildi: ${ticketNumber}`);
    return true;
  } catch (error) {
    console.error('❌ Ma'lumot yozishda xato:', error.message);
    return false;
  }
}

// Bo'sh bilet topish
async function findEmptyTicket(sheetId, sheetName) {
  try {
    if (!sheetsAPI) {
      await initializeSheets();
    }

    const response = await sheetsAPI.spreadsheets.values.get({
      spreadsheetId: sheetId,
      range: `${sheetName}!A:C`,
    });

    const rows = response.data.values || [];

    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      // Agar A va C ustunlar bo'sh bo'lsa
      if (!row[0] && !row[2] && row[1]) {
        return {
          found: true,
          ticket: row[1],
          rowIndex: i + 1,
        };
      }
    }

    return { found: false };
  } catch (error) {
    console.error('❌ Bo\'sh bilet qidirishda xato:', error.message);
    return { found: false, error: error.message };
  }
}

// Statistika olish
async function getKassaStats(sheetId, sheetName) {
  try {
    if (!sheetsAPI) {
      await initializeSheets();
    }

    const response = await sheetsAPI.spreadsheets.values.get({
      spreadsheetId: sheetId,
      range: `${sheetName}!A:C`,
    });

    const rows = response.data.values || [];
    const totalTickets = rows.length - 1; // Sarlavhani hisobga olmaslik
    let usedTickets = 0;

    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      // Agar A yoki C ustun to'ldirilgan bo'lsa
      if (row[0] || row[2]) {
        usedTickets++;
      }
    }

    const remaining = totalTickets - usedTickets;
    const percentage = ((usedTickets / totalTickets) * 100).toFixed(1);

    return {
      total: totalTickets,
      used: usedTickets,
      remaining: remaining,
      percentage: percentage,
    };
  } catch (error) {
    console.error('❌ Statistika olishda xato:', error.message);
    return null;
  }
}

module.exports = {
  initializeSheets,
  extractSheetId,
  createFormattedSheet,
  writeTicketData,
  findEmptyTicket,
  getKassaStats,
};
