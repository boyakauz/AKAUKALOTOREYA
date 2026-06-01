const TelegramBot = require('node-telegram-bot-api');
require('dotenv').config();

// Modullarni import qilish
const config = require('./config');
const tickets = require('./tickets');
const sheets = require('./sheets');
const vkBot = require('./vk');
const sync = require('./sync');

// Telegram Bot sozlamalari
const bot = new TelegramBot(process.env.TG_BOT_TOKEN, { polling: true });
const ADMIN_ID = parseInt(process.env.ADMIN_ID);

// State management
const userStates = new Map();
const kassaData = new Map(); // { kassaName: { sheetId, sheetName, totalTickets } }
const pendingChecks = new Map(); // { checkId: { vkUserId, userName, phoneNumber, fileId, timestamp } }

console.log('🚀 Bot ishga tushmoqda...');

// ==================== TELEGRAM BOT HANDLERS ====================

// /start komandasi
bot.onText(/\/start/, async (msg) => {
  const chatId = msg.chat.id;
  const userId = msg.from.id;
  
  const role = config.getUserRole(userId);
  
  if (!role) {
    await bot.sendMessage(chatId, '❌ Sizda botdan foydalanish huquqi yo\'q.');
    return;
  }
  
  const userName = config.getUserName(userId);
  
  await bot.sendMessage(
    chatId,
    `👋 Assalomu alaykum, ${userName}!\n\n` +
    `👤 Rol: ${role}\n\n` +
    `Botdan foydalanish uchun menyudan tanlang 👇`,
    getMainKeyboard(userId)
  );
});

// Asosiy keyboard
function getMainKeyboard(userId) {
  const role = config.getUserRole(userId);
  const keyboard = { keyboard: [], resize_keyboard: true };
  
  if (role === 'admin') {
    keyboard.keyboard.push(
      ['🆕 Yangi kassa ochish'],
      ['📊 Statistika', '⚙️ Sozlamalar'],
      ['📋 Kassalar ro\'yxati', '👥 Foydalanuvchilar']
    );
  } else if (role === 'operator') {
    keyboard.keyboard.push(
      ['🆕 Yangi kassa ochish'],
      ['📊 Statistika'],
      ['📋 Kassalar ro\'yxati']
    );
  } else if (role === 'nachalnik') {
    keyboard.keyboard.push(
      ['📊 Statistika'],
      ['📋 Kassalar ro\'yxati']
    );
  }
  
  return keyboard;
}

// Yangi kassa ochish
bot.on('message', async (msg) => {
  const chatId = msg.chat.id;
  const userId = msg.from.id;
  const text = msg.text;
  
  if (!text) return;
  
  // Yangi kassa ochish
  if (text === '🆕 Yangi kassa ochish') {
    if (!config.hasPermission(userId, 'canOpenKassa')) {
      await bot.sendMessage(chatId, '❌ Sizda bu funksiyaga ruxsat yo\'q.');
      return;
    }
    
    userStates.set(userId, { state: 'awaiting_kassa_name' });
    await bot.sendMessage(
      chatId,
      '📝 Kassa nomini kiriting:\n\n' +
      'Masalan: 15-Kassa yoki Yangi-Kassa'
    );
    return;
  }
  
  // Statistika
  if (text === '📊 Statistika') {
    if (!config.hasPermission(userId, 'canViewStats')) {
      await bot.sendMessage(chatId, '❌ Sizda bu funksiyaga ruxsat yo\'q.');
      return;
    }
    
    await showStatistics(chatId);
    return;
  }
  
  // Kassalar ro'yxati
  if (text === '📋 Kassalar ro\'yxati') {
    await showKassaList(chatId);
    return;
  }
  
  // State management
  const userState = userStates.get(userId);
  
  if (userState) {
    await handleUserState(chatId, userId, text, userState);
  }
});

