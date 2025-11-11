const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function checkTable() {
  try {
    // Raw SQL to check table structure
    const result = await prisma.$queryRaw`
      SELECT column_name, data_type
      FROM information_schema.columns
      WHERE table_name = 'audio_files'
      ORDER BY ordinal_position
    `;

    console.log('Audio Files Table Columns:');
    console.log(result);

    // Try to query audioFile with all fields
    const count = await prisma.audioFile.count();
    console.log(`\nTotal audio files: ${count}`);

  } catch (error) {
    console.error('Error:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

checkTable();
