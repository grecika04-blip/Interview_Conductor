'use client';

import { useEffect, useRef, useState } from 'react';
import * as cocoSsd from '@tensorflow-models/coco-ssd';
import '@tensorflow/tfjs';

export default function Proctor({ onViolation, onTerminate }) {
  const videoRef = useRef(null);
  const [model, setModel] = useState(null);
  const [isMonitoring, setIsMonitoring] = useState(false);

  // Load COCO-SSD model
  useEffect(() => {
    const loadModel = async () => {
      try {
        const loadedModel = await cocoSsd.load();
        setModel(loadedModel);
        console.log('Proctor AI Model Loaded');
      } catch (err) {
        console.error('Failed to load AI model', err);
      }
    };
    loadModel();
  }, []);

  // Start Video Stream
  useEffect(() => {
    const startVideo = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.error('Error accessing webcam:', err);
        onViolation('Webcam Access Denied');
      }
    };
    startVideo();
  }, [onViolation]);

  // Visibility API (Tab Switching)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        onViolation('Tab Switch / Window Hidden');
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [onViolation]);

  // AI Detection Loop
  useEffect(() => {
    let intervalId;

    if (model && videoRef.current && isMonitoring) {
      intervalId = setInterval(async () => {
        try {
          if (videoRef.current.readyState === 4) {
            const predictions = await model.detect(videoRef.current);
            
            const personPredictions = predictions.filter(p => p.class === 'person');
            const cellPhonePredictions = predictions.filter(p => p.class === 'cell phone');

            if (personPredictions.length === 0) {
              onViolation('No Person Detected');
            } else if (personPredictions.length > 1) {
              onViolation('Multiple Persons Detected');
            }

            if (cellPhonePredictions.length > 0) {
              onViolation('Cell Phone Detected');
            }
          }
        } catch (err) {
          console.error('Detection error:', err);
        }
      }, 1000); // Check every second
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [model, isMonitoring, onViolation]);

  // Start monitoring when component mounts (or controlled by parent)
  useEffect(() => {
    setIsMonitoring(true);
    return () => setIsMonitoring(false);
  }, []);

  return (
    <div className="fixed bottom-4 right-4 w-48 h-36 bg-black rounded-lg overflow-hidden shadow-lg border-2 border-gray-800">
      <video
        ref={videoRef}
        autoPlay
        muted
        className="w-full h-full object-cover"
      />
      <div className="absolute top-0 left-0 bg-red-600 text-white text-xs px-2 py-1">
        AI Proctor Active
      </div>
    </div>
  );
}
