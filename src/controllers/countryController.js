const supabase = require('../config/supabase');

exports.getCountries = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('countries')
      .select('*')
      .order('name', { ascending: true });

    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createCountry = async (req, res) => {
  try {
    const { name, currency_symbol, phone_prefix } = req.body;
    if (!name || !currency_symbol) {
      return res.status(400).json({ message: 'Name and Currency Symbol are required' });
    }

    const { data, error } = await supabase
      .from('countries')
      .insert([{ name, currency_symbol, phone_prefix }])
      .select();

    if (error) throw error;
    res.status(201).json(data[0]);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
