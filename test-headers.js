const axios = require('axios');

async function checkHeaders() {
  try {
    const res = await axios.get('https://xxitykqhqarzioifdmkg.supabase.co/rest/v1/', {
      headers: {
        'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inh4aXR5a3FocWFyemlvaWZkbWtnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcyMDE4MTgsImV4cCI6MjA5Mjc3NzgxOH0.KfnYau6HZ132yOEaQ1KH6rsYFzXg76N0NpcBGJjdT2w'
      }
    });
    console.log('Headers:', res.headers);
  } catch (err) {
    if (err.response) {
      console.log('Error Headers:', err.response.headers);
    } else {
      console.error('Error:', err.message);
    }
  }
}
checkHeaders();
