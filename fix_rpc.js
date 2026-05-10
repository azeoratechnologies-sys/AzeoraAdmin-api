const { Client } = require('pg');
async function run() { 
  const client = new Client({
    connectionString: 'postgresql://postgres:Pranaecpl@5@db.xxitykqhqarzioifdmkg.supabase.co:5432/postgres'
  });
  await client.connect();
  
  try {
    const sql = `
    CREATE OR REPLACE FUNCTION renew_subscription(
        p_client_id INT,
        p_plan_id INT,
        p_coupon_id INT DEFAULT NULL,
        p_payment_mode TEXT DEFAULT 'UPI',
        p_transaction_ref TEXT DEFAULT NULL
    ) RETURNS TIMESTAMP AS $$
    DECLARE
      v_plan   RECORD;
      v_current_exp TIMESTAMP;
      v_new_exp TIMESTAMP;
    BEGIN
      SELECT * INTO v_plan FROM subscription_plans WHERE plan_id = p_plan_id;
      IF NOT FOUND THEN RAISE EXCEPTION 'Plan not found'; END IF;

      SELECT COALESCE(MAX(expiry_date), NOW()) INTO v_current_exp FROM client_subscriptions
        WHERE client_id = p_client_id;
        
      IF v_current_exp < NOW() THEN v_current_exp := NOW(); END IF;
      v_new_exp := v_current_exp + (v_plan.duration_days || ' days')::INTERVAL;

      -- Use INSERT ... ON CONFLICT to handle legacy clients
      INSERT INTO client_subscriptions (client_id, plan_id, expiry_date, is_active, is_trial, coupon_id)
      VALUES (p_client_id, p_plan_id, v_new_exp, TRUE, FALSE, p_coupon_id)
      ON CONFLICT (client_id) DO UPDATE 
      SET plan_id = EXCLUDED.plan_id, 
          expiry_date = EXCLUDED.expiry_date, 
          is_active = TRUE, 
          is_trial = FALSE, 
          coupon_id = EXCLUDED.coupon_id;

      INSERT INTO payments (client_id, plan_id, amount, payment_mode, transaction_ref, payment_status)
      VALUES (p_client_id, p_plan_id, v_plan.price, p_payment_mode, p_transaction_ref, 'SUCCESS');

      RETURN v_new_exp;
    END;
    $$ LANGUAGE plpgsql;
    `;
    await client.query(sql);
    console.log('renew_subscription RPC updated successfully');
  } catch (err) {
    console.error('Error updating RPC:', err.message);
  } finally {
    await client.end();
  }
} 
run();
