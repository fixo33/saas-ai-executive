import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seedDocumentGroups() {
  try {
    console.log('Starting document groups seeding...');

    // Get first tenant for seeding
    const tenant = await prisma.tenant.findFirst();

    if (!tenant) {
      console.log('No tenant found. Run main seed first.');
      return;
    }

    console.log(`Found tenant: ${tenant.companyName} (${tenant.id})`);

    // Check if groups already exist
    const existingGroups = await prisma.documentGroup.count({
      where: { tenantId: tenant.id }
    });

    if (existingGroups > 0) {
      console.log(`Document groups already exist (${existingGroups} found). Skipping seeding.`);
      return;
    }

    const groups = [
      {
        name: 'Marketing',
        description: 'Marketing materials, campaigns, and strategies',
        color: '#3B82F6', // Blue
        icon: 'megaphone',
        tenantId: tenant.id,
      },
      {
        name: 'Finanzas',
        description: 'Financial reports, budgets, and projections',
        color: '#10B981', // Green
        icon: 'bar-chart',
        tenantId: tenant.id,
      },
      {
        name: 'Legal',
        description: 'Contracts, compliance documents, and legal agreements',
        color: '#EF4444', // Red
        icon: 'scale',
        tenantId: tenant.id,
      },
    ];

    console.log('Creating document groups...');
    const createdGroups = [];

    for (const group of groups) {
      const createdGroup = await prisma.documentGroup.create({ data: group });
      createdGroups.push(createdGroup);
      console.log(`✓ Created group: ${createdGroup.name} (${createdGroup.id})`);
    }

    console.log(`\nSuccessfully seeded ${createdGroups.length} document groups:`);
    createdGroups.forEach(group => {
      console.log(`  - ${group.name}: ${group.description}`);
    });

  } catch (error) {
    console.error('Error seeding document groups:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

// Execute seed function
seedDocumentGroups()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });