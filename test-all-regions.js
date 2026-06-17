const { Client } = require('pg');

const regions = [
  'us-east-1', 'us-east-2', 'us-west-1', 'us-west-2',
  'ap-northeast-1', 'ap-northeast-2', 'ap-northeast-3',
  'ap-south-1', 'ap-southeast-1', 'ap-southeast-2',
  'ca-central-1', 'eu-central-1', 'eu-west-1', 'eu-west-2',
  'eu-west-3', 'eu-north-1', 'me-central-1', 'sa-east-1'
];

async function scan() {
  for (const region of regions) {
    const host = `aws-0-${region}.pooler.supabase.com`;
    const client = new Client({
      connectionString: `postgresql://postgres.xxitykqhqarzioifdmkg:Pranaecpl%405@${host}:6543/postgres`,
      ssl: { rejectUnauthorized: false }
    });
    try {
      await client.connect();
      console.log(`\nFOUND IT! Region is: ${region}`);
      console.log(`Host: ${host}`);
      await client.end();
      return;
    } catch (err) {
      if (err.message.includes('tenant/user') && err.message.includes('not found')) {
        // Tenant not in this region, silent continue
        process.stdout.write('.');
      } else {
        console.log(`\nRegion ${region} failed with other error:`, err.message);
      }
    }
  }
  console.log('\nScan complete. No region matched.');
}

scan();
