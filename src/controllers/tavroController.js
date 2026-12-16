const fs = require('fs');
const path = require('path');
const supabase = require('../config/supabase');

const DATA_DIR = path.join(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'tavro_db.json');

const COUNTRY_META = {
  India: { code: 'INR', symbol: '₹', countryCode: 'IN' },
  'United States': { code: 'USD', symbol: '$', countryCode: 'US' },
  UAE: { code: 'AED', symbol: 'AED', countryCode: 'AE' },
  'United Kingdom': { code: 'GBP', symbol: '£', countryCode: 'GB' },
  Singapore: { code: 'SGD', symbol: 'S$', countryCode: 'SG' },
  Europe: { code: 'EUR', symbol: '€', countryCode: 'EU' },
};

const DEFAULT_PLANS = [
  {
    plan_id: 9001,
    plan_name: 'TAVRO Pro (Monthly)',
    tier: 'pro',
    duration_days: 30,
    price: 5,
    discount: 0,
    is_active: true,
    country: 'United States',
    country_code: 'US',
    currency_code: 'USD',
    currency_symbol: '$',
    max_business_cards: 3,
    max_nfc_tags: 5,
    remove_branding: false,
  },
  {
    plan_id: 9002,
    plan_name: 'TAVRO Pro (Yearly)',
    tier: 'pro',
    duration_days: 365,
    price: 48,
    discount: 20,
    is_active: true,
    country: 'United States',
    country_code: 'US',
    currency_code: 'USD',
    currency_symbol: '$',
    max_business_cards: 3,
    max_nfc_tags: 5,
    remove_branding: false,
  },
  {
    plan_id: 9003,
    plan_name: 'TAVRO Pro+ (Monthly)',
    tier: 'proPlus',
    duration_days: 30,
    price: 10,
    discount: 0,
    is_active: true,
    country: 'United States',
    country_code: 'US',
    currency_code: 'USD',
    currency_symbol: '$',
    max_business_cards: 5,
    max_nfc_tags: 20,
    remove_branding: true,
  },
  {
    plan_id: 9004,
    plan_name: 'TAVRO Pro+ (Yearly)',
    tier: 'proPlus',
    duration_days: 365,
    price: 96,
    discount: 20,
    is_active: true,
    country: 'United States',
    country_code: 'US',
    currency_code: 'USD',
    currency_symbol: '$',
    max_business_cards: 5,
    max_nfc_tags: 20,
    remove_branding: true,
  },
  {
    plan_id: 9005,
    plan_name: 'TAVRO Pro (Monthly)',
    tier: 'pro',
    duration_days: 30,
    price: 199,
    discount: 0,
    is_active: true,
    country: 'India',
    country_code: 'IN',
    currency_code: 'INR',
    currency_symbol: '₹',
    max_business_cards: 3,
    max_nfc_tags: 5,
    remove_branding: false,
  },
  {
    plan_id: 9006,
    plan_name: 'TAVRO Pro (Yearly)',
    tier: 'pro',
    duration_days: 365,
    price: 1899,
    discount: 20,
    is_active: true,
    country: 'India',
    country_code: 'IN',
    currency_code: 'INR',
    currency_symbol: '₹',
    max_business_cards: 3,
    max_nfc_tags: 5,
    remove_branding: false,
  },
  {
    plan_id: 9007,
    plan_name: 'TAVRO Pro+ (Monthly)',
    tier: 'proPlus',
    duration_days: 30,
    price: 399,
    discount: 0,
    is_active: true,
    country: 'India',
    country_code: 'IN',
    currency_code: 'INR',
    currency_symbol: '₹',
    max_business_cards: 5,
    max_nfc_tags: 20,
    remove_branding: true,
  },
  {
    plan_id: 9008,
    plan_name: 'TAVRO Pro+ (Yearly)',
    tier: 'proPlus',
    duration_days: 365,
    price: 3799,
    discount: 20,
    is_active: true,
    country: 'India',
    country_code: 'IN',
    currency_code: 'INR',
    currency_symbol: '₹',
    max_business_cards: 5,
    max_nfc_tags: 20,
    remove_branding: true,
  },
];

function readLocalDb() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    const initial = { plans: DEFAULT_PLANS, subscriptions: [] };
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2));
    return initial;
  }
  const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
  return {
    plans: Array.isArray(parsed.plans) ? parsed.plans : DEFAULT_PLANS,
    subscriptions: Array.isArray(parsed.subscriptions) ? parsed.subscriptions : [],
  };
}

