# 🎰 AKA UKA LOTEREYA BOT

Telegram va VK uchun lotereya bilet tizimi boshqaruv boti.

---

## 📋 TARKIB

- ✅ Telegram operator boti (chek tasdiqlash)
- ✅ VK mijoz boti (chek yuborish)
- ✅ Google Sheets integratsiya (biletlar saqlash)
- ✅ Random bilet generatsiya tizimi
- ✅ Rol tizimi (Admin, Operator, Nachalnik)
- ✅ Telegram kanal → VK sync
- ✅ Yangi kassa ochish tizimi
- ✅ Statistika va hisobotlar

---

## 🚀 ISHGA TUSHIRISH

### 1. Paketlarni o'rnatish

```bash
npm install
```

### 2. credentials.json sozlash

`credentials.json` fayliga o'zingizning Google Service Account ma'lumotlaringizni kiriting.

**Qayerdan olish kerak:**
1. Firebase Console ga kiring: https://console.firebase.google.com
2. Loyihangizni tanlang (yoki yangi yarating)
3. Project Settings → Service Accounts
4. "Generate new private key" tugmasini bosing
5. Yuklab olingan JSON faylni `credentials.json` ga ko'chiring

**Muhim:** Har yangi Sheets ga quyidagi emailni Editor qilib qo'shing:
```
firebase-adminsdk-fbsvc@akaukabilet-system.iam.gserviceaccount.com
```

### 3. .env faylini tekshirish

`.env` fayli tayyor, lekin agar token eskirsa `.env` faylida yangilang:

```env
TG_BOT_TOKEN=8381655915:AAGL8eoAM6CbGR0ky6uXQjjyZneC3PkAlms
ADMIN_ID=7951287634
VK_TOKEN=vk1.a.HEBkgj...
VK_GROUP_ID=238639716
VK_USER_TOKEN=vk1.a.qUd4Mg...
SHEET_ID=1TWPocgM3AYuMI0V7LrHBl4dmx72AGaCrl6BGnEWWGtU
TG_CHANNEL=@aka_uka_igra
```

### 4. Botni ishga tushirish

```bash
npm start
```

yoki

```bash
node src/index.js
```

---

## 🔧 MUAMMOLAR VA YECHIMLAR

### Bot conflict xatosi

Agar "ETELEGRAM: 409 Conflict" xatosi chiqsa:

**Windows:**
```bash
taskkill /f /im node.exe
```

**Linux/Mac:**
```bash
pkill -9 node
```

Keyin qaytadan ishga tushiring:
```bash
npm start
```

### Token eskirgan

Telegram bot tokeni eskirsa:

1. @BotFather ga kiring
2. /mybots → @aka_uka_lottery_bot
3. API Token → Revoke
4. Yangi tokenni `.env` faylidagi `TG_BOT_TOKEN` ga yozing
5. Botni qayta ishga tushiring

### Google Sheets ruxsat xatosi

Agar "Permission denied" xatosi chiqsa:

1. Google Sheets ni oching
2. Share tugmasini bosing
3. `firebase-adminsdk-fbsvc@akaukabilet-system.iam.gserviceaccount.com` emailini qo'shing
4. **Editor** ruxsatini bering
5. Botni qayta ishga tushiring

---

## 👥 ROL TIZIMI

### Admin
- ✅ Yangi kassa ochish
- ✅ Chek tasdiqlash/rad etish
- ✅ Statistika ko'rish
- ✅ Foydalanuvchilarni boshqarish
- ✅ Barcha funksiyalar

### Operator
- ✅ Yangi kassa ochish
- ✅ Chek tasdiqlash/rad etish
- ❌ Foydalanuvchilarni boshqarish

### Nachalnik
- ✅ Statistika ko'rish
- ❌ Boshqa funksiyalar

### Yangi foydalanuvchi qo'shish

`src/config.js` faylini oching va qo'shing:

```javascript
const USERS = {
  7951287634: { role: 'admin', name: 'Admin' },
  1234567890: { role: 'operator', name: 'Operator Ismi' },
  9876543210: { role: 'nachalnik', name: 'Nachalnik Ismi' },
};
```

**Telegram ID qanday topish:**
1. @userinfobot ga /start yuboring
2. ID ni ko'chirib oling
3. `src/config.js` ga qo'shing

---

## 📊 YANGI KASSA OCHISH

1. Telegram botda "🆕 Yangi kassa ochish" bosing
2. Kassa nomini kiriting (masalan: 15-Kassa)
3. Bot sizga ko'rsatma beradi:
   - sheets.google.com da yangi jadval yaratish
   - Service account emailini Editor qilib qo'shish
