const supabase = require('../config/supabase');

exports.getAllSuggestions = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('client_suggestions')
      .select('*, clients(business_name, mobile_no)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.replyToSuggestion = async (req, res) => {
  try {
    const { id } = req.params;
    const { replyText } = req.body;
    
    const { data, error } = await supabase
      .from('client_suggestions')
      .update({ 
        reply_text: replyText, 
        status: 'REPLIED', 
        replied_at: new Date().toISOString() 
      })
      .eq('id', id)
      .select();

    if (error) throw error;
    res.json({ success: true, data: data[0] });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
