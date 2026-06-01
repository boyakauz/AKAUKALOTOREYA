const { VK } = require('vk-io');
require('dotenv').config();

// VK bot sozlamalari
const vk = new VK({
  token: process.env.VK_TOKEN,
  pollingGroupId: process.env.VK_GROUP_ID,
});

// Keyboard yaratish
function getMainKeyboard() {
  return {
    inline: false,
    buttons: [
      [
        {
          action: {
            type: 'text',
            label: '📤 Чек юбориш',
          },
          color: 'positive',
        },
      ],
      [
        {
          action: {
            type: 'text',
            label: '💳 Реквизитлар',
          },
          color: 'primary',
        },
        {
          action: {
            type: 'text',
            label: '📢 Канал',
          },
          color: 'primary',
        },
      ],
      [
        {
          action: {
            type: 'text',
            label: '📞 Call center',
          },
          color: 'secondary',
        },
      ],
    ],
  };
}

// Welcome xabar
function getWelcomeMessage() {
  return `👋 Assalomu alaykum!

🎰 AKA UKA Lotereya botiga xush kelibsiz!

Ishtirok etish uchun:
1️⃣ "📤 Чек юбориш" tugmasini bosing
2️⃣ To'lov chekini yuboring
3️⃣ Ma'lumotlaringizni kiriting
4️⃣ Tasdiqlangandan so'ng biletingizni oling!

🎁 Omad yor bo'lsin!`;
}

// Chek qabul qilish xabari
function getCheckReceivedMessage() {
  return `✅ Chek qabul qilindi!

📝 Iltimos, ismingiz va telefon raqamingizni yuboring.

Masalan: Jasur +998901234567`;
}

// Tasdiqlangan xabar
function getApprovedMessage(ticketNumber) {
  return `✅ TABRIKLAYMIZ!

Sizning chekingiz tasdiqlandi!

🎫 Sizning biletingiz: *${ticketNumber}*

📺 Rasmiy kanalimiz: @aka_uka_igra
🍀 Omad yor bo'lsin!`;
}

// Rad etilgan xabar
function getRejectedMessage(reason = '') {
  let message = `❌ Kechirasiz, chekingiz tasdiqlanmadi.

Sabab: ${reason || 'Chek noto\'g\'ri yoki aniq emas'}

🔄 Iltimos, qaytadan urinib ko'ring va to'g'ri chek yuboring.`;

  return message;
}

// Biletlar tugagan xabar
function getTicketsFinishedMessage() {
  return `😔 Kechirasiz, hozircha barcha biletlar tugagan.

📢 Yangi kassalar ochilganda kanalimizda e'lon qilamiz: @aka_uka_igra

Bizni kuzatib boring! 🎯`;
}

// Rekvizitlar
function getRequisitesMessage() {
  return `💳 TO'LOV REKVIZITLARI:

🏦 Karta raqami: 8600 1234 5678 9012
👤 Egasi: Aka Uka
💰 Summa: 10,000 so'm

📝 To'lovdan keyin chekni botga yuboring!`;
}

// Kanal xabari
function getChannelMessage() {
  return `📢 RASMIY KANALIMIZ:

🔗 @aka_uka_igra

✅ G'oliblar e'lonlari
✅ Yangi kassalar haqida xabar
✅ Maxsus aktsiyalar

Obuna bo'ling va yangiliklardan xabardor bo'ling! 🎯`;
}

// Call center
function getCallCenterMessage() {
  return `📞 CALL CENTER:

📱 Telefon: +998 90 123 45 67
⏰ Ish vaqti: 09:00 - 20:00

Savollaringiz bo'lsa, bemalol qo'ng'iroq qiling! 😊`;
}

// VK xabar yuborish
async function sendVKMessage(userId, message, keyboard = null) {
  try {
    const params = {
      user_id: userId,
      message: message,
      random_id: Math.floor(Math.random() * 1000000),
    };

    if (keyboard) {
      params.keyboard = JSON.stringify(keyboard);
    }

    await vk.api.messages.send(params);
    return true;
  } catch (error) {
    console.error('❌ VK xabar yuborishda xato:', error.message);
    return false;
  }
}

// VK file yuborish
async function sendVKDocument(userId, fileUrl, message = '') {
  try {
    await vk.api.messages.send({
      user_id: userId,
      message: message,
      attachment: fileUrl,
      random_id: Math.floor(Math.random() * 1000000),
    });
    return true;
  } catch (error) {
    console.error('❌ VK fayl yuborishda xato:', error.message);
    return false;
  }
}

// VK foto yuborish
async function sendVKPhoto(userId, photoUrl, message = '') {
  try {
    await vk.api.messages.send({
      user_id: userId,
      message: message,
      attachment: photoUrl,
      random_id: Math.floor(Math.random() * 1000000),
    });
    return true;
  } catch (error) {
    console.error('❌ VK foto yuborishda xato:', error.message);
    return false;
  }
}

// VK foydalanuvchi ma'lumotini olish
async function getVKUserInfo(userId) {
  try {
    const [user] = await vk.api.users.get({
      user_ids: userId,
      fields: 'photo_200',
    });
    
    return {
      id: user.id,
      firstName: user.first_name,
      lastName: user.last_name,
      fullName: `${user.first_name} ${user.last_name}`,
      photo: user.photo_200,
    };
  } catch (error) {
    console.error('❌ VK user info olishda xato:', error.message);
    return null;
  }
}

// VK attachment URL olish
function getAttachmentUrl(attachment) {
  try {
    if (attachment.type === 'doc') {
      return attachment.doc.url;
    } else if (attachment.type === 'photo') {
      // Eng katta rasmni olish
      const sizes = attachment.photo.sizes;
      const largest = sizes[sizes.length - 1];
      return largest.url;
    }
    return null;
  } catch (error) {
    console.error('❌ Attachment URL olishda xato:', error.message);
    return null;
  }
}

// VK longpoll ni boshlash
function startVKPolling() {
  try {
    vk.updates.start();
    console.log('✅ VK bot ishga tushdi');
    return true;
  } catch (error) {
    console.error('❌ VK bot ishga tushurishda xato:', error.message);
    return false;
  }
}

// VK longpoll ni to'xtatish
function stopVKPolling() {
  try {
    vk.updates.stop();
    console.log('⏹️ VK bot to\'xtatildi');
    return true;
  } catch (error) {
    console.error('❌ VK bot to\'xtatishda xato:', error.message);
    return false;
  }
}

module.exports = {
  vk,
  getMainKeyboard,
  getWelcomeMessage,
  getCheckReceivedMessage,
  getApprovedMessage,
  getRejectedMessage,
  getTicketsFinishedMessage,
  getRequisitesMessage,
  getChannelMessage,
  getCallCenterMessage,
  sendVKMessage,
  sendVKDocument,
  sendVKPhoto,
  getVKUserInfo,
  getAttachmentUrl,
  startVKPolling,
  stopVKPolling,
};
