const supabase = require('../config/supabase');

exports.updateLastUsage = async (req, res) => {
  try {
    const { id } = req.params;
    const { platform, appVersion } = req.body;

    const updatePayload = {
      last_usage: new Date().toISOString()
    };
    if (platform) updatePayload.platform = platform;
    if (appVersion) updatePayload.app_version = appVersion;

    const { error } = await supabase
      .from('clients')
      .update(updatePayload)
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
      .select('client_id, business_name, username, mobile_no, last_usage, platform, app_version')
      .is('deleted_at', null)
      .order('last_usage', { ascending: false, nullsFirst: false });

    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
