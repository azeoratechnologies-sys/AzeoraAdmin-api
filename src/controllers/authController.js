const supabase = require('../config/supabase');

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const { data: user, error } = await supabase
      .from('admin_users')
      .select('*')
      .ilike('email', email.trim())
      .eq('password_hash', password.trim())
      .single();

    if (error) {
      console.error('Database Error:', error);
      return res.status(500).json({ message: 'Database error: ' + error.message });
    }

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    if (user.is_active === false) {
      return res.status(403).json({ message: 'Your account has been deactivated. Contact the admin.' });
    }

    res.json({
      email: user.email,
      fullName: user.full_name,
      role: user.role,
      permissions: user.permissions || ['subscriptions', 'crm']
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
