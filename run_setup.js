const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

async function run() { 
  const client = new Client({
    connectionString: 'postgresql://postgres:Pranaecpl@5@db.xxitykqhqarzioifdmkg.supabase.co:5432/postgres'
  });
  await client.connect();
  
  try {
    const sqlPath = path.join(__dirname, 'src', 'sql', 'database_setup.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    
    // Split by -- or just run the whole thing if it's safe
    await client.query(sql);
    console.log('Database setup script executed successfully');
  } catch (err) {
    console.error('Error executing SQL script:', err.message);
  } finally {
    await client.end();
  }
} 
run();
