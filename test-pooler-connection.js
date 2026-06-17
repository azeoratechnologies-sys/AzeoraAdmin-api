const { Client } = require('pg');

const regions = ['ap-south-1', 'ap-southeast-1', 'us-east-1'];

async function test() {
  for (const region of regions) {
    const host = `aws-0-${region}.pooler.supabase.com`;
    console.log(`Trying to connect to ${host}...`);
    const client = new Client({
      connectionString: `postgresql://postgres.xxitykqhqarzioifdmkg:Pranaecpl%405@${host}:6543/postgres`,
      ssl: {
        rejectUnauthorized: false
      }
    });
    try {
      await client.connect();
      console.log(`Success! Connected to database on region ${region}`);
      const res = await client.query('SELECT current_database(), now()');
      console.log('Query Result:', res.rows[0]);
      await client.end();
      return; // Stop after first success
    } catch (err) {
      console.log(`Failed for region ${region}:`, err.message);
    }
  }
}
test();
