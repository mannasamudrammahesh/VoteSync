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
    const { question, options } = JSON.parse(event.body);

    if (!question || !question.trim()) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'Question is required' }),
      };
    }

    if (!options || !Array.isArray(options) || options.length < 2) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'At least 2 options are required' }),
      };
    }

    const uniqueOptions = new Set(options.map(opt => opt.trim().toLowerCase()));
    if (uniqueOptions.size !== options.length) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'Options must be unique' }),
      };
    }

    const { data: poll, error: pollError } = await supabase
      .from('polls')
      .insert([{ question: question.trim() }])
      .select()
      .single();

    if (pollError) throw pollError;

    const optionsData = options.map(text => ({
      poll_id: poll.id,
      text: text.trim(),
      vote_count: 0,
    }));

    const { error: optionsError } = await supabase
      .from('options')
      .insert(optionsData);

    if (optionsError) throw optionsError;

    return {
      statusCode: 200,
      body: JSON.stringify({ pollId: poll.id }),
    };
  } catch (error) {
    console.error('Error creating poll:', error);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Failed to create poll' }),
    };
  }
};
