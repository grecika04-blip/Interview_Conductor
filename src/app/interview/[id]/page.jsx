'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Proctor from '@/components/Proctor';

export default function InterviewPage() {
  const params = useParams();
  const router = useRouter();
  const { id } = params;

  const [interview, setInterview] = useState(null);
  const [candidate, setCandidate] = useState({ name: '', email: '' });
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [violations, setViolations] = useState([]);
  const [status, setStatus] = useState('Pending');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [answers, setAnswers] = useState({});
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [showRules, setShowRules] = useState(false);
  const [permissionsGranted, setPermissionsGranted] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [checkingPermissions, setCheckingPermissions] = useState(false);

  // Refs for stable access in callbacks
  const interviewRef = useRef(null);
  const answersRef = useRef({});
  const candidateRef = useRef({ name: '', email: '' });
  const violationsRef = useRef([]);
  const submittingRef = useRef(false);

  useEffect(() => {
    interviewRef.current = interview;
    answersRef.current = answers;
    candidateRef.current = candidate;
    violationsRef.current = violations;
    submittingRef.current = submitting;
  }, [interview, answers, candidate, violations, submitting]);

  // Fetch Interview Data
  useEffect(() => {
    const fetchInterview = async () => {
      try {
        const res = await fetch(`/api/interview/${id}`);
        if (!res.ok) throw new Error('Interview not found');
        const data = await res.json();
        setInterview(data);
        // Initialize timer for first question
        if (data.questions && data.questions.length > 0) {
          setTimeLeft(data.questions[0].timeLimit || 60);
        }
      } catch (error) {
        console.error(error);
        alert('Failed to load interview');
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchInterview();
  }, [id]);

  const handleFinish = useCallback(async (finalStatus = 'Completed') => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    setStatus(finalStatus);

    const currentInterview = interviewRef.current;
    const currentAnswers = answersRef.current;
    const currentCandidate = candidateRef.current;
    const currentViolations = violationsRef.current;

    if (!currentInterview) return;

    try {
      const formattedAnswers = currentInterview.questions.map((q, idx) => ({
        question: q.questionText,
        answer: currentAnswers[idx] || ''
      }));

      await fetch('/api/candidate/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: currentCandidate.name,
          email: currentCandidate.email,
          interviewId: id,
          status: finalStatus,
          violations: currentViolations,
          answers: formattedAnswers,
        }),
      });
      
      alert(`Interview ${finalStatus}. Thank you.`);
    } catch (error) {
      console.error('Error submitting result:', error);
    }
  }, [id]);

  const handleViolation = useCallback((type) => {
    const newViolation = { type, timestamp: new Date() };
    setViolations((prev) => [...prev, newViolation]);
    
    if (type === 'Tab Switch / Window Hidden') {
      handleFinish('Terminated');
      return;
    }

    if (violationsRef.current.length + 1 > 5) {
      handleFinish('Terminated');
    }
  }, [handleFinish]);



  // Timer Logic
  useEffect(() => {
    if (!isLoggedIn || status !== 'Pending' || !interview) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleTimeUp();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isLoggedIn, status, currentQuestionIndex, interview]);

  const handleTimeUp = () => {
    alert('Time up! Moving to next question.');
    handleNextQuestion();
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < interview.questions.length - 1) {
      const nextIndex = currentQuestionIndex + 1;
      setCurrentQuestionIndex(nextIndex);
      setTimeLeft(interview.questions[nextIndex].timeLimit || 60);
    } else {
      handleFinish('Completed');
    }
  };

  const handleAnswerChange = (e) => {
    const text = e.target.value;
    const wordLimit = interview.questions[currentQuestionIndex].wordLimit || 200;
    const words = text.trim().split(/\s+/);
    
    if (words.length <= wordLimit || text.length < (answers[currentQuestionIndex] || '').length) {
      setAnswers(prev => ({ ...prev, [currentQuestionIndex]: text }));
    }
  };

  const handleLogin = (e) => {
    e.preventDefault();
    if (candidate.name && candidate.email) {
      setShowRules(true);
      checkPermissions();
    }
  };

  const checkPermissions = async () => {
    setCheckingPermissions(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      setPermissionsGranted(true);
      // Stop the stream immediately, we just wanted to check permissions
      stream.getTracks().forEach(track => track.stop());
    } catch (err) {
      console.error('Permission denied:', err);
      setPermissionsGranted(false);
      alert('Camera and Microphone access is required to proceed.');
    } finally {
      setCheckingPermissions(false);
    }
  };

  const startInterview = () => {
    if (permissionsGranted && termsAccepted) {
      setIsLoggedIn(true);
      setShowRules(false);
    }
  };

  if (loading) return <div className="p-8">Loading...</div>;
  if (!interview) return <div className="p-8">Interview not found</div>;

  if (!isLoggedIn && !showRules) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="bg-white p-8 rounded-lg shadow-md w-96">
          <h1 className="text-2xl font-bold mb-6 text-black">Welcome to {interview.jobTitle} Interview</h1>
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-900">Name</label>
              <input
                type="text"
                required
                className="w-full p-2 border rounded mt-1 text-black"
                value={candidate.name}
                onChange={(e) => setCandidate({ ...candidate, name: e.target.value })}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-900">Email</label>
              <input
                type="email"
                required
                className="w-full p-2 border rounded mt-1 text-black"
                value={candidate.email}
                onChange={(e) => setCandidate({ ...candidate, email: e.target.value })}
              />
            </div>
            <button type="submit" className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700">
              Next
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (showRules) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="bg-white p-8 rounded-lg shadow-md max-w-2xl w-full">
          <h1 className="text-2xl font-bold mb-6 text-black">Interview Rules & Permissions</h1>
          
          <div className="mb-6 space-y-4 text-gray-800">
            <h3 className="font-semibold text-lg">Please read carefully:</h3>
            <ul className="list-disc pl-5 space-y-2">
              <li>You must keep your camera and microphone on at all times.</li>
              <li>Do not switch tabs or minimize the browser window. Doing so will result in immediate termination.</li>
              <li>Ensure you are in a well-lit room and your face is clearly visible.</li>
              <li>No other person should be present in the room.</li>
              <li>Use of mobile phones or other devices is prohibited.</li>
            </ul>
          </div>

          <div className="mb-6 p-4 bg-gray-100 rounded-md">
            <h3 className="font-semibold mb-2 text-black">System Check</h3>
            <div className="flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${permissionsGranted ? 'bg-green-500' : 'bg-red-500'}`}></div>
              <span className="text-gray-800">
                {checkingPermissions ? 'Checking Camera & Mic...' : 
                 permissionsGranted ? 'Camera & Microphone Connected' : 'Camera/Mic Access Denied'}
              </span>
            </div>
            {!permissionsGranted && !checkingPermissions && (
              <button 
                onClick={checkPermissions}
                className="mt-2 text-sm text-blue-600 hover:underline"
              >
                Retry Permissions
              </button>
            )}
          </div>

          <div className="mb-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input 
                type="checkbox" 
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500"
              />
              <span className="text-gray-800">I accept the terms and conditions and agree to be proctored.</span>
            </label>
          </div>

          <button 
            onClick={startInterview}
            disabled={!permissionsGranted || !termsAccepted}
            className="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed font-semibold"
          >
            Start Interview
          </button>
        </div>
      </div>
    );
  }

  if (status !== 'Pending') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="bg-white p-8 rounded-lg shadow-md text-center">
          <h1 className="text-2xl font-bold mb-4 text-black">Interview {status}</h1>
          {status === 'Terminated' ? (
            <div className="text-red-600">
              <p className="text-xl font-bold mb-2">Cheating Detected</p>
              <p>You are failed in the interview.</p>
            </div>
          ) : (
            <p className="text-black">Your responses have been recorded.</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-8 bg-gray-50 relative">
      <div className="max-w-3xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-black">{interview.jobTitle} Interview</h1>
          <div className="text-red-600 font-semibold">
            Violations: {violations.length}
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md mb-8">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-black">Question {currentQuestionIndex + 1} of {interview.questions.length}</h2>
            <div className={`text-lg font-bold ${timeLeft < 10 ? 'text-red-600' : 'text-gray-900'}`}>
              Time Left: {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
            </div>
          </div>
          
          <div className="mb-6">
            <p className="text-lg font-medium mb-3 text-black">{interview.questions[currentQuestionIndex].questionText}</p>
            <div className="relative">
              <textarea
                className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent text-black"
                rows="6"
                placeholder="Type your answer here..."
                value={answers[currentQuestionIndex] || ''}
                onChange={handleAnswerChange}
                disabled={status !== 'Pending'}
              />
              <div className="absolute bottom-2 right-2 text-xs text-gray-800">
                Word Limit: {interview.questions[currentQuestionIndex].wordLimit || 200}
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            {currentQuestionIndex < interview.questions.length - 1 ? (
              <button
                onClick={handleNextQuestion}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
              >
                Next
              </button>
            ) : (
              <button
                onClick={() => handleFinish('Completed')}
                className="px-6 py-2 bg-green-600 text-white rounded hover:bg-green-700 font-semibold"
              >
                Submit Interview
              </button>
            )}
          </div>
        </div>

        {/* Removed old submit button from here */}
      </div>

      <Proctor onViolation={handleViolation} />
    </div>
  );
}
