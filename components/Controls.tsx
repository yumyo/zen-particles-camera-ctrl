import React from 'react';
import { ShapeType } from '../types';
import { Palette, Hand, Activity, Camera, Maximize2 } from 'lucide-react';
import clsx from 'clsx';

interface ControlsProps {
  currentShape: ShapeType;
  onShapeChange: (s: ShapeType) => void;
  currentColor: string;
  onColorChange: (c: string) => void;
  isCameraActive: boolean;
  onToggleCamera: () => void;
  tension: number;
  connectionStatus: string;
}

export const Controls: React.FC<ControlsProps> = ({
  currentShape,
  onShapeChange,
  currentColor,
  onColorChange,
  isCameraActive,
  onToggleCamera,
  tension,
  connectionStatus
}) => {
  const shapes = Object.values(ShapeType);

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-6 z-10">
      {/* Top Bar */}
      <div className="flex justify-between items-start pointer-events-auto">
        <div className="bg-black/40 backdrop-blur-md p-4 rounded-xl border border-white/10 shadow-2xl">
          <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-500 mb-2">
            ZenParticles
          </h1>
          <div className="flex items-center gap-2 text-xs text-gray-400">
             <div className={clsx("w-2 h-2 rounded-full", isCameraActive ? "bg-green-500 animate-pulse" : "bg-red-500")} />
             {connectionStatus}
          </div>
        </div>
        
        <div className="bg-black/40 backdrop-blur-md p-4 rounded-xl border border-white/10 flex flex-col gap-4 w-64">
           <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-200 flex items-center gap-2">
                 <Camera size={16} /> Vision Control
              </span>
              <button 
                onClick={onToggleCamera}
                className={clsx(
                    "px-3 py-1 rounded-md text-xs font-bold transition-all",
                    isCameraActive 
                    ? "bg-red-500/20 text-red-400 border border-red-500/50 hover:bg-red-500/30" 
                    : "bg-blue-500/20 text-blue-400 border border-blue-500/50 hover:bg-blue-500/30"
                )}
              >
                {isCameraActive ? 'STOP' : 'START'}
              </button>
           </div>
           
           <div className="space-y-2">
             <div className="flex justify-between text-xs text-gray-400">
                <span className="flex items-center gap-1"><Hand size={12}/> Hand Tension</span>
                <span>{(tension * 100).toFixed(0)}%</span>
             </div>
             <div className="h-2 w-full bg-gray-800 rounded-full overflow-hidden">
                <div 
                   className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-300 ease-out"
                   style={{ width: `${tension * 100}%` }}
                />
             </div>
             <p className="text-[10px] text-gray-500 italic">
               Spread hands to expand. Close hands to contract.
             </p>
           </div>
        </div>
      </div>

      {/* Bottom Control Deck */}
      <div className="flex justify-center w-full pointer-events-auto">
         <div className="bg-black/60 backdrop-blur-lg border border-white/10 rounded-2xl p-2 flex items-center gap-4 shadow-2xl overflow-x-auto max-w-full">
            
            {/* Color Picker */}
            <div className="relative group p-2">
               <input 
                 type="color" 
                 value={currentColor}
                 onChange={(e) => onColorChange(e.target.value)}
                 className="w-10 h-10 rounded-full cursor-pointer bg-transparent border-none p-0 overflow-hidden absolute opacity-0 z-20"
               />
               <div 
                  className="w-10 h-10 rounded-full border-2 border-white/20 shadow-inner z-10 relative pointer-events-none"
                  style={{ backgroundColor: currentColor }}
               />
               <Palette className="absolute -top-8 left-1/2 -translate-x-1/2 text-white/0 group-hover:text-white/80 transition-all" size={16} />
            </div>

            <div className="w-px h-10 bg-white/10 mx-2" />

            {/* Shape Selectors */}
            <div className="flex items-center gap-2">
               {shapes.map((s) => (
                  <button
                    key={s}
                    onClick={() => onShapeChange(s)}
                    className={clsx(
                        "px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 border",
                        currentShape === s 
                        ? "bg-white/10 border-white/40 text-white shadow-[0_0_15px_rgba(255,255,255,0.1)] scale-105" 
                        : "bg-transparent border-transparent text-gray-400 hover:text-white hover:bg-white/5"
                    )}
                  >
                    {s}
                  </button>
               ))}
            </div>
         </div>
      </div>
    </div>
  );
};
