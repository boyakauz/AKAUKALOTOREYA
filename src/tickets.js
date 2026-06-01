// Random bilet generatsiya tizimi

// Tasodifiy 6 xonali son yaratish
function generateRandomTicket() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Biletlarni generatsiya qilish (dublikat bo'lmasligi uchun Set ishlatamiz)
function generateTickets(count) {
  const tickets = new Set();
  
  while (tickets.size < count) {
    const ticket = generateRandomTicket();
    tickets.add(ticket);
  }
  
  return Array.from(tickets);
}

// Biletni formatlash (masalan: 123-456)
function formatTicket(ticket) {
  if (ticket.length === 6) {
    return `${ticket.slice(0, 3)}-${ticket.slice(3)}`;
  }
  return ticket;
}

// Biletlar massivini Sheets uchun tayyorlash
function prepareTicketsForSheet(tickets, kassaName, operatorName) {
  return tickets.map((ticket, index) => {
    return {
      index: index + 1,
      ticket: ticket,
      phoneNumber: '',
      kassaName: kassaName,
      operatorName: operatorName,
      checkId: '',
    };
  });
}

// Biletni vizual ko'rinishda chiqarish
function getTicketDisplay(ticket) {
  const formatted = formatTicket(ticket);
  return `🎫 Sizning biletingiz: *${formatted}*`;
}

// Bir nechta biletni ko'rsatish
function getMultipleTicketsDisplay(tickets) {
  if (!tickets || tickets.length === 0) {
    return '❌ Biletlar topilmadi';
  }
  
  let message = '🎫 *Sizning biletlaringiz:*\n\n';
  tickets.forEach((ticket, index) => {
    message += `${index + 1}. ${formatTicket(ticket)}\n`;
  });
  
  return message;
}

// Bilet raqamini validatsiya qilish
function isValidTicket(ticket) {
  // 6 xonali son yoki 3-3 formatda bo'lishi kerak
  const cleanTicket = ticket.replace(/[^0-9]/g, '');
  return cleanTicket.length === 6 && /^\d{6}$/.test(cleanTicket);
}

// Biletni tozalash (faqat raqamlar)
function cleanTicketNumber(ticket) {
  return ticket.replace(/[^0-9]/g, '');
}

// Biletlar statistikasi
function getTicketStats(totalTickets, usedTickets) {
  const remaining = totalTickets - usedTickets;
  const percentage = ((usedTickets / totalTickets) * 100).toFixed(1);
  
  return {
    total: totalTickets,
    used: usedTickets,
    remaining: remaining,
    percentage: percentage,
    status: remaining > 0 ? 'active' : 'finished'
  };
}

// Bilet tugaganligini tekshirish
function areTicketsFinished(stats) {
  return stats.remaining <= 0;
}

// Bilet ogohlantirish (10% dan kam qolsa)
function shouldWarnLowTickets(stats) {
  return stats.remaining > 0 && parseFloat(stats.percentage) >= 90;
}

module.exports = {
  generateRandomTicket,
  generateTickets,
  formatTicket,
  prepareTicketsForSheet,
  getTicketDisplay,
  getMultipleTicketsDisplay,
  isValidTicket,
  cleanTicketNumber,
  getTicketStats,
  areTicketsFinished,
  shouldWarnLowTickets,
};
