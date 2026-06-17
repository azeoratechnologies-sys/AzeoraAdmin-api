const dns = require('dns');

dns.resolve6('db.xxitykqhqarzioifdmkg.supabase.co', (err, addresses) => {
  if (err) {
    console.error('IPv6 Lookup failed:', err.message);
  } else {
    console.log('IPv6 Lookup success:', addresses);
  }
});