function writeLocalDb(db) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

function computeDaysLeft(expiryIso) {
  const diff = new Date(expiryIso).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / 86400000));
}

async function fetchPlansFromStore() {
  const { data, error } = await supabase
    .from('tavro_plans')
    .select('*')
    .order('plan_id', { ascending: true });
  if (!error && Array.isArray(data) && data.length > 0) {
    return { source: 'supabase', plans: data };
  }
  return { source: 'local', plans: readLocalDb().plans };
}

async function fetchSubscriptionsFromStore() {
  const { data, error } = await supabase
    .from('tavro_subscriptions')
    .select('*')
    .order('registered_at', { ascending: false });
  if (!error && Array.isArray(data)) {
    return { source: 'supabase', subscriptions: data };
  }
  return { source: 'local', subscriptions: readLocalDb().subscriptions };
}

exports.getPlans = async (req, res) => {
  try {
    const { plans } = await fetchPlansFromStore();
    const countryCode = req.query.country ? String(req.query.country).toUpperCase() : null;
    if (countryCode) {
      const matched = plans.filter(
        (p) => p.is_active && String(p.country_code || '').toUpperCase() === countryCode
      );
      if (matched.length > 0) return res.json(matched);
      return res.json(plans.filter((p) => p.is_active && p.currency_code === 'USD'));
    }
    res.json(plans);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createPlan = async (req, res) => {
  try {
    const body = req.body || {};
    const country = String(body.country || 'United States');
    const meta = COUNTRY_META[country] || {
      code: String(body.currency_code || 'USD'),
      symbol: String(body.currency_symbol || '$'),
      countryCode: String(body.country_code || 'US'),
    };
    const tier = body.tier === 'proPlus' ? 'proPlus' : body.tier === 'free' ? 'free' : 'pro';

    const row = {
      plan_name: String(body.plan_name || 'TAVRO Plan'),
      tier,
      duration_days: Number(body.duration_days || 30),
      price: Number(body.price || 0),
      discount: Number(body.discount || 0),
      is_active: body.is_active !== false,
      country,
      country_code: meta.countryCode,
      currency_code: meta.code,
      currency_symbol: meta.symbol,
      max_business_cards: Number(body.max_business_cards || (tier === 'proPlus' ? 5 : 3)),
      max_nfc_tags: Number(body.max_nfc_tags || (tier === 'proPlus' ? 20 : 5)),
      remove_branding: body.remove_branding ?? tier === 'proPlus',
    };

    const { data, error } = await supabase
      .from('tavro_plans')
      .insert(row)
      .select()
      .single();
    if (!error && data) return res.status(201).json(data);

    const db = readLocalDb();
    const nextId = db.plans.reduce((m, p) => Math.max(m, p.plan_id), 9000) + 1;
    const created = { plan_id: nextId, ...row };
    db.plans.push(created);
    writeLocalDb(db);
    res.status(201).json(created);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.updatePlan = async (req, res) => {
  try {
    const planId = Number(req.params.id);
    const body = req.body || {};

    const { data, error } = await supabase
      .from('tavro_plans')
      .update(body)
      .eq('plan_id', planId)
      .select()
      .single();
    if (!error && data) return res.json(data);

    const db = readLocalDb();
    const idx = db.plans.findIndex((p) => p.plan_id === planId);
    if (idx < 0) return res.status(404).json({ message: 'Plan not found' });
    db.plans[idx] = { ...db.plans[idx], ...body, plan_id: planId };
    writeLocalDb(db);
    res.json(db.plans[idx]);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.deletePlan = async (req, res) => {
  try {
    const planId = Number(req.params.id);
    const { error } = await supabase.from('tavro_plans').delete().eq('plan_id', planId);
    if (!error) return res.json({ deleted: true });

    const db = readLocalDb();
    db.plans = db.plans.filter((p) => p.plan_id !== planId);
    writeLocalDb(db);
    res.json({ deleted: true });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.getSubscriptions = async (_req, res) => {
  try {
    const { subscriptions } = await fetchSubscriptionsFromStore();
    const formatted = subscriptions.map((s) => {
      const expiry = s.expiry_date || s.expiryDate || new Date().toISOString().split('T')[0];
      const daysLeft = computeDaysLeft(expiry);
      const status = daysLeft <= 0 ? 'expired' : s.status || 'trial';
      return {
        ...s,
        clientName: s.client_name || s.clientName,
        businessCode: s.business_code || s.businessCode,
        countryCode: s.country_code || s.countryCode,
        planType: s.plan_type || s.planType,
        planName: s.plan_name || s.planName,
        currencyCode: s.currency_code || s.currencyCode,
        currencySymbol: s.currency_symbol || s.currencySymbol,
        maxBusinessCards: s.max_business_cards ?? s.maxBusinessCards ?? 2,
        maxNfcTags: s.max_nfc_tags ?? s.maxNfcTags ?? 2,
        expiryDate: expiry,
        daysLeft,
        status,
        productEntity: 'TAVRO',
      };
    });
    res.json(formatted);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.registerOrUpdateCustomer = async (req, res) => {
  try {
    const body = req.body || {};
    const now = new Date();
    const tier = body.tier === 'proPlus' ? 'proPlus' : body.tier === 'pro' ? 'pro' : 'free';
    const durationDays = Number(
      body.durationDays || (tier === 'free' ? 30 : body.planType === 'yearly' ? 365 : 30)
    );
    const expiryDateObj = new Date(now.getTime() + durationDays * 86400000);
    const expiryDate = expiryDateObj.toISOString().split('T')[0];

    const userId = String(body.userId || `usr_${now.getTime()}`);
    const cardId = String(body.cardId || `TAV-${String(now.getTime()).slice(-5)}`);

    const row = {
      id: userId,
      client_name: String(body.fullName || 'TAVRO User'),
      business_code: cardId,
      mobile: String(body.mobileNumber || ''),
      email: String(body.email || ''),
      city: String(body.city || body.countryName || body.countryCode || 'Global'),
      country: String(body.countryName || body.countryCode || 'United States'),
      country_code: String(body.countryCode || 'US').toUpperCase(),
      plan_type: tier === 'free' ? 'free' : body.planType === 'yearly' ? 'yearly' : 'monthly',
      plan_name:
        tier === 'proPlus'
          ? 'TAVRO Pro+'
          : tier === 'pro'
          ? 'TAVRO Pro'
          : 'TAVRO 1-Month Free Trial',
      tier,
      status: tier === 'free' ? 'trial' : 'active',
      amount: Number(body.amount || 0),
      currency_code: String(body.currencyCode || 'USD'),
      currency_symbol: String(body.currencySymbol || '$'),
      max_business_cards: Number(
        body.maxBusinessCards || (tier === 'proPlus' ? 5 : tier === 'pro' ? 3 : 2)
      ),
      max_nfc_tags: Number(
        body.maxNfcTags || (tier === 'proPlus' ? 20 : tier === 'pro' ? 5 : 2)
      ),
      remove_branding: tier === 'proPlus',
      registered_at: now.toISOString(),
      trial_ends_at: expiryDateObj.toISOString(),
      expiry_date: expiryDate,
    };

    const { data, error } = await supabase
      .from('tavro_subscriptions')
      .upsert(row, { onConflict: 'id' })
      .select()
      .single();

    if (!error && data) {
      return res.status(201).json({ ...data, daysLeft: durationDays });
    }

    const db = readLocalDb();
    const idx = db.subscriptions.findIndex(
      (s) => s.id === userId || (row.mobile && s.mobile === row.mobile)
    );
    if (idx >= 0) {
      db.subscriptions[idx] = { ...db.subscriptions[idx], ...row, daysLeft: durationDays };
    } else {
      db.subscriptions.unshift({ ...row, daysLeft: durationDays });
    }
    writeLocalDb(db);
    res.status(201).json({ ...row, daysLeft: durationDays });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.getSubscriptionStatus = async (req, res) => {
  try {
    const userId = req.query.userId ? String(req.query.userId) : '';
    const mobile = req.query.mobile ? String(req.query.mobile) : '';
    const { subscriptions } = await fetchSubscriptionsFromStore();

    const found = subscriptions.find(
      (s) => (userId && s.id === userId) || (mobile && s.mobile === mobile)
    );
    if (!found) {
      return res.json({ found: false, isExpired: false, tier: 'free', daysLeft: 30 });
    }

    const expiry = found.expiry_date || found.expiryDate;
    const daysLeft = computeDaysLeft(expiry);
    const isExpired = daysLeft <= 0;
    res.json({
      found: true,
      tier: found.tier,
      status: isExpired ? 'expired' : found.status,
      isExpired,
      daysLeft,
      expiryDate: expiry,
      maxBusinessCards: found.max_business_cards ?? found.maxBusinessCards ?? 2,
      maxNfcTags: found.max_nfc_tags ?? found.maxNfcTags ?? 2,
      removeBranding: found.remove_branding ?? found.tier === 'proPlus',
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getDashboard = async (_req, res) => {
  try {
    const { subscriptions } = await fetchSubscriptionsFromStore();
    let activeSubscriptions = 0;
    let trialAccounts = 0;
    let expiredAccounts = 0;
    let expiringSoon = 0;
    let totalRevenue = 0;

    for (const s of subscriptions) {
      const expiry = s.expiry_date || s.expiryDate;
      const daysLeft = computeDaysLeft(expiry);
      if (daysLeft <= 0) {
        expiredAccounts++;
      } else if (s.tier === 'free' || s.status === 'trial') {
        trialAccounts++;
        if (daysLeft <= 7) expiringSoon++;
      } else {
        activeSubscriptions++;
        totalRevenue += Number(s.amount || 0);
        if (daysLeft <= 7) expiringSoon++;
      }
    }

    res.json({
      totalRegistered: subscriptions.length,
      activeSubscriptions,
      trialAccounts,
      expiredAccounts,
      expiringSoon,
      totalRevenue,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getPaymentConfig = async (_req, res) => {
  try {
    const { data } = await supabase
      .from('payment_gateway_configs')
      .select('merchant_id, is_active')
      .eq('gateway_name', 'RAZORPAY')
      .eq('is_active', true)
      .single();

    const razorpayKey =
      (data && data.merchant_id) ||
      process.env.RAZORPAY_KEY_ID ||
      'rzp_live_SvXoSJ7T9J2xLp';

    res.json({ razorpayKey });
  } catch {
    res.json({
      razorpayKey: process.env.RAZORPAY_KEY_ID || 'rzp_live_SvXoSJ7T9J2xLp',
    });
  }
};

async function sendPaymentReceiptEmail({
  toEmail,
  fullName,
  cardId,
  planName,
  amount,
  currencySymbol,
  currencyCode,
  paymentId,
  expiryDate,
}) {
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  if (!smtpUser || !smtpPass) {
    console.log(
      `[TAVRO MAIL] SMTP_USER/SMTP_PASS not set. Skipping email to ${toEmail || 'azeoratechnologies@gmail.com'} for payment ${paymentId}`
    );
    return false;
  }

  let nodemailer;
  try {
    nodemailer = require('nodemailer');
  } catch {
    console.log('[TAVRO MAIL] nodemailer not installed; skipping email.');
    return false;
  }

  const transporter = process.env.SMTP_HOST
    ? nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT || 587) === 465,
        auth: { user: smtpUser, pass: smtpPass },
      })
    : nodemailer.createTransport({
        service: 'gmail',
        auth: { user: smtpUser, pass: smtpPass },
      });

  const recipient = toEmail && toEmail.trim() ? toEmail.trim() : 'azeoratechnologies@gmail.com';
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; background: #0a0a0b; color: #ffffff; padding: 28px; border-radius: 14px;">
      <h2 style="color: #10b981; margin-top: 0;">TAVRO Subscription Activated</h2>
      <p>Hi ${fullName},</p>
      <p>Thank you for subscribing to <strong>${planName}</strong>. Your digital business card account is now active.</p>
      <table style="width: 100%; border-collapse: collapse; margin: 18px 0; background: #161618; border-radius: 8px;">
        <tr><td style="padding: 10px; color: #a1a1aa;">TAVRO Card ID</td><td style="padding: 10px; font-weight: bold;">${cardId}</td></tr>
        <tr><td style="padding: 10px; color: #a1a1aa;">Plan</td><td style="padding: 10px; font-weight: bold;">${planName}</td></tr>
        <tr><td style="padding: 10px; color: #a1a1aa;">Amount Paid</td><td style="padding: 10px; font-weight: bold;">${currencySymbol}${amount} (${currencyCode})</td></tr>
        <tr><td style="padding: 10px; color: #a1a1aa;">Payment ID</td><td style="padding: 10px; font-family: monospace;">${paymentId}</td></tr>
        <tr><td style="padding: 10px; color: #a1a1aa;">Valid Until</td><td style="padding: 10px; font-weight: bold;">${expiryDate}</td></tr>
      </table>
      <p style="color: #a1a1aa; font-size: 12px;">TAVRO — Your Identity. Your Data. Your Control.<br/>Support: azeoratechnologies@gmail.com</p>
    </div>
  `;

  await transporter.sendMail({
    from: `"TAVRO by Azeora" <${smtpUser}>`,
    to: recipient,
    bcc: recipient !== 'azeoratechnologies@gmail.com' ? 'azeoratechnologies@gmail.com' : undefined,
    subject: `TAVRO ${planName} Payment Receipt (${paymentId})`,
    html,
  });
  return true;
}

exports.confirmRazorpayPayment = async (req, res) => {
  try {
    const body = req.body || {};
    const now = new Date();
    const tier = body.tier === 'proPlus' ? 'proPlus' : 'pro';
    const planType = body.planType === 'monthly' ? 'monthly' : 'yearly';
    const durationDays = Number(body.durationDays || (planType === 'yearly' ? 365 : 30));
    const expiryDateObj = new Date(now.getTime() + durationDays * 86400000);
    const expiryDate = expiryDateObj.toISOString().split('T')[0];

    const userId = String(body.userId || `usr_${now.getTime()}`);
    const cardId = String(body.cardId || `TAV-${String(now.getTime()).slice(-5)}`);
    const planName = tier === 'proPlus' ? 'TAVRO Pro+' : 'TAVRO Pro';
    const paymentId = String(body.razorpayPaymentId || `pay_${now.getTime()}`);

    // Stack onto existing active paid expiry if present (e.g. 365 + 30 days)
    const { subscriptions } = await fetchSubscriptionsFromStore();
    const existingSub = subscriptions.find(
      (s) => s.id === userId || (body.mobileNumber && s.mobile === String(body.mobileNumber))
    );
    let baseDate = now;
    if (existingSub && existingSub.tier !== 'free') {
      const existingExp = new Date(existingSub.expiry_date || existingSub.expiryDate || '');
      if (!Number.isNaN(existingExp.getTime()) && existingExp.getTime() > now.getTime()) {
        baseDate = existingExp;
      }
    }
    const stackedExpiryObj = new Date(baseDate.getTime() + durationDays * 86400000);
    const stackedExpiryDate = stackedExpiryObj.toISOString().split('T')[0];
    const totalDaysLeft = computeDaysLeft(stackedExpiryDate);

    const row = {
      id: userId,
      client_name: String(body.fullName || 'TAVRO User'),
      business_code: cardId,
      mobile: String(body.mobileNumber || ''),
      email: String(body.email || ''),
      city: String(body.city || body.countryName || body.countryCode || 'Global'),
      country: String(body.countryName || body.countryCode || 'India'),
      country_code: String(body.countryCode || 'IN').toUpperCase(),
      plan_type: planType,
      plan_name: planName,
      tier,
      status: 'active',
      amount: Number(body.amount || 0),
      currency_code: String(body.currencyCode || 'INR'),
      currency_symbol: String(body.currencySymbol || '₹'),
      max_business_cards: Number(body.maxBusinessCards || (tier === 'proPlus' ? 5 : 3)),
      max_nfc_tags: Number(body.maxNfcTags || (tier === 'proPlus' ? 20 : 5)),
      remove_branding: tier === 'proPlus',
      registered_at: now.toISOString(),
      trial_ends_at: stackedExpiryObj.toISOString(),
      expiry_date: stackedExpiryDate,
    };

    const { error } = await supabase
      .from('tavro_subscriptions')
      .upsert(row, { onConflict: 'id' });

    if (error) {
      const db = readLocalDb();
      const idx = db.subscriptions.findIndex(
        (s) => s.id === userId || (row.mobile && s.mobile === row.mobile)
      );
      if (idx >= 0) {
        db.subscriptions[idx] = { ...db.subscriptions[idx], ...row, payment_id: paymentId, daysLeft: totalDaysLeft };
      } else {
        db.subscriptions.unshift({ ...row, payment_id: paymentId, daysLeft: totalDaysLeft });
      }
      writeLocalDb(db);
    }

    let emailSent = false;
    try {
      emailSent = await sendPaymentReceiptEmail({
        toEmail: row.email,
        fullName: row.client_name,
        cardId,
        planName,
        amount: row.amount,
        currencySymbol: row.currency_symbol,
        currencyCode: row.currency_code,
        paymentId,
        expiryDate: stackedExpiryDate,
      });
    } catch (mailErr) {
      console.error('[TAVRO MAIL ERROR]:', mailErr.message);
    }

    res.json({
      success: true,
      paymentId,
      expiryDate: stackedExpiryDate,
      daysLeft: totalDaysLeft,
      emailSent,
    });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};
