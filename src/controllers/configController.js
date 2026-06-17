const supabase = require('../config/supabase');

exports.getSupportConfig = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('system_config')
      .select('*')
      .eq('config_key', 'support_settings')
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    res.json(data ? data.config_value : {
      whatsapp_no: '9030121486',
      email: 'azeoratechnologies@gmail.com'
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.saveSupportConfig = async (req, res) => {
  try {
    const { whatsappNo, email } = req.body;

    const { data: existing, error: fetchError } = await supabase
      .from('system_config')
      .select('*')
      .eq('config_key', 'support_settings')
      .maybeSingle();

    if (fetchError) throw fetchError;

    let result;
    if (existing) {
      const { data, error } = await supabase
        .from('system_config')
        .update({
          config_value: {
            whatsapp_no: whatsappNo,
            email: email
          },
          updated_at: new Date()
        })
        .eq('config_key', 'support_settings')
        .select()
        .single();
      
      if (error) throw error;
      result = data;
    } else {
      const { data, error } = await supabase
        .from('system_config')
        .insert({
          config_key: 'support_settings',
          config_value: {
            whatsapp_no: whatsappNo,
            email: email
          },
          updated_at: new Date()
        })
        .select()
        .single();
      
      if (error) throw error;
      result = data;
    }

    res.json(result.config_value);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
