import React, { useEffect, useRef, useState, useCallback } from 'react';
import { ParticleSystem } from './components/ParticleSystem';
import { Controls } from './components/Controls';
import { ShapeType } from './types';
import { GeminiLiveService } from './services/geminiLiveService';

const App: React.FC = () => {
  const [shape, setShape] = useState<ShapeType>(ShapeType.HEART);
  const [color, setColor] = useState<string>('#ff3366');
  const [tension, setTension] = useState<number>(0.1);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [status, setStatus] = useState<string>('Ready');
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const geminiServiceRef = useRef<GeminiLiveService | null>(null);

  // Initialize Video Element (Hidden)
  useEffect(() => {
    const video = document.createElement('video');
    video.autoplay = true;
    video.muted = true;
    video.playsInline = true;
    video.style.display = 'none';
    document.body.appendChild(video);
    // @ts-ignore
    videoRef.current = video;
    return () => {
        if(video.parentNode) video.parentNode.removeChild(video);
    };
  }, []);

  const handleTensionUpdate = useCallback((newTension: number) => {
    // Smooth the tension input slightly if needed, but the model usually gives discrete updates
    // We clamp it just in case
    const clamped = Math.max(0, Math.min(1, newTension));
    setTension(clamped);
  }, []);

  const handleStatusChange = useCallback((connected: boolean, error?: string) => {
    if (error) {
      setStatus(`Error: ${error}`);
      setIsCameraActive(false);
    } else {
      setStatus(connected ? 'Live Vision Active' : 'Disconnected');
    }
  }, []);

  const toggleCamera = async () => {
    if (isCameraActive) {
      // Stop
      if (geminiServiceRef.current) {
        await geminiServiceRef.current.disconnect();
      }
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
        videoRef.current.srcObject = null;
      }
      setIsCameraActive(false);
      setTension(0.1); // Reset
    } else {
      // Start
      try {
        setStatus('Requesting Camera...');
        const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        setStatus('Connecting to Gemini...');
        if (!process.env.API_KEY) {
           throw new Error("API Key missing");
        }
        
        const service = new GeminiLiveService(
            process.env.API_KEY, 
            handleTensionUpdate, 
            handleStatusChange
        );
        geminiServiceRef.current = service;
        
        await service.connect();
        
        if (videoRef.current) {
           await service.startVideoStreaming(videoRef.current);
        }
        
        setIsCameraActive(true);
      } catch (err: any) {
        console.error(err);
        setStatus(`Start Failed: ${err.message}`);
        setIsCameraActive(false);
      }
    }
  };

  return (
    <div className="relative w-full h-full bg-black overflow-hidden font-sans">
      <ParticleSystem 
        shape={shape} 
        color={color} 
        tension={tension} 
      />
      
      <Controls 
        currentShape={shape}
        onShapeChange={setShape}
        currentColor={color}
        onColorChange={setColor}
        isCameraActive={isCameraActive}
        onToggleCamera={toggleCamera}
        tension={tension}
        connectionStatus={status}
      />
      
      {/* Fallback for no API Key */}
      {!process.env.API_KEY && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-red-900/80 p-8 rounded-xl text-white text-center z-50 backdrop-blur-xl border border-red-500">
           <h2 className="text-2xl font-bold mb-2">Missing API Key</h2>
           <p>Please provide a valid Google Gemini API Key in the environment.</p>
        </div>
      )}
    </div>
  );
};

export default App;
