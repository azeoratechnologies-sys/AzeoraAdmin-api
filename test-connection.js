const supabase = require('./src/config/supabase');

async function checkConnection() {
  try {
    const { data, error } = await supabase.from('client_subscriptions').select('count', { count: 'exact', head: true });
    if (error) {
      console.error('Connection Error:', error);
    } else {
      console.log('Connection successful. Count:', data);
    }
  } catch (err) {
    console.error('Script error:', err);
  }
}

checkConnection();
