const axios = require('axios');
require('dotenv').config();

// VK wall.post uchun user token kerak
const VK_USER_TOKEN = process.env.VK_USER_TOKEN;
const VK_GROUP_ID = process.env.VK_GROUP_ID;
const TG_CHANNEL = process.env.TG_CHANNEL;

// Telegram kanaldan oxirgi postni olish
async function getLatestChannelPost(bot) {
  try {
    // Kanal IDsini olish
    const chat = await bot.getChat(TG_CHANNEL);
    console.log('📺 Kanal topildi:', chat.title);
    
    return true;
  } catch (error) {
    console.error('❌ Kanal postini olishda xato:', error.message);
    return false;
  }
}

// TG postni VK ga yuborish
async function syncPostToVK(postText, photoUrl = null) {
  try {
    if (!VK_USER_TOKEN) {
      console.log('⚠️ VK_USER_TOKEN topilmadi, sync o\'chirilgan');
      return false;
    }

    const params = {
      access_token: VK_USER_TOKEN,
      owner_id: `-${VK_GROUP_ID}`,
      message: postText,
      v: '5.131',
    };

    // Agar rasm bo'lsa
    if (photoUrl) {
      // VK ga rasm yuklash uchun qo'shimcha logika kerak
      // Hozircha faqat matn
    }

    const response = await axios.post('https://api.vk.com/method/wall.post', null, {
      params: params,
    });

    if (response.data.response && response.data.response.post_id) {
      console.log('✅ VK ga post yuborildi:', response.data.response.post_id);
      return {
        success: true,
        postId: response.data.response.post_id,
      };
    } else {
      console.error('❌ VK post xatosi:', response.data.error);
      return {
        success: false,
        error: response.data.error,
      };
    }
  } catch (error) {
    console.error('❌ VK ga post yuborishda xato:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

// TG postni o'chirish VK dan ham o'chirish
async function deleteVKPost(postId) {
  try {
    if (!VK_USER_TOKEN) {
      console.log('⚠️ VK_USER_TOKEN topilmadi');
      return false;
    }

    const params = {
      access_token: VK_USER_TOKEN,
      owner_id: `-${VK_GROUP_ID}`,
      post_id: postId,
      v: '5.131',
    };

    const response = await axios.post('https://api.vk.com/method/wall.delete', null, {
      params: params,
    });

    if (response.data.response === 1) {
      console.log('🗑️ VK post o\'chirildi:', postId);
      return true;
    } else {
      console.error('❌ VK post o\'chirishda xato:', response.data.error);
      return false;
    }
  } catch (error) {
    console.error('❌ VK post o\'chirishda xato:', error.message);
    return false;
  }
}

// TG postni tahrirlash -> VK da ham tahrirlash
async function editVKPost(postId, newText) {
  try {
    if (!VK_USER_TOKEN) {
      console.log('⚠️ VK_USER_TOKEN topilmadi');
      return false;
    }

    const params = {
      access_token: VK_USER_TOKEN,
      owner_id: `-${VK_GROUP_ID}`,
      post_id: postId,
      message: newText,
      v: '5.131',
    };

    const response = await axios.post('https://api.vk.com/method/wall.edit', null, {
      params: params,
    });

    if (response.data.response && response.data.response.post_id) {
      console.log('✏️ VK post tahrirlandi:', postId);
      return true;
    } else {
      console.error('❌ VK post tahrirlashda xato:', response.data.error);
      return false;
    }
  } catch (error) {
    console.error('❌ VK post tahrirlashda xato:', error.message);
    return false;
  }
}

// Kanal post handler (TG bot da ishlatish uchun)
async function handleChannelPost(bot, message) {
  try {
    // Faqat kanaldan kelgan postlar
    if (message.chat.type !== 'channel') {
      return false;
    }

    // Kanal username tekshirish
    if (message.chat.username !== TG_CHANNEL.replace('@', '')) {
      return false;
    }

    const postText = message.text || message.caption || '';
    
    if (!postText) {
      console.log('⚠️ Post matni bo\'sh');
      return false;
    }

    // VK ga yuborish
    const result = await syncPostToVK(postText);
    
    return result.success;
  } catch (error) {
    console.error('❌ Kanal postni qayta ishlashda xato:', error.message);
    return false;
  }
}

// Test funksiyasi
async function testVKSync() {
  try {
    const testMessage = '🧪 Test post - TG → VK sync\n\nBu test xabari. Agar ko\'rsangiz, sync ishlayapti! ✅';
    const result = await syncPostToVK(testMessage);
    
    if (result.success) {
      console.log('✅ Test muvaffaqiyatli! Post ID:', result.postId);
      
      // 5 soniyadan keyin o'chirish
      setTimeout(async () => {
        await deleteVKPost(result.postId);
        console.log('✅ Test post o\'chirildi');
      }, 5000);
      
      return true;
    } else {
      console.log('❌ Test muvaffaqiyatsiz');
      return false;
    }
  } catch (error) {
    console.error('❌ Test xatosi:', error.message);
    return false;
  }
}

// Sync sozlamalarini tekshirish
function checkSyncSettings() {
  const issues = [];
  
  if (!VK_USER_TOKEN) {
    issues.push('VK_USER_TOKEN topilmadi (.env faylida)');
  }
  
  if (!VK_GROUP_ID) {
    issues.push('VK_GROUP_ID topilmadi (.env faylida)');
  }
  
  if (!TG_CHANNEL) {
    issues.push('TG_CHANNEL topilmadi (.env faylida)');
  }
  
  if (issues.length > 0) {
    console.log('⚠️ Sync sozlamalari to\'liq emas:');
    issues.forEach(issue => console.log('  - ' + issue));
    return false;
  }
  
  console.log('✅ Sync sozlamalari tayyor');
  return true;
}

module.exports = {
  getLatestChannelPost,
  syncPostToVK,
  deleteVKPost,
  editVKPost,
  handleChannelPost,
  testVKSync,
  checkSyncSettings,
};
