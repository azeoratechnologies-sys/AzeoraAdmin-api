const dns = require('dns');

dns.lookup('google.com', (err, address, family) => {
  console.log('google.com address: %j family: IPv%s', address, family);
  if (err) console.error('DNS Lookup failed for google.com:', err);
});

dns.lookup('xxitykqhqarzioifdmkg.supabase.co', (err, address, family) => {
  console.log('supabase address: %j family: IPv%s', address, family);
  if (err) console.error('DNS Lookup failed for supabase:', err);
});
