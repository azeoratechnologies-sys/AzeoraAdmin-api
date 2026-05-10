const supabase = require('./src/config/supabase');

async function debugData() {
  const { data, error } = await supabase
    .from('client_subscriptions')
    .select(`
      *,
      clients:client_id (*),
      subscription_plans:plan_id (*)
    `);
  
  if (error) {
    console.error('Error:', error);
  } else {
    console.log('Count:', data.length);
    console.log('First Item Clients:', data[0]?.clients);
    console.log('First Item Plan:', data[0]?.subscription_plans);
  }
}

debugData();
