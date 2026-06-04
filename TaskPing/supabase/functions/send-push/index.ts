import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const API_SECRET = Deno.env.get('PUSH_API_SECRET')!;

serve(async (req) => {
  // Simple API key auth
  const authHeader = req.headers.get('x-api-key');
  if (authHeader !== API_SECRET) {
    return new Response('Unauthorized', { status: 401 });
  }

  const { title, body, data } = await req.json();

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
  const { data: tokens } = await supabase.from('push_tokens').select('token');

  if (!tokens || tokens.length === 0) {
    return new Response(JSON.stringify({ error: 'No tokens found' }), { status: 404 });
  }

  // Build Expo push messages
  const messages = tokens.map(({ token }) => ({
    to: token,
    title,
    body,
    data: data ?? {},
    sound: 'default',
  }));

  // Send to Expo Push API
  const expoRes = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(messages),
  });

  const result = await expoRes.json();
  return new Response(JSON.stringify(result), {
    headers: { 'Content-Type': 'application/json' },
  });
});