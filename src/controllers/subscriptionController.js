const supabase = require('../config/supabase');

exports.getAllSubscriptions = async (req, res) => {
  try {
    const { data, error } = await supabase.rpc('get_all_subscriptions_v2');
    if (error) throw error;

    const formatDateSafe = (val) => {
      if (!val) return 'N/A';
      try {
        // If it's already a string with 'T', take the date part
        if (typeof val === 'string' && val.includes('T')) {
          return val.split('T')[0];
        }
        // Otherwise, convert to Date and format to ISO date
        return new Date(val).toISOString().split('T')[0];
      } catch (e) {
        return 'N/A';
      }
    };

    const transformed = data.map(row => {
      const expiryDate = row.expiry_date ? new Date(row.expiry_date) : null;
      const today = new Date();
      let diffDays = 0;
      
      if (expiryDate) {
        const diffTime = expiryDate.getTime() - today.getTime();
        diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      }

      const currency = row.country === 'UAE' ? 'AED' : row.country === 'Saudi Arabia' ? 'SAR' : '₹';

      return {
        id: row.client_id.toString(),
        clientId: row.client_id.toString(),
        businessCode: row.business_code || 'N/A',
        clientName: row.business_name || 'N/A',
        businessType: row.business_type || 'Tailoring',
        city: row.address || 'N/A',
        country: row.country || 'India',
        plan: row.plan_name,
        planType: row.duration_days <= 31 ? 'monthly' : 'yearly',
        startDate: formatDateSafe(row.start_date),
        expiryDate: formatDateSafe(row.expiry_date),
        registerDate: formatDateSafe(row.register_date),
        daysLeft: diffDays,
        status: diffDays < 0 ? 'expired' : diffDays <= 7 ? 'expiring' : row.is_trial ? 'trial' : 'active',
        isTrial: row.is_trial,
        paymentStatus: 'SUCCESS',
        walletBalance: row.wallet_balance || 0,
        currency,
        amount: row.plan_price || 0,
        phone: row.mobile_no || ''
      };
    });

    res.json(transformed);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createSubscription = async (req, res) => {
  try {
    const {
      businessName,
      storeName,
      mobileNo,
      email,
      city,
      country,
      businessType,
      planId,
      paymentMode,
      transactionRef,
      isTrial
    } = req.body;

    // 1. Register Client (using RPC)
    const { data: clientId, error: regError } = await supabase.rpc('register_client', {
      p_business_name: businessName || storeName,
      p_store_name: storeName || businessName,
      p_gst_tax_number: '',
      p_mobile_no: mobileNo,
      p_email: email || '',
      p_address: city || '',
      p_country: country || 'India',
      p_business_type: businessType || 'Tailoring',
      p_username: mobileNo,
      p_password_hash: 'default_hash'
    });

    if (regError) throw regError;

    // 2. If not trial, renew/activate with plan
    if (!isTrial && clientId) {
      const { error: renewError } = await supabase.rpc('renew_subscription', {
        p_client_id: clientId,
        p_plan_id: parseInt(planId),
        p_payment_mode: paymentMode || 'CASH',
        p_transaction_ref: transactionRef || 'ADMIN_CREATE'
      });
      if (renewError) throw renewError;

      // 2.5 Update clients table with new expiry date from the subscription record
      const { data: subData } = await supabase
        .from('client_subscriptions')
        .select('expiry_date')
        .eq('client_id', clientId)
        .order('expiry_date', { ascending: false })
        .limit(1)
        .single();
      
      if (subData) {
        await supabase.from('clients').update({ expiry_date: subData.expiry_date }).eq('client_id', clientId);
      }
    }

    // 3. Create Notification
    await supabase.from('notifications').insert([{
      title: 'New Client Registered',
      message: `${businessName || storeName} has joined FitOps!`,
      type: 'SUCCESS'
    }]);

    res.status(201).json({ message: 'Subscription created successfully', clientId });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.renewSubscription = async (req, res) => {
  try {
    const { clientId, planId, paymentMode, transactionRef, couponId } = req.body;

    const { data: newExpiry, error } = await supabase.rpc('renew_subscription', {
      p_client_id: parseInt(clientId),
      p_plan_id: parseInt(planId),
      p_coupon_id: couponId ? parseInt(couponId) : null,
      p_payment_mode: paymentMode,
      p_transaction_ref: transactionRef
    });

    if (error) throw error;

    // 2.5 Update clients table with new expiry date
    if (newExpiry) {
      await supabase.from('clients').update({ expiry_date: newExpiry }).eq('client_id', clientId);
    }

    // 3. Log Audit
    await supabase.from('audit_logs').insert([{
      performed_by_email: req.headers['user-email'] || 'system',
      action_type: 'RENEWAL',
      description: `Renewed subscription for Client ID ${clientId} with Plan ID ${planId}`,
      entity_id: clientId.toString()
    }]);

    res.json({ message: 'Subscription renewed successfully', newExpiry });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getExpiryAlerts = async (req, res) => {
  // Logic to get clients expiring soon
  this.getAllSubscriptions(req, res); // Reuse for now with filter logic
};

exports.deleteSubscription = async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase
      .from('clients')
      .update({ deleted_at: new Date().toISOString() })
      .eq('client_id', id);

    if (error) throw error;
    res.json({ message: 'Subscription deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateSubscription = async (req, res) => {
  try {
    const { id } = req.params;
    const { businessName, storeName, mobileNo, email, city, country, businessType } = req.body;

    const { data, error } = await supabase
      .from('clients')
      .update({
        business_name: businessName,
        store_name: storeName,
        mobile_no: mobileNo,
        email,
        address: city,
        country,
        business_type: businessType
      })
      .eq('client_id', id)
      .select()
      .single();

    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
