import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

export const handler = async (event) => {
  if (event.httpMethod !== 'GET') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  }

  try {
    const pollId = event.queryStringParameters?.id;

    if (!pollId) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'Poll ID is required' }),
      };
    }

    const { data: poll, error: pollError } = await supabase
      .from('polls')
      .select('*')
      .eq('id', pollId)
      .single();

    if (pollError || !poll) {
      return {
        statusCode: 404,
        body: JSON.stringify({ error: 'Poll not found' }),
      };
    }

    const { data: options, error: optionsError } = await supabase
      .from('options')
      .select('*')
      .eq('poll_id', pollId)
      .order('created_at', { ascending: true });

    if (optionsError) throw optionsError;

    return {
      statusCode: 200,
      body: JSON.stringify({
        poll,
        options: options || [],
      }),
    };
  } catch (error) {
    console.error('Error fetching poll:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Failed to fetch poll' }),
    };
  }
};
