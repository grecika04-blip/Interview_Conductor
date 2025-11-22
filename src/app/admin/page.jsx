'use client';

import { useState } from 'react';

export default function AdminPage() {
  const [jobTitle, setJobTitle] = useState('');
  const [questions, setQuestions] = useState([{ questionText: '', wordLimit: 200, timeLimit: 60 }]);
  const [generatedLink, setGeneratedLink] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAddQuestion = () => {
    setQuestions([...questions, { questionText: '', wordLimit: 200, timeLimit: 60 }]);
  };

  const handleQuestionChange = (index, field, value) => {
    const newQuestions = [...questions];
    newQuestions[index][field] = value;
    setQuestions(newQuestions);
  };

  const handleRemoveQuestion = (index) => {
    const newQuestions = questions.filter((_, i) => i !== index);
    setQuestions(newQuestions);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setGeneratedLink('');

    try {
      const res = await fetch('/api/interview/create', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          jobTitle,
          questions,
        }),
      });

      if (!res.ok) {
        throw new Error('Failed to create interview');
      }

      const data = await res.json();
      const link = `${window.location.origin}/interview/${data._id}`;
      setGeneratedLink(link);
    } catch (error) {
      console.error(error);
      alert('Error creating interview');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen p-8 bg-gray-50">
      <div className="max-w-4xl mx-auto bg-white p-6 rounded-lg shadow-md">
        <h1 className="text-2xl font-bold mb-6">Create New Interview</h1>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">
              Job Title
            </label>
            <input
              type="text"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-md text-black"
              required
            />
          </div>

          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <label className="block text-sm font-medium text-gray-900">Questions</label>
              <button
                type="button"
                onClick={handleAddQuestion}
                className="text-sm text-blue-600 hover:text-blue-800"
              >
                + Add Question
              </button>
            </div>
            
            {questions.map((q, index) => (
              <div key={index} className="p-4 border border-gray-200 rounded-md bg-gray-50 relative">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  <div className="md:col-span-8">
                    <label className="block text-xs font-medium text-gray-800 mb-1">Question Text</label>
                    <input
                      type="text"
                      value={q.questionText}
                      onChange={(e) => handleQuestionChange(index, 'questionText', e.target.value)}
                      className="w-full p-2 border border-gray-300 rounded-md text-black"
                      required
                      placeholder="Enter question..."
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-gray-800 mb-1">Word Limit</label>
                    <input
                      type="number"
                      value={q.wordLimit}
                      onChange={(e) => handleQuestionChange(index, 'wordLimit', parseInt(e.target.value))}
                      className="w-full p-2 border border-gray-300 rounded-md text-black"
                      min="1"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-gray-800 mb-1">Time (sec)</label>
                    <input
                      type="number"
                      value={q.timeLimit}
                      onChange={(e) => handleQuestionChange(index, 'timeLimit', parseInt(e.target.value))}
                      className="w-full p-2 border border-gray-300 rounded-md text-black"
                      min="10"
                    />
                  </div>
                </div>
                {questions.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveQuestion(index)}
                    className="absolute top-2 right-2 text-red-500 hover:text-red-700"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:bg-blue-300"
          >
            {loading ? 'Creating...' : 'Create Interview'}
          </button>
        </form>

        {generatedLink && (
          <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-md">
            <p className="text-green-800 font-medium mb-2">Interview Created Successfully!</p>
            <p className="text-sm text-gray-800 mb-2">Share this link with candidates:</p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={generatedLink}
                className="flex-1 p-2 border border-gray-300 rounded-md bg-white text-sm text-black"
              />
              <button
                onClick={() => navigator.clipboard.writeText(generatedLink)}
                className="bg-gray-200 px-3 py-2 rounded-md text-sm hover:bg-gray-300 text-black"
              >
                Copy
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
