const supabase = require('../config/supabase');

exports.getPlans = async (req, res) => {
  try {
    const { country } = req.query;
    let query = supabase
      .from('subscription_plans')
      .select('*')
      .is('deleted_at', null);

    if (country) {
      query = query.eq('country', country);
    }

    const { data, error } = await query.order('duration_days', { ascending: true });

    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createPlan = async (req, res) => {
  try {
    if (!req.body || Object.keys(req.body).length === 0) {
      return res.status(400).json({ message: 'Request body is missing or empty' });
    }
    const { data, error } = await supabase
      .from('subscription_plans')
      .insert([req.body])
      .select();

    if (error) throw error;

    res.status(201).json(data[0]);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updatePlan = async (req, res) => {
  try {
    const { id } = req.params;
    const { data, error } = await supabase
      .from('subscription_plans')
      .update(req.body)
      .eq('plan_id', id)
      .select();

    if (error) throw error;

    res.json(data[0]);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deletePlan = async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase
      .from('subscription_plans')
      .update({ deleted_at: new Date().toISOString(), is_active: false })
      .eq('plan_id', id);

    if (error) throw error;

    res.json({ message: 'Plan deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
