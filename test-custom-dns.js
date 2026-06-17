const dns = require('dns');

dns.setServers(['8.8.8.8', '1.1.1.1']);

dns.lookup('db.xxitykqhqarzioifdmkg.supabase.co', (err, address, family) => {
  if (err) {
    console.error('DNS Lookup failed with custom DNS:', err.message);
  } else {
    console.log('DNS Lookup success with custom DNS:', address);
  }
});