// User state handler
async function handleUserState(chatId, userId, text, userState) {
  switch (userState.state) {
    case 'awaiting_kassa_name':
      userState.kassaName = text;
      userState.state = 'awaiting_sheet_link';
      userStates.set(userId, userState);
      
      await bot.sendMessage(
        chatId,
        `✅ Kassa nomi: *${text}*\n\n` +
        `📋 Endi Google Sheets yarating:\n\n` +
        `1. sheets.google.com ga kiring\n` +
        `2. Yangi jadval yarating\n` +
        `3. Quyidagi emailni Editor qilib qo'shing:\n` +
        `   \`firebase-adminsdk-fbsvc@akaukabilet-system.iam.gserviceaccount.com\`\n` +
        `4. Jadval linkini bu yerga yuboring`,
        { parse_mode: 'Markdown' }
      );
      break;
      
    case 'awaiting_sheet_link':
      const sheetId = sheets.extractSheetId(text);
      
      if (!sheetId) {
        await bot.sendMessage(chatId, '❌ Link noto\'g\'ri. Qaytadan yuboring:');
        return;
      }
      
      userState.sheetId = sheetId;
      userState.state = 'awaiting_ticket_count';
      userStates.set(userId, userState);
      
      await bot.sendMessage(
        chatId,
        `✅ Sheets qabul qilindi!\n\n` +
        `🎫 Biletlar sonini kiriting:\n\n` +
        `Masalan: 3999`
      );
      break;
      
    case 'awaiting_ticket_count':
      const count = parseInt(text);
      
      if (isNaN(count) || count < 1 || count > 10000) {
        await bot.sendMessage(chatId, '❌ Noto\'g\'ri son. 1 dan 10000 gacha kiriting:');
        return;
      }
      
      userState.ticketCount = count;
      userStates.set(userId, userState);
      
      await bot.sendMessage(
        chatId,
        `📋 *Tasdiqlang:*\n\n` +
        `📌 Kassa: ${userState.kassaName}\n` +
        `🎫 Biletlar: ${count} ta\n` +
        `📊 Sheets ID: ${userState.sheetId.substring(0, 20)}...\n\n` +
        `Davom etamizmi?`,
        {
          parse_mode: 'Markdown',
          reply_markup: {
            inline_keyboard: [
              [
                { text: '✅ HA', callback_data: 'confirm_kassa' },
                { text: '❌ YO\'Q', callback_data: 'cancel_kassa' }
              ]
            ]
          }
        }
      );
      break;
  }
}

// Callback query handler
bot.on('callback_query', async (query) => {
  const chatId = query.message.chat.id;
  const userId = query.from.id;
  const data = query.data;
  
  if (data === 'confirm_kassa') {
    await handleKassaConfirm(chatId, userId, query.message.message_id);
  } else if (data === 'cancel_kassa') {
    await handleKassaCancel(chatId, userId, query.message.message_id);
  } else if (data.startsWith('approve_')) {
    await handleCheckApprove(chatId, userId, data);
  } else if (data.startsWith('reject_')) {
    await handleCheckReject(chatId, userId, data);
  }
  
  await bot.answerCallbackQuery(query.id);
});

