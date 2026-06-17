const supabase = require('./src/config/supabase');

async function seed() {
  const { data: existing, error: fetchError } = await supabase
    .from('system_config')
    .select('*')
    .eq('config_key', 'support_settings')
    .maybeSingle();

  if (fetchError) {
    console.error('Error fetching:', fetchError);
    return;
  }

  if (existing) {
    const { data, error } = await supabase
      .from('system_config')
      .update({
        config_value: {
          whatsapp_no: '9030121486',
          email: 'azeoratechnologies@gmail.com'
        },
        updated_at: new Date()
      })
      .eq('config_key', 'support_settings')
      .select();
    
    if (error) console.error('Update error:', error);
    else console.log('Updated successfully:', data);
  } else {
    const { data, error } = await supabase
      .from('system_config')
      .insert({
        config_key: 'support_settings',
        config_value: {
          whatsapp_no: '9030121486',
          email: 'azeoratechnologies@gmail.com'
        },
        updated_at: new Date()
      })
      .select();
    
    if (error) console.error('Insert error:', error);
    else console.log('Inserted successfully:', data);
  }
}
seed();
