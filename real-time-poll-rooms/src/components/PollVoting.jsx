import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { supabase, isConfigured } from '../services/supabase';

export default function PollVoting() {
  const { id } = useParams();
  const [poll, setPoll] = useState(null);
  const [options, setOptions] = useState([]);
  const [selectedOption, setSelectedOption] = useState(null);
  const [hasVoted, setHasVoted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [voting, setVoting] = useState(false);
  const [error, setError] = useState('');
  const [shareLink, setShareLink] = useState('');
  const [copied, setCopied] = useState(false);

  if (!isConfigured) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center px-4">
        <div className="bg-white rounded-lg shadow-xl p-8 max-w-md w-full text-center">
          <div className="text-6xl mb-4">⚙️</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Setup Required</h2>
          <p className="text-gray-600 mb-4">
            Supabase environment variables are not configured.
          </p>
          <a
            href="/"
            className="inline-block bg-indigo-600 text-white py-2 px-6 rounded-lg hover:bg-indigo-700 transition"
          >
            Go to Home
          </a>
        </div>
      </div>
    );
  }

  useEffect(() => {
    fetchPoll();
    checkIfVoted();
    subscribeToVotes();
  }, [id]);

  const fetchPoll = async () => {
    try {
      setLoading(true);
      setError('');

      // Fetch poll
      const { data: pollData, error: pollError } = await supabase
        .from('polls')
        .select('*')
        .eq('id', id)
        .single();

      if (pollError || !pollData) {
        setError('Poll not found');
        setLoading(false);
        return;
      }

      setPoll(pollData);

      // Fetch options
      const { data: optionsData, error: optionsError } = await supabase
        .from('options')
        .select('*')
        .eq('poll_id', id)
        .order('created_at', { ascending: true });

      if (optionsError) throw optionsError;

      setOptions(optionsData || []);
      setShareLink(window.location.href);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching poll:', err);
      setError('Failed to load poll');
      setLoading(false);
    }
  };

  const checkIfVoted = () => {
    const votedPolls = JSON.parse(localStorage.getItem('votedPolls') || '{}');
    if (votedPolls[id]) {
      setHasVoted(true);
    }
  };

  const markAsVoted = () => {
    const votedPolls = JSON.parse(localStorage.getItem('votedPolls') || '{}');
    votedPolls[id] = true;
    localStorage.setItem('votedPolls', JSON.stringify(votedPolls));
    setHasVoted(true);
  };

  const subscribeToVotes = () => {
    const channel = supabase
      .channel(`poll-${id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'options',
          filter: `poll_id=eq.${id}`,
        },
        (payload) => {
          setOptions((currentOptions) =>
            currentOptions.map((opt) =>
              opt.id === payload.new.id ? payload.new : opt
            )
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const handleVote = async () => {
    if (!selectedOption || hasVoted) return;

    setVoting(true);
    setError('');

    try {
      // Record the vote
      const { error: voteError } = await supabase
        .from('votes')
        .insert([{
          poll_id: id,
          option_id: selectedOption,
          ip_address: 'client', // IP will be captured server-side in production
        }]);

      if (voteError) {
        // Check if it's a duplicate vote error
        if (voteError.message.includes('duplicate') || voteError.code === '23505') {
          setError('You have already voted on this poll');
          markAsVoted();
          return;
        }
        throw voteError;
      }

      // Increment vote count using RPC function
      const { error: updateError } = await supabase
        .rpc('increment_vote_count', { option_id: selectedOption });

      if (updateError) throw updateError;

      markAsVoted();
    } catch (err) {
      console.error('Error voting:', err);
      setError('Failed to record vote. Please try again.');
    } finally {
      setVoting(false);
    }
  };

  const copyShareLink = () => {
    navigator.clipboard.writeText(shareLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getTotalVotes = () => {
    return options.reduce((sum, opt) => sum + (opt.vote_count || 0), 0);
  };

  const getPercentage = (voteCount) => {
    const total = getTotalVotes();
    if (total === 0) return 0;
    return Math.round((voteCount / total) * 100);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading poll...</p>
        </div>
      </div>
    );
  }

  if (error && !poll) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center px-4">
        <div className="bg-white rounded-lg shadow-xl p-8 max-w-md w-full text-center">
          <div className="text-red-500 text-5xl mb-4">⚠️</div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Poll Not Found</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <a
            href="/"
            className="inline-block bg-indigo-600 text-white py-2 px-6 rounded-lg hover:bg-indigo-700 transition"
          >
            Create New Poll
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-lg shadow-xl p-8">
          <div className="mb-6">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">
              {poll?.question}
            </h1>
            <div className="flex gap-2">
              <input
                type="text"
                value={shareLink}
                readOnly
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-sm"
              />
              <button
                onClick={copyShareLink}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition text-sm font-medium"
              >
                {copied ? 'Copied!' : 'Copy Link'}
              </button>
            </div>
          </div>

          {!hasVoted ? (
            <div>
              <div className="space-y-3 mb-6">
                {options.map((option) => (
                  <label
                    key={option.id}
                    className={`block p-4 border-2 rounded-lg cursor-pointer transition ${
                      selectedOption === option.id
                        ? 'border-indigo-600 bg-indigo-50'
                        : 'border-gray-300 hover:border-indigo-400'
                    }`}
                  >
                    <div className="flex items-center">
                      <input
                        type="radio"
                        name="poll-option"
                        value={option.id}
                        checked={selectedOption === option.id}
                        onChange={() => setSelectedOption(option.id)}
                        className="h-4 w-4 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span className="ml-3 text-gray-900 font-medium">
                        {option.text}
                      </span>
                    </div>
                  </label>
                ))}
              </div>

              {error && (
                <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
                  {error}
                </div>
              )}

              <button
                onClick={handleVote}
                disabled={!selectedOption || voting}
                className="w-full bg-indigo-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {voting ? 'Submitting...' : 'Submit Vote'}
              </button>
            </div>
          ) : (
            <div>
              <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg text-green-700 text-center">
                ✓ You have voted! Results update in real-time.
              </div>

              <div className="space-y-4">
                {options.map((option) => {
                  const percentage = getPercentage(option.vote_count || 0);
                  return (
                    <div key={option.id} className="border border-gray-200 rounded-lg p-4">
                      <div className="flex justify-between items-center mb-2">
                        <span className="font-medium text-gray-900">{option.text}</span>
                        <span className="text-sm text-gray-600">
                          {option.vote_count || 0} votes ({percentage}%)
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                        <div
                          className="bg-indigo-600 h-3 rounded-full transition-all duration-500 ease-out"
                          style={{ width: `${percentage}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 text-center text-gray-600">
                Total votes: {getTotalVotes()}
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 text-center">
          <a
            href="/"
            className="text-indigo-600 hover:text-indigo-700 font-medium"
          >
            ← Create New Poll
          </a>
        </div>
      </div>
    </div>
  );
}