// Kassa yaratishni tasdiqlash
async function handleKassaConfirm(chatId, userId, messageId) {
  const userState = userStates.get(userId);
  
  if (!userState || !userState.kassaName) {
    await bot.editMessageText('❌ Xatolik yuz berdi. Qaytadan boshlang.', {
      chat_id: chatId,
      message_id: messageId
    });
    return;
  }
  
  await bot.editMessageText('⏳ Kassa yaratilmoqda...', {
    chat_id: chatId,
    message_id: messageId
  });
  
  // Google Sheets ni initialize qilish
  await sheets.initializeSheets();
  
  // Biletlarni generatsiya qilish
  const ticketNumbers = tickets.generateTickets(userState.ticketCount);
  const operatorName = config.getUserName(userId);
  const ticketsData = tickets.prepareTicketsForSheet(
    ticketNumbers,
    userState.kassaName,
    operatorName
  );
  
  // Sheets ga yozish
  const success = await sheets.createFormattedSheet(
    userState.sheetId,
    userState.kassaName,
    ticketsData
  );
  
  if (success) {
    // Kassa ma'lumotlarini saqlash
    kassaData.set(userState.kassaName, {
      sheetId: userState.sheetId,
      sheetName: userState.kassaName,
      totalTickets: userState.ticketCount,
      createdBy: userId,
      createdAt: new Date().toISOString()
    });
    
    await bot.editMessageText(
      `✅ *Kassa muvaffaqiyatli yaratildi!*\n\n` +
      `📌 Kassa: ${userState.kassaName}\n` +
      `🎫 Biletlar: ${userState.ticketCount} ta\n` +
      `👤 Yaratdi: ${operatorName}\n\n` +
      `Kassa tayyor ishlashga! 🎉`,
      {
        chat_id: chatId,
        message_id: messageId,
        parse_mode: 'Markdown'
      }
    );
  } else {
    await bot.editMessageText(
      '❌ Kassa yaratishda xatolik yuz berdi.\n\n' +
      'Iltimos qaytadan urinib ko\'ring.',
      {
        chat_id: chatId,
        message_id: messageId
      }
    );
  }
  
  userStates.delete(userId);
}

// Kassa yaratishni bekor qilish
async function handleKassaCancel(chatId, userId, messageId) {
  userStates.delete(userId);
  
  await bot.editMessageText('❌ Bekor qilindi.', {
    chat_id: chatId,
    message_id: messageId
  });
}

// Chekni tasdiqlash
async function handleCheckApprove(chatId, userId, data) {
  if (!config.hasPermission(userId, 'canApproveChecks')) {
    await bot.sendMessage(chatId, '❌ Sizda bu funksiyaga ruxsat yo\'q.');
    return;
  }
  
  const checkId = data.replace('approve_', '');
  const checkData = pendingChecks.get(checkId);
  
  if (!checkData) {
    await bot.sendMessage(chatId, '❌ Chek topilmadi yoki allaqachon qayta ishlangan.');
    return;
  }
  
  // Bo'sh bilet topish (har bir kassadan)
  let foundTicket = null;
  let targetKassa = null;
  
  for (const [kassaName, kassa] of kassaData.entries()) {
    const result = await sheets.findEmptyTicket(kassa.sheetId, kassa.sheetName);
    
    if (result.found) {
      foundTicket = result.ticket;
      targetKassa = kassa;
      break;
    }
  }
  
  if (!foundTicket) {
    await bot.sendMessage(chatId, '❌ Barcha kassalarda biletlar tugagan!');
    await vkBot.sendVKMessage(
      checkData.vkUserId,
      vkBot.getTicketsFinishedMessage()
    );
    pendingChecks.delete(checkId);
    return;
  }
  
  // Sheets ga yozish
  const writeSuccess = await sheets.writeTicketData(
    targetKassa.sheetId,
    targetKassa.sheetName,
    foundTicket,
    checkData.userName,
    checkData.phoneNumber,
    checkId
  );
  
  if (writeSuccess) {
    // VK ga bilet yuborish
    await vkBot.sendVKMessage(
      checkData.vkUserId,
      vkBot.getApprovedMessage(tickets.formatTicket(foundTicket))
    );
    
    // Operatorga xabar
    await bot.sendMessage(
      chatId,
      `✅ Chek tasdiqlandi!\n\n` +
      `👤 Klient: ${checkData.userName}\n` +
      `📱 Telefon: ${checkData.phoneNumber}\n` +
      `🎫 Bilet: ${tickets.formatTicket(foundTicket)}\n` +
      `📋 Kassa: ${targetKassa.sheetName}`
    );
    
    pendingChecks.delete(checkId);
  } else {
    await bot.sendMessage(chatId, '❌ Sheets ga yozishda xatolik yuz berdi.');
  }
}

