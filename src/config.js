// Foydalanuvchilar va rollar tizimi
const USERS = {
  7951287634: { role: 'admin', name: 'Admin' },
  // Yangi operator qo'shish:
  // TELEGRAM_ID: { role: 'operator', name: 'Operator Ismi' },
  
  // Yangi nachalnik qo'shish:
  // TELEGRAM_ID: { role: 'nachalnik', name: 'Nachalnik Ismi' },
};

// Rollar va ularning ruxsatlari
const PERMISSIONS = {
  admin: {
    canApproveChecks: true,
    canOpenKassa: true,
    canViewStats: true,
    canManageUsers: true,
    canManageSystem: true,
  },
  operator: {
    canApproveChecks: true,
    canOpenKassa: true,
    canViewStats: false,
    canManageUsers: false,
    canManageSystem: false,
  },
  nachalnik: {
    canApproveChecks: false,
    canOpenKassa: false,
    canViewStats: true,
    canManageUsers: false,
    canManageSystem: false,
  },
};

// Foydalanuvchi rolini tekshirish
function getUserRole(userId) {
  const user = USERS[userId];
  return user ? user.role : null;
}

// Foydalanuvchi nomini olish
function getUserName(userId) {
  const user = USERS[userId];
  return user ? user.name : 'Noma\'lum';
}

// Ruxsat tekshirish
function hasPermission(userId, permission) {
  const role = getUserRole(userId);
  if (!role) return false;
  
  const rolePermissions = PERMISSIONS[role];
  return rolePermissions ? rolePermissions[permission] : false;
}

// Barcha operatorlarni olish
function getAllOperators() {
  return Object.entries(USERS)
    .filter(([id, user]) => user.role === 'operator' || user.role === 'admin')
    .map(([id, user]) => ({
      id: parseInt(id),
      name: user.name,
      role: user.role
    }));
}

// Barcha nachalniklarni olish
function getAllNachalniks() {
  return Object.entries(USERS)
    .filter(([id, user]) => user.role === 'nachalnik' || user.role === 'admin')
    .map(([id, user]) => ({
      id: parseInt(id),
      name: user.name,
      role: user.role
    }));
}

// Foydalanuvchi admin yoki operatormi?
function isOperator(userId) {
  const role = getUserRole(userId);
  return role === 'admin' || role === 'operator';
}

// Foydalanuvchi adminmi?
function isAdmin(userId) {
  return getUserRole(userId) === 'admin';
}

// Foydalanuvchi nachalnikmi?
function isNachalnik(userId) {
  const role = getUserRole(userId);
  return role === 'nachalnik' || role === 'admin';
}

module.exports = {
  USERS,
  PERMISSIONS,
  getUserRole,
  getUserName,
  hasPermission,
  getAllOperators,
  getAllNachalniks,
  isOperator,
  isAdmin,
  isNachalnik,
};
