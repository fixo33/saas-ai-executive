/**
 * Prisma Database Connection Test
 * Run with: npx ts-node src/prisma/test-connection.ts
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  try {
    console.log('Testing Prisma connection to PostgreSQL...');

    // Test 1: Basic connection
    await prisma.$connect();
    console.log('✅ Prisma connected successfully');

    // Test 2: Query all tables
    const tenants = await prisma.tenant.findMany();
    console.log(`✅ Tenants table accessible (${tenants.length} records)`);

    const users = await prisma.user.findMany();
    console.log(`✅ Users table accessible (${users.length} records)`);

    const limits = await prisma.tenantLimits.findMany();
    console.log(`✅ TenantLimits table accessible (${limits.length} records)`);

    const usage = await prisma.tenantUsage.findMany();
    console.log(`✅ TenantUsage table accessible (${usage.length} records)`);

    // Test 3: Create test tenant
    const testTenant = await prisma.tenant.create({
      data: {
        companyName: 'Test Company',
      },
    });
    console.log(`✅ Created test tenant: ${testTenant.id}`);

    // Test 4: Create test user with tenant relationship
    const testUser = await prisma.user.create({
      data: {
        tenantId: testTenant.id,
        email: 'test@example.com',
        passwordHash: 'dummy_hash',
        name: 'Test User',
      },
    });
    console.log(`✅ Created test user: ${testUser.id}`);

    // Test 5: Verify foreign key constraint (tenant isolation)
    const userWithTenant = await prisma.user.findUnique({
      where: { id: testUser.id },
      include: { tenant: true },
    });
    console.log(
      `✅ Foreign key working: User belongs to tenant "${userWithTenant?.tenant.companyName}"`,
    );

    // Cleanup: Delete test data
    await prisma.user.delete({ where: { id: testUser.id } });
    await prisma.tenant.delete({ where: { id: testTenant.id } });
    console.log('✅ Test data cleaned up');

    console.log('\n🎉 All Prisma connection tests passed!');
  } catch (error) {
    console.error('❌ Prisma connection test failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