4. Jadval linkini botga yuboring
5. Biletlar sonini kiriting (masalan: 3999)
6. Tasdiqlang → Bot avtomatik jadval yaratadi va biletlarni to'ldiradi

### Jadval formati

| A: НОМИ | B: БИЛЕТ | C: НОМЕР | D: Касса | E: Оператор | F: Чек |
|---------|----------|----------|----------|-------------|--------|
| (bo'sh) | 123-456  | (bo'sh)  | 15-Kassa | Admin       | (bo'sh)|

- **B ustun (БИЛЕТ)** - qizil rang
- **D ustun (Касса)** - ko'k rang
- **F ustun (Чек)** - qizil rang

---

## 🔄 VK BOT JARAYONI

1. **Klient VK clubga yozadi** → Welcome xabar + 4 ta tugma
2. **"📤 Чек юбориш" bosadi** → Chek yuborish
3. **Ism va telefon kiritadi** → Masalan: Jasur +998901234567
4. **Barcha operatorlarga TG da chek keladi** → Rasm + ma'lumotlar
5. **Operator "✅ TASDIQLANDI" bosadi** → Sheets ga yoziladi, klientga bilet ketadi
6. **Operator "❌ TASDIQLANMADI" bosadi** → Klientga rad xabari ketadi

---

## 📺 TG KANAL → VK SYNC

Telegram kanalidagi (@aka_uka_igra) postlar avtomatik VK clubga (club238639716) ko'chiriladi.

**Sozlash:**
1. `.env` faylida `VK_USER_TOKEN` bo'lishi kerak
2. `TG_CHANNEL` va `VK_GROUP_ID` to'g'ri bo'lishi kerak
3. Bot ishga tushganda avtomatik sync yoqiladi

**Test qilish:**
```bash
node
> const sync = require('./src/sync');
> sync.testVKSync();
```

---

## 📈 STATISTIKA

Telegram botda "📊 Statistika" bosing:

```
📊 STATISTIKA

📋 15-Kassa
   Jami: 3999 ta
   Sotilgan: 1234 ta (30.9%)
   Qolgan: 2765 ta

📋 20-Kassa
   Jami: 5000 ta
   Sotilgan: 4500 ta (90.0%)
   Qolgan: 500 ta
```

---

## 📁 FAYL STRUKTURASI

```
TEGILMASIN/
├── src/
│   ├── index.js      # Asosiy bot
│   ├── config.js     # Rollar va foydalanuvchilar
│   ├── tickets.js    # Bilet generatsiya
│   ├── sheets.js     # Google Sheets API
│   ├── vk.js         # VK bot
│   └── sync.js       # TG → VK sync
├── .env              # Tokenlar
├── credentials.json  # Google Service Account
├── package.json
└── README.md
```

---

## ⚙️ TEXNOLOGIYALAR

- **Node.js** - JavaScript runtime
- **node-telegram-bot-api** - Telegram bot
- **vk-io** - VK bot
- **googleapis** - Google Sheets API
- **axios** - HTTP so'rovlar
- **dotenv** - Environment variables

---

## 🔐 XAVFSIZLIK

- ❗ `.env` va `credentials.json` fayllarini hech qachon GitHub ga yuklang!
- ❗ Tokenlarni hech kimga ko'rsatmang
- ❗ Service Account kalitini xavfsiz saqlang
- ✅ Har oyda tokenlarni yangilang

---

## 📞 QOLLAB-QUVVATLASH

**Bot nomi:** @aka_uka_lottery_bot
**VK club:** https://vk.com/club238639716
**Kanal:** @aka_uka_igra

---

## 🎯 KEYINGI REJALAR

- [ ] Nachalnik panelini to'liq qilish
- [ ] Dublikat chek tekshiruvini yaxshilash
- [ ] Serverga deploy qilish (Railway/Render)
- [ ] 24/7 ishlash uchun sozlash
- [ ] Biletlar tugaganida avtomatik xabar
- [ ] Ko'proq statistika va grafik

---

## 📝 CHANGELOG

### v1.0.0 (2026-06-01)
- ✅ Asosiy bot funksiyalari
- ✅ VK integratsiya
- ✅ Google Sheets
- ✅ Random bilet tizimi
- ✅ Rol tizimi
- ✅ TG → VK sync
- ✅ Yangi token qo'shildi: 8381655915:AAGL8eoAM6CbGR0ky6uXQjjyZneC3PkAlms

---

**© 2026 AKA UKA Lotereya Bot**
