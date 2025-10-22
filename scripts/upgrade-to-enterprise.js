const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function upgradeToEnterprise() {
  const userId = 'a8e246c9-5742-45a0-a28d-8769d4b61f15';
  const tenantId = '30327310-3e94-4c7d-8c2d-5aa738cf187f';

  console.log('🚀 Actualizando usuario a plan ENTERPRISE sin límites...');
  console.log(`👤 UserId: ${userId}`);
  console.log(`🏢 TenantId: ${tenantId}`);
  console.log('');

  try {
    // 1. Actualizar el usuario a plan enterprise
    const updatedUser = await prisma.user.update({
      where: {
        id: userId,
        tenantId: tenantId,
      },
      data: {
        subscriptionStatus: 'active', // Cambiar a 'active' para enterprise
        subscriptionExpiresAt: new Date('2099-12-31'), // Fecha muy lejana
      },
    });

    console.log('✅ Usuario actualizado:');
    console.log(`   Estado: ${updatedUser.subscriptionStatus}`);
    console.log(`   Expira: ${updatedUser.subscriptionExpiresAt}`);
    console.log('');

    // 2. Resetear contadores del tenant para empezar fresco (opcional)
    const updatedUsage = await prisma.tenantUsage.upsert({
      where: { tenantId },
      update: {
        // Resetear contadores si quieres empezar fresco con el nuevo plan
        // documentsCount: 0,
        // messagesThisMonth: 0,
        // messagesTotal: 0,
        // lastResetAt: new Date(), // Resetear la fecha de reset
      },
      create: {
        tenantId,
        documentsCount: 0,
        messagesThisMonth: 0,
        messagesTotal: 0,
      },
    });

    console.log('✅ Contadores del tenant actualizados:');
    console.log(`   Documentos: ${updatedUsage.documentsCount}`);
    console.log(`   Mensajes este mes: ${updatedUsage.messagesThisMonth}`);
    console.log(`   Mensajes totales: ${updatedUsage.messagesTotal}`);
    console.log('');

    // 3. Verificar el estado final
    const finalVerification = await prisma.user.findFirst({
      where: { id: userId, tenantId },
      select: {
        id: true,
        email: true,
        subscriptionStatus: true,
        subscriptionExpiresAt: true,
      },
    });

    console.log('🎉 Verificación final:');
    console.log(`   ✅ Email: ${finalVerification.email}`);
    console.log(`   ✅ Status: ${finalVerification.subscriptionStatus}`);
    console.log(`   ✅ Expira: ${finalVerification.subscriptionExpiresAt}`);
    console.log('');
    console.log('🚀 ¡Usuario ahora tiene plan ENTERPRISE sin límites!');
    console.log('');
    console.log('📋 Resumen de beneficios:');
    console.log('   ♾️ Documentos ilimitados');
    console.log('   ♾️ Mensajes ilimitados');
    console.log('   ✅ Sin restricciones de uso');
    console.log('   ✅ Perfecto para desarrollo y testing');

  } catch (error) {
    console.error('❌ Error actualizando el usuario:', error.message);
    console.log('');
    console.log('💡 Posibles soluciones:');
    console.log('   1. Verifica que la base de datos esté accesible');
    console.log('   2. Confirma que el userId y tenantId sean correctos');
    console.log('   3. Ejecuta el script con los permisos adecuados');
  } finally {
    await prisma.$disconnect();
  }
}

upgradeToEnterprise();