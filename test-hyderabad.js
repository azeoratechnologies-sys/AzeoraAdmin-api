const { Client } = require('pg');

async function test() {
  const host = 'aws-0-ap-south-2.pooler.supabase.com';
  console.log(`Trying to connect to ${host}...`);
  const client = new Client({
    connectionString: `postgresql://postgres.xxitykqhqarzioifdmkg:Pranaecpl%405@${host}:6543/postgres`,
    ssl: { rejectUnauthorized: false }
  });
  try {
    await client.connect();
    console.log(`SUCCESS! Connected to ap-south-2!`);
    const res = await client.query('SELECT current_database(), now()');
    console.log('Query Result:', res.rows[0]);
    await client.end();
  } catch (err) {
    console.log('Failed:', err.message);
  }
}
test();