// Chekni rad etish
async function handleCheckReject(chatId, userId, data) {
  if (!config.hasPermission(userId, 'canApproveChecks')) {
    await bot.sendMessage(chatId, '❌ Sizda bu funksiyaga ruxsat yo\'q.');
    return;
  }
  
  const checkId = data.replace('reject_', '');
  const checkData = pendingChecks.get(checkId);
  
  if (!checkData) {
    await bot.sendMessage(chatId, '❌ Chek topilmadi yoki allaqachon qayta ishlangan.');
    return;
  }
  
  // VK ga rad xabari
  await vkBot.sendVKMessage(
    checkData.vkUserId,
    vkBot.getRejectedMessage('Chek noto\'g\'ri yoki aniq emas')
  );
  
  // Operatorga xabar
  await bot.sendMessage(
    chatId,
    `❌ Chek rad etildi.\n\n` +
    `👤 Klient: ${checkData.userName}\n` +
    `📱 Telefon: ${checkData.phoneNumber}`
  );
  
  pendingChecks.delete(checkId);
}

// Statistika ko'rsatish
async function showStatistics(chatId) {
  if (kassaData.size === 0) {
    await bot.sendMessage(chatId, '📊 Hozircha kassalar yo\'q.');
    return;
  }
  
  let statsMessage = '📊 *STATISTIKA*\n\n';
  
  for (const [kassaName, kassa] of kassaData.entries()) {
    const stats = await sheets.getKassaStats(kassa.sheetId, kassa.sheetName);
    
    if (stats) {
      statsMessage += `📋 *${kassaName}*\n`;
      statsMessage += `   Jami: ${stats.total} ta\n`;
      statsMessage += `   Sotilgan: ${stats.used} ta (${stats.percentage}%)\n`;
      statsMessage += `   Qolgan: ${stats.remaining} ta\n\n`;
    }
  }
  
  await bot.sendMessage(chatId, statsMessage, { parse_mode: 'Markdown' });
}

// Kassalar ro'yxati
async function showKassaList(chatId) {
  if (kassaData.size === 0) {
    await bot.sendMessage(chatId, '📋 Hozircha kassalar yo\'q.');
    return;
  }
  
  let listMessage = '📋 *KASSALAR RO\'YXATI*\n\n';
  let index = 1;
  
  for (const [kassaName, kassa] of kassaData.entries()) {
    listMessage += `${index}. *${kassaName}*\n`;
    listMessage += `   📊 Biletlar: ${kassa.totalTickets} ta\n`;
    listMessage += `   📅 Yaratilgan: ${new Date(kassa.createdAt).toLocaleDateString('uz-UZ')}\n\n`;
    index++;
  }
  
  await bot.sendMessage(chatId, listMessage, { parse_mode: 'Markdown' });
}

// ==================== VK BOT HANDLERS ====================

