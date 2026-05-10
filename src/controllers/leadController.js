const supabase = require('../config/supabase');

exports.getLeads = async (req, res) => {
  try {
    const { data, error } = await supabase.rpc('get_leads_v2');
    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createLead = async (req, res) => {
  try {
    const { 
      lead_name, business_name, business_type, city, state, 
      phone, country_code, email, estimated_value, notes, source 
    } = req.body;

    const { data, error } = await supabase
      .from('leads')
      .insert([{
        lead_name, business_name, business_type, city, state,
        phone, country_code: country_code || '+91', email, 
        estimated_value: parseFloat(estimated_value) || 0, 
        notes, source, status: 'new'
      }])
      .select()
      .single();

    if (error) throw error;

    // Create Notification
    await supabase.from('notifications').insert([{
      title: 'New Lead Generated',
      message: `${lead_name} (${business_name}) has been added as a lead.`,
      type: 'INFO'
    }]);

    res.status(201).json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateLead = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const { data, error } = await supabase
      .from('leads')
      .update(updateData)
      .eq('lead_id', id)
      .select()
      .single();

    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.convertLead = async (req, res) => {
  try {
    const { id } = req.params;
    const { planId, paymentMode, transactionRef } = req.body;

    // 1. Get Lead Details
    const { data: lead, error: leadError } = await supabase
      .from('leads')
      .select('*')
      .eq('lead_id', id)
      .single();

    if (leadError || !lead) throw new Error('Lead not found');

    // 2. Call register_client RPC
    const { data: clientId, error: regError } = await supabase.rpc('register_client', {
      p_business_name: lead.business_name,
      p_store_name: lead.business_name,
      p_gst_tax_number: null,
      p_mobile_no: lead.phone,
      p_email: lead.email || '',
      p_address: lead.city + ', ' + (lead.state || ''),
      p_country: 'India',
      p_business_type: lead.business_type || 'Tailoring',
      p_username: lead.phone,
      p_password_hash: 'default_hash'
    });

    if (regError) throw regError;

    // 3. Activate Subscription if plan provided
    if (planId) {
      await supabase.rpc('renew_subscription', {
        p_client_id: clientId,
        p_plan_id: parseInt(planId),
        p_payment_mode: paymentMode || 'CASH',
        p_transaction_ref: transactionRef || 'CONVERSION'
      });
    }

    // 4. Mark lead as converted
    await supabase
      .from('leads')
      .update({ 
        status: 'converted', 
        converted_client_id: clientId 
      })
      .eq('lead_id', id);

    // 5. Log Audit
    await supabase.from('audit_logs').insert([{
      performed_by_email: req.headers['user-email'] || 'system',
      action_type: 'CONVERSION',
      description: `Converted Lead ${lead.lead_name} to Client ID ${clientId}`,
      entity_id: clientId.toString()
    }]);

    // Create Notification
    await supabase.from('notifications').insert([{
      title: 'Lead Converted',
      message: `${lead.lead_name} has been successfully converted to a client!`,
      type: 'SUCCESS'
    }]);

    res.json({ message: 'Lead converted successfully', clientId });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteLead = async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase
      .from('leads')
      .update({ deleted_at: new Date().toISOString() })
      .eq('lead_id', id);

    if (error) throw error;
    res.json({ message: 'Lead deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
