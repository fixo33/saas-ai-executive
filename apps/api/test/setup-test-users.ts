import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { UsersService } from '../src/modules/users/users.service';
import { TenantsService } from '../src/modules/tenants/tenants.service';
import * as bcrypt from 'bcrypt';

async function setupTestUsers() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const usersService = app.get(UsersService);
  const tenantsService = app.get(TenantsService);

  try {
    // Create or get test tenant
    let testTenant;
    try {
      testTenant = await tenantsService.findByName('test-tenant');
      if (!testTenant) {
        testTenant = await tenantsService.create({
          name: 'test-tenant',
          domain: 'test.example.com',
          settings: {},
        });
        console.log('Created test tenant:', testTenant.id);
      }
    } catch (error) {
      console.log(
        'Tenant might not exist or service not available, continuing...',
      );
    }

    const testUsers = [
      {
        email: 'test@example.com',
        password: 'Test123!',
        name: 'Test User',
      },
      {
        email: 'premium@example.com',
        password: 'Premium123!',
        name: 'Premium User',
      },
    ];

    for (const testUser of testUsers) {
      try {
        // Check if user already exists
        const existingUser = await usersService.findByEmail(testUser.email);
        if (existingUser) {
          console.log(`User ${testUser.email} already exists`);
          continue;
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(testUser.password, 10);

        // Create user
        const user = await usersService.create({
          email: testUser.email,
          name: testUser.name,
          password: hashedPassword,
          tenantId: testTenant?.id || 'default-tenant',
        });

        console.log(`Created test user: ${testUser.email} with ID: ${user.id}`);
      } catch (error: any) {
        if (error.code === '23505') {
          // Unique violation
          console.log(`User ${testUser.email} already exists (duplicate key)`);
        } else {
          console.error(
            `Error creating user ${testUser.email}:`,
            error.message,
          );
        }
      }
    }

    console.log('Test user setup completed');
  } catch (error) {
    console.error('Error setting up test users:', error);
  } finally {
    await app.close();
  }
}

if (require.main === module) {
  setupTestUsers();
}

export { setupTestUsers };
