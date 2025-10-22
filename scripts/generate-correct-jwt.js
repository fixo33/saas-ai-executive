const jwt = require('jsonwebtoken');

// Datos correctos del usuario
const correctUserData = {
  sub: 'a8e246c9-5742-45a0-a28d-8769d4b61f15',  // UserId correcto
  userId: 'a8e246c9-5742-45a0-a28d-8769d4b61f15',
  email: 'fabson2033@gmail.com',                     // Email correcto
  tenantId: '30327310-3e94-4c7d-8c2d-5aa738cf187f', // Tenant correcto
  iat: Math.floor(Date.now() / 1000),
  exp: Math.floor(Date.now() / 1000) + (60 * 60 * 24) // 24 horas
};

// Usar el mismo secret que el backend
const JWT_SECRET = 'test-jwt-secret-min-32-chars-for-testing';

try {
  const newToken = jwt.sign(correctUserData, JWT_SECRET);

  console.log('🔑 Nuevo JWT Token Generado:');
  console.log('');
  console.log('Bearer ' + newToken);
  console.log('');
  console.log('📋 Datos del token:');
  console.log(`   UserId: ${correctUserData.userId}`);
  console.log(`   Email: ${correctUserData.email}`);
  console.log(`   TenantId: ${correctUserData.tenantId}`);
  console.log(`   Expira: ${new Date(correctUserData.exp * 1000).toLocaleString()}`);
  console.log('');
  console.log('🔧 Instrucciones:');
  console.log('1. Copia este token');
  console.log('2. En el navegador, abre las herramientas de desarrollador');
  console.log('3. Ve a Application > Local Storage');
  console.log('4. Reemplaza el valor de "auth_token" con este nuevo token');
  console.log('5. Recarga la página y prueba el chat');

} catch (error) {
  console.error('❌ Error generando el token:', error.message);
  console.log('');
  console.log('💡 Asegúrate de que el JWT_SECRET coincida con el del backend');
}