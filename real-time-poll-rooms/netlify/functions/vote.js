import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

export const handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method not allowed' }),
    };
  }

  try {
    const { pollId, optionId } = JSON.parse(event.body);

    const ipAddress = event.headers['x-nf-client-connection-ip'] || 
                     event.headers['client-ip'] || 
                     event.headers['x-forwarded-for']?.split(',')[0] || 
                     'unknown';

    if (!pollId || !optionId) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'Poll ID and Option ID are required' }),
      };
    }

    const { data: existingVote } = await supabase
      .from('votes')
      .select('id')
      .eq('poll_id', pollId)
      .eq('ip_address', ipAddress)
      .single();

    if (existingVote) {
      return {
        statusCode: 403,
        body: JSON.stringify({ 
          error: 'You have already voted on this poll',
          reason: 'ip_duplicate'
        }),
      };
    }

    const { data: option, error: optionError } = await supabase
      .from('options')
      .select('id, poll_id')
      .eq('id', optionId)
      .eq('poll_id', pollId)
      .single();

    if (optionError || !option) {
      return {
        statusCode: 404,
        body: JSON.stringify({ error: 'Invalid poll or option' }),
      };
    }

    const { error: voteError } = await supabase
      .from('votes')
      .insert([{
        poll_id: pollId,
        option_id: optionId,
        ip_address: ipAddress,
      }]);

    if (voteError) throw voteError;

    const { error: updateError } = await supabase
      .rpc('increment_vote_count', { option_id: optionId });

    if (updateError) throw updateError;

    return {
      statusCode: 200,
      body: JSON.stringify({ success: true }),
    };
  } catch (error) {
    console.error('Error recording vote:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Failed to record vote' }),
    };
  }
};
