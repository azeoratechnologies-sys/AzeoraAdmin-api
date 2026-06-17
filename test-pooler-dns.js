const dns = require('dns');

const hosts = [
  'db.xxitykqhqarzioifdmkg.supabase.co',
  'aws-0-ap-south-1.pooler.supabase.com',
  'aws-0-ap-southeast-1.pooler.supabase.com',
  'aws-0-us-east-1.pooler.supabase.com',
  'aws-0-eu-central-1.pooler.supabase.com'
];

hosts.forEach(host => {
  dns.lookup(host, (err, address, family) => {
    if (err) {
      console.log(`Lookup failed for ${host}:`, err.message);
    } else {
      console.log(`Lookup success for ${host}: ${address}`);
    }
  });
});
