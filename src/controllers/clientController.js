const supabase = require('../config/supabase');

exports.updateLastUsage = async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase
      .from('clients')
      .update({ last_usage: new Date().toISOString() })
      .eq('client_id', id);

    if (error) throw error;
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getAllClientsUsage = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('clients')
      .select('client_id, business_name, username, mobile_no, last_usage')
      .is('deleted_at', null)
      .order('last_usage', { ascending: false, nullsFirst: false });

    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
