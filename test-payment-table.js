const supabase = require('./src/config/supabase');

async function test() {
  try {
    const { data, error } = await supabase
      .from('payment_gateway_configs')
      .select('*');
    
    if (error) {
      console.error('Database Error:', error);
    } else {
      console.log('Data:', data);
    }
  } catch (e) {
    console.error('Execution Error:', e);
  }
}

test();