// VK xabar handler
vkBot.vk.updates.on('message_new', async (context) => {
  try {
    const userId = context.senderId;
    const text = context.text;
    
    // Welcome xabar
    if (!userStates.has(`vk_${userId}`)) {
      await vkBot.sendVKMessage(
        userId,
        vkBot.getWelcomeMessage(),
        vkBot.getMainKeyboard()
      );
      userStates.set(`vk_${userId}`, { state: 'main_menu' });
      return;
    }
    
    const vkState = userStates.get(`vk_${userId}`);
    
    // Tugmalar
    if (text === '📤 Чек юбориш') {
      vkState.state = 'awaiting_check';
      userStates.set(`vk_${userId}`, vkState);
      await vkBot.sendVKMessage(userId, 'Чек yoki скриншот юборинг 📤');
      return;
    }
    
    if (text === '💳 Реквизитлар') {
      await vkBot.sendVKMessage(userId, vkBot.getRequisitesMessage());
      return;
    }
    
    if (text === '📢 Канал') {
      await vkBot.sendVKMessage(userId, vkBot.getChannelMessage());
      return;
    }
    
    if (text === '📞 Call center') {
      await vkBot.sendVKMessage(userId, vkBot.getCallCenterMessage());
      return;
    }
    
    // Chek kutilmoqda
    if (vkState.state === 'awaiting_check') {
      if (context.attachments && context.attachments.length > 0) {
        const attachment = context.attachments[0];
        const fileUrl = vkBot.getAttachmentUrl(attachment);
        
        if (fileUrl) {
          vkState.state = 'awaiting_user_info';
          vkState.checkFileUrl = fileUrl;
          userStates.set(`vk_${userId}`, vkState);
          
          await vkBot.sendVKMessage(userId, vkBot.getCheckReceivedMessage());
        }
      } else {
        await vkBot.sendVKMessage(userId, '❌ Илтимос, чек юборинг (раcм ёки файл).');
      }
      return;
    }
    
    // Foydalanuvchi ma'lumotlari kutilmoqda
    if (vkState.state === 'awaiting_user_info') {
      // Ism va telefon parse qilish
      const parts = text.split(/[\s,]+/);
      
      if (parts.length < 2) {
        await vkBot.sendVKMessage(
          userId,
          '❌ Илтимос, исм ва телефон рақамни тўғри киритинг.\n\nМасалан: Жасур +998901234567'
        );
        return;
      }
      
      const userName = parts[0];
      const phoneNumber = parts[parts.length - 1];
      
      // Checkni operatorlarga yuborish
      const checkId = `check_${Date.now()}_${userId}`;
      
      pendingChecks.set(checkId, {
        vkUserId: userId,
        userName: userName,
        phoneNumber: phoneNumber,
        fileUrl: vkState.checkFileUrl,
        timestamp: new Date().toISOString()
      });
      
      // Barcha operatorlarga yuborish
      const operators = config.getAllOperators();
      
      for (const operator of operators) {
        await bot.sendPhoto(operator.id, vkState.checkFileUrl, {
          caption:
            `🆕 *YANGI CHEK*\n\n` +
            `👤 Ism: ${userName}\n` +
            `📱 Telefon: ${phoneNumber}\n` +
            `🆔 Check ID: ${checkId}\n` +
            `📅 Vaqt: ${new Date().toLocaleString('uz-UZ')}`,
          parse_mode: 'Markdown',
          reply_markup: {
            inline_keyboard: [
              [
                { text: '✅ TASDIQLASH', callback_data: `approve_${checkId}` },
                { text: '❌ RAD ETISH', callback_data: `reject_${checkId}` }
              ]
            ]
          }
        });
      }
      
      await vkBot.sendVKMessage(
        userId,
        '✅ Чекингиз қабул қилинди!\n\n⏳ Оператор текшираётган, илтимос кутинг...'
      );
      
      vkState.state = 'main_menu';
      userStates.set(`vk_${userId}`, vkState);
      return;
    }
  } catch (error) {
    console.error('❌ VK xabar qayta ishlashda xato:', error.message);
  }
});

// ==================== ISHGA TUSHIRISH ====================

async function startBot() {
  console.log('⏳ Bot sozlanmoqda...');
  
  // Google Sheets initialize
  await sheets.initializeSheets();
  
  // VK bot ni boshlash
  vkBot.startVKPolling();
  
  // Sync sozlamalarini tekshirish
  sync.checkSyncSettings();
  
  console.log('✅ Bot tayyor!');
  console.log('📱 Telegram: @aka_uka_lottery_bot');
  console.log('🌐 VK: https://vk.com/club' + process.env.VK_GROUP_ID);
  console.log('');
}

// Botni ishga tushirish
startBot().catch(error => {
  console.error('❌ Bot ishga tushirishda xato:', error);
  process.exit(1);
});

// Xatoliklarni ushlash
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error);
});

process.on('unhandledRejection', (error) => {
  console.error('❌ Unhandled Rejection:', error);
});
