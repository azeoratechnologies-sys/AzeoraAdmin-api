const supabase = require('../config/supabase');

const ALL_PERMISSIONS = ['dashboard', 'subscriptions', 'crm', 'plans', 'coupons', 'reports', 'locations'];

exports.getUsers = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('admin_users')
      .select('user_id, email, full_name, role, permissions, is_active, created_at')
      .order('created_at', { ascending: true });

    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.createUser = async (req, res) => {
  try {
    const { email, fullName, password, role, permissions } = req.body;

    if (!email || !fullName || !password) {
      return res.status(400).json({ message: 'Email, full name, and password are required' });
    }

    const { data, error } = await supabase
      .from('admin_users')
      .insert([{
        email: email.trim().toLowerCase(),
        full_name: fullName,
        password_hash: password,
        role: role || 'user',
        permissions: permissions || ['subscriptions', 'crm'],
        is_active: true
      }])
      .select('user_id, email, full_name, role, permissions, is_active')
      .single();

    if (error) {
      if (error.code === '23505') return res.status(409).json({ message: 'A user with this email already exists' });
      throw error;
    }

    res.status(201).json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.updateUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { fullName, password, role, permissions, isActive } = req.body;

    const updates = {};
    if (fullName !== undefined) updates.full_name = fullName;
    if (password) updates.password_hash = password;
    if (role !== undefined) updates.role = role;
    if (permissions !== undefined) updates.permissions = permissions;
    if (isActive !== undefined) updates.is_active = isActive;

    const { data, error } = await supabase
      .from('admin_users')
      .update(updates)
      .eq('user_id', id)
      .select('user_id, email, full_name, role, permissions, is_active')
      .single();

    if (error) throw error;
    res.json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase
      .from('admin_users')
      .update({ is_active: false })
      .eq('user_id', id);

    if (error) throw error;
    res.json({ message: 'User deactivated successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getAllPermissions = async (req, res) => {
  res.json(ALL_PERMISSIONS);
};
