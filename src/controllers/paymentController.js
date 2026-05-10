const supabase = require('../config/supabase');
const crypto = require('crypto');
const axios = require('axios');

// Helper to generate SHA256 checksum for PhonePe
const generateChecksum = (payload, endpoint, saltKey, saltIndex) => {
  const data = payload + endpoint + saltKey;
  const hash = crypto.createHash('sha256').update(data).digest('hex');
  return `${hash}###+${saltIndex}`;
};

exports.getPaymentConfig = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('payment_gateway_configs')
      .select('*')
      .eq('gateway_name', 'PHONEPE')
      .single();

    if (error && error.code !== 'PGRST116') throw error;
    res.json(data || {});
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.savePaymentConfig = async (req, res) => {
  try {
    const { 
      merchantId, saltKey, saltIndex, baseUrl, isActive,
      securityToken, storeId, terminalId, providerId 
    } = req.body;

    const { data, error } = await supabase
      .from('payment_gateway_configs')
      .upsert({
        gateway_name: 'PHONEPE',
        merchant_id: merchantId,
        salt_key: saltKey,
        salt_index: saltIndex || '1',
        base_url: baseUrl,
        security_token: securityToken,
        store_id: storeId,
        terminal_id: terminalId,
        provider_id: providerId,
        is_active: isActive !== undefined ? isActive : true,
        updated_at: new Date()
      }, { onConflict: 'gateway_name' })
      .select()
      .single();

    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.initiatePhonePePayment = async (req, res) => {
  try {
    const { amount, mobileNo, transactionId, type } = req.body; // type: 'PAY_LINK' or 'QR'

    // 1. Get Config
    const { data: config, error: configError } = await supabase
      .from('payment_gateway_configs')
      .select('*')
      .eq('gateway_name', 'PHONEPE')
      .eq('is_active', true)
      .single();

    if (configError || !config) {
      return res.status(400).json({ message: 'PhonePe integration is not configured or inactive' });
    }

    const endpoint = type === 'QR' ? '/v3/qr/init' : '/v3/charge';

    // 2. Build Payload
    const payload = {
      merchantId: config.merchant_id,
      merchantTransactionId: transactionId,
      merchantOrderId: transactionId,
      amount: Math.round(parseFloat(amount) * 100), // convert to paise
      mobileNumber: mobileNo,
      storeId: config.store_id,
      terminalId: config.terminal_id,
      paymentInstrument: type === 'QR' ? { type: 'UPI_QR' } : { type: 'PAY_PAGE' }
    };

    if (type === 'PAY_LINK') {
      payload.instrumentType = "MOBILE";
      payload.instrumentReference = mobileNo;
    }

    const base64Payload = Buffer.from(JSON.stringify(payload)).toString('base64');
    const checksum = generateChecksum(base64Payload, endpoint, config.salt_key, config.salt_index);

    // 3. Call PhonePe
    const response = await axios.post(`${config.base_url}${endpoint}`,
      { request: base64Payload },
      {
        headers: {
          'Content-Type': 'application/json',
          'X-VERIFY': checksum,
          'accept': 'application/json'
        }
      }
    );

    res.json(response.data);
  } catch (error) {
    console.error('PhonePe Error:', error.response?.data || error.message);
    res.status(500).json({
      message: 'PhonePe API Error',
      details: error.response?.data || error.message
    });
  }
};

exports.verifyPhonePeStatus = async (req, res) => {
  try {
    const { transactionId } = req.params;

    const { data: config, error: configError } = await supabase
      .from('payment_gateway_configs')
      .select('*')
      .eq('gateway_name', 'PHONEPE')
      .single();

    if (configError || !config) throw new Error('PhonePe config not found');

    const endpoint = `/v3/transaction/${config.merchant_id}/${transactionId}/status`;
    const checksum = generateChecksum('', endpoint, config.salt_key, config.salt_index);

    const response = await axios.get(`${config.base_url}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        'X-VERIFY': checksum,
        'X-MERCHANT-ID': config.merchant_id,
        'accept': 'application/json'
      }
    });

    res.json(response.data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
