const supabase = require('./src/config/supabase');

async function testControllerQuery() {
  const { data, error } = await supabase
    .from('client_subscriptions')
    .select(`
      *,
      clients:client_id (
        business_code,
        business_name,
        mobile_no,
        address,
        wallet_balance
      ),
      subscription_plans:plan_id (
        plan_name,
        price,
        duration_days
      )
    `)
    .eq('is_active', true);
  
  if (error) {
    console.error('Error:', error);
  } else {
    console.log('Results:', data.length);
    console.log('First result:', JSON.stringify(data[0], null, 2));
  }
}

testControllerQuery();
