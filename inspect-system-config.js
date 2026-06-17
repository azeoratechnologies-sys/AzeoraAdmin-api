const supabase = require('./src/config/supabase');

async function inspect() {
  const { data, error } = await supabase.from('system_config').select('*');
  if (error) {
    console.error('Error fetching system_config:', error);
  } else {
    console.log('system_config rows:', JSON.stringify(data, null, 2));
  }
}
inspect();
