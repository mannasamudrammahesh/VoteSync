import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase, isConfigured } from '../services/supabase';

export default function CreatePoll() {
  const navigate = useNavigate();
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isConfigured) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-lg shadow-xl p-8">
            <div className="text-center">
              <div className="text-6xl mb-4">⚙️</div>
              <h1 className="text-3xl font-bold text-gray-900 mb-4">
                Setup Required
              </h1>
              <p className="text-gray-600 mb-6">
                Please configure your Supabase environment variables to use this application.
              </p>
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6 text-left">
                <h3 className="font-semibold text-gray-900 mb-2">Quick Setup:</h3>
                <ol className="list-decimal list-inside space-y-2 text-sm text-gray-700">
                  <li>Create a <code className="bg-gray-100 px-2 py-1 rounded">.env</code> file in the project root</li>
                  <li>Add your Supabase credentials:
                    <pre className="bg-gray-800 text-green-400 p-3 rounded mt-2 text-xs overflow-x-auto">
{`VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_anon_key`}
                    </pre>
                  </li>
                  <li>Restart the dev server</li>
                </ol>
              </div>
              <div className="text-left space-y-3 text-sm text-gray-600">
                <p>📚 <strong>Need help?</strong> Check these files:</p>
                <ul className="list-disc list-inside ml-4 space-y-1">
                  <li><code>START_HERE.md</code> - Quick start guide</li>
                  <li><code>QUICKSTART.md</code> - 5-minute setup</li>
                  <li><code>SETUP_CHECKLIST.md</code> - Step-by-step guide</li>
                  <li><code>README.md</code> - Complete documentation</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleAddOption = () => {
    setOptions([...options, '']);
  };

  const handleRemoveOption = (index) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index));
    }
  };

  const handleOptionChange = (index, value) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
  };

  const validateForm = () => {
    if (!question.trim()) {
      setError('Question cannot be empty');
      return false;
    }

    const filledOptions = options.filter(opt => opt.trim());
    if (filledOptions.length < 2) {
      setError('At least 2 options are required');
      return false;
    }

    // Check for duplicates
    const uniqueOptions = new Set(filledOptions.map(opt => opt.trim().toLowerCase()));
    if (uniqueOptions.size !== filledOptions.length) {
      setError('Options must be unique');
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const filledOptions = options.filter(opt => opt.trim());

      // Create poll in Supabase
      const { data: poll, error: pollError } = await supabase
        .from('polls')
        .insert([{ question: question.trim() }])
        .select()
        .single();

      if (pollError) throw pollError;

      // Create options
      const optionsData = filledOptions.map(text => ({
        poll_id: poll.id,
        text: text.trim(),
        vote_count: 0,
      }));

      const { error: optionsError } = await supabase
        .from('options')
        .insert(optionsData);

      if (optionsError) throw optionsError;

      // Navigate to poll page
      navigate(`/poll/${poll.id}`);
    } catch (err) {
      console.error('Error creating poll:', err);
      setError('Failed to create poll. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Real-Time Poll Rooms
          </h1>
          <p className="text-gray-600">
            Create a poll and share it with anyone
          </p>
        </div>

        <div className="bg-white rounded-lg shadow-xl p-8">
          <form onSubmit={handleSubmit}>
            <div className="mb-6">
              <label htmlFor="question" className="block text-sm font-medium text-gray-700 mb-2">
                Poll Question
              </label>
              <input
                type="text"
                id="question"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                placeholder="What's your question?"
                disabled={loading}
              />
            </div>

            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Options (minimum 2)
              </label>
              {options.map((option, index) => (
                <div key={index} className="flex gap-2 mb-3">
                  <input
                    type="text"
                    value={option}
                    onChange={(e) => handleOptionChange(index, e.target.value)}
                    className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition"
                    placeholder={`Option ${index + 1}`}
                    disabled={loading}
                  />
                  {options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveOption(index)}
                      className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition"
                      disabled={loading}
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={handleAddOption}
                className="w-full py-2 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-indigo-500 hover:text-indigo-500 transition"
                disabled={loading}
              >
                + Add Option
              </button>
            </div>

            {error && (
              <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 text-white py-3 px-6 rounded-lg font-medium hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Creating Poll...' : 'Create Poll'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
