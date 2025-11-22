'use client';

import { useState } from 'react';

export default function Home() {
  const [companyName, setCompanyName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [jobDescription, setJobDescription] = useState('');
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
          companyName,
          jobTitle,
          jobDescription,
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
        <h1 className="text-3xl font-bold mb-8 text-center text-black">Automated Interview Conductor</h1>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-1">
                Company Name
              </label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md text-black"
                required
                placeholder="e.g. Tech Corp"
              />
            </div>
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
                placeholder="e.g. Senior Developer"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">
              Job Description
            </label>
            <textarea
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              className="w-full p-2 border border-gray-300 rounded-md text-black"
              rows="4"
              placeholder="Enter job description..."
            />
          </div>

          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <label className="block text-lg font-medium text-gray-900">Interview Questions</label>
              <button
                type="button"
                onClick={handleAddQuestion}
                className="text-sm bg-blue-50 text-blue-600 px-3 py-1 rounded hover:bg-blue-100 font-medium"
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
                    className="absolute top-2 right-2 text-red-500 hover:text-red-700 font-bold text-xl"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-center">
            <button
              type="submit"
              disabled={loading}
              className="bg-blue-600 text-white py-2 px-6 rounded-md hover:bg-blue-700 disabled:bg-blue-300 font-semibold shadow-sm"
            >
              {loading ? 'Creating Interview...' : 'Generate Interview Link'}
            </button>
          </div>
        </form>

        {generatedLink && (
          <div className="mt-8 p-6 bg-green-50 border border-green-200 rounded-lg">
            <h3 className="text-green-800 font-bold text-lg mb-2">Interview Created Successfully!</h3>
            <p className="text-gray-700 mb-4">Share this link with candidates to start the interview:</p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={generatedLink}
                className="flex-1 p-3 border border-gray-300 rounded-md bg-white text-black font-mono text-sm"
              />
              <button
                onClick={() => {
                  navigator.clipboard.writeText(generatedLink);
                  alert('Link copied to clipboard!');
                }}
                className="bg-green-600 text-white px-4 py-3 rounded-md hover:bg-green-700 font-medium"
              >
                Copy Link
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
