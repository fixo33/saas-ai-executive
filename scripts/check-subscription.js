const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkUserSubscription() {
  const userId = '30327310-3e94-4c7d-8c2d-5aa738cf187f';
  const tenantId = '30327310-3e94-4c7d-8c2d-5aa738cf187f';

  console.log(`🔍 Verificando suscripción del usuario: ${userId}`);
  console.log(`🏢 Tenant ID: ${tenantId}`);
  console.log('');

  try {
    // Primero, listar todos los usuarios para diagnóstico
    console.log('📋 Lista de todos los usuarios en la base de datos:');
    const allUsers = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        subscriptionStatus: true,
        subscriptionExpiresAt: true,
        tenantId: true,
        createdAt: true,
      },
      take: 10,
    });

    if (allUsers.length === 0) {
      console.log('❌ No hay usuarios en la base de datos');
      console.log('');
      console.log('🔧 Solución: Necesitas registrar el usuario primero');
      return;
    }

    console.log(`   Se encontraron ${allUsers.length} usuarios:`);
    allUsers.forEach((user, index) => {
      console.log(`   ${index + 1}. ID: ${user.id}`);
      console.log(`      Email: ${user.email}`);
      console.log(`      Tenant: ${user.tenantId}`);
      console.log(`      Status: ${user.subscriptionStatus}`);
      console.log(`      Expires: ${user.subscriptionExpiresAt}`);
      console.log('');

      // Verificar si este usuario coincide con el tenantId del token
      if (user.tenantId === tenantId) {
        console.log(`   🎯 ¡ESTE USUARIO COINCIDE CON EL TENANT DEL TOKEN!`);
        console.log(`   ✅ UserId correcto: ${user.id}`);
        console.log(`   ✅ Email correcto: ${user.email}`);
        console.log('');
      }
    });

    // Buscar usuario específico
    const user = await prisma.user.findFirst({
      where: {
        id: userId,
        tenantId: tenantId,
      },
      select: {
        id: true,
        email: true,
        subscriptionStatus: true,
        subscriptionExpiresAt: true,
        createdAt: true,
        tenantId: true,
      },
    });

    if (!user) {
      console.log('❌ Usuario específico no encontrado');
      console.log('');
      console.log('🔧 Soluciones posibles:');
      console.log('   1. El usuario no está registrado en la base de datos');
      console.log('   2. El tenantId no coincide');
      console.log('   3. El userId no coincide');
      console.log('');
      console.log('💡 Acción recomendada: Registra el usuario o verifica las credenciales');
      return;
    }

    console.log('✅ Usuario encontrado:');
    console.log(`   Email: ${user.email}`);
    console.log(`   Estado de suscripción: ${user.subscriptionStatus}`);
    console.log(`   Fecha de expiración: ${user.subscriptionExpiresAt}`);
    console.log(`   Creado: ${user.createdAt}`);
    console.log('');

    // Calcular estado actual
    const now = new Date();
    const isExpired = user.subscriptionExpiresAt && user.subscriptionExpiresAt < now;
    const daysRemaining = user.subscriptionExpiresAt
      ? Math.ceil((user.subscriptionExpiresAt - now) / (1000 * 60 * 60 * 24))
      : null;

    console.log('📊 Estado actual:');
    console.log(`   ¿Expirada?: ${isExpired ? 'Sí ❌' : 'No ✅'}`);
    console.log(`   Días restantes: ${daysRemaining !== null ? daysRemaining : 'N/A'}`);

    // Verificar si debe estar activa según la lógica del SubscriptionService
    const shouldBeActive = user.subscriptionStatus === 'trial' || user.subscriptionStatus === 'active';
    const isActiveByDate = !isExpired;
    const canActivate = shouldBeActive && isActiveByDate;

    console.log('');
    console.log('🎯 Evaluación del SubscriptionGuard:');
    console.log(`   Status es 'trial' o 'active': ${shouldBeActive ? 'Sí ✅' : 'No ❌'}`);
    console.log(`   No está expirada: ${isActiveByDate ? 'Sí ✅' : 'No ❌'}`);
    console.log(`   ¿Guard debería permitir acceso?: ${canActivate ? 'Sí ✅' : 'No ❌'}`);

  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkUserSubscription();