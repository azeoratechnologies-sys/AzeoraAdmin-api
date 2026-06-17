const { Client } = require('pg');

async function run() { 
  const client = new Client({
    connectionString: 'postgresql://postgres:Pranaecpl@5@db.xxitykqhqarzioifdmkg.supabase.co:5432/postgres'
  });
  await client.connect();
  
  try {
    const sql = `
      CREATE TABLE IF NOT EXISTS public.support_settings (
          id INT PRIMARY KEY DEFAULT 1,
          whatsapp_no TEXT,
          email TEXT,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      -- Seed initial data
      INSERT INTO public.support_settings (id, whatsapp_no, email)
      VALUES (1, '9030121486', 'azeoratechnologies@gmail.com')
      ON CONFLICT (id) DO UPDATE SET
        whatsapp_no = EXCLUDED.whatsapp_no,
        email = EXCLUDED.email;

      ALTER TABLE public.support_settings DISABLE ROW LEVEL SECURITY;
      GRANT ALL ON public.support_settings TO postgres, anon, authenticated, service_role;
    `;
    
    await client.query(sql);
    console.log('Support settings table created and seeded successfully');
  } catch (err) {
    console.error('Error executing SQL script:', err.message);
  } finally {
    await client.end();
  }
} 
run();
