
import React, { useState, useEffect } from 'react';

interface LoaderProps {
  steps: string[];
}

const Loader: React.FC<LoaderProps> = ({ steps }) => {
  const allSteps = [...steps, "Finalizing..."];
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  useEffect(() => {
    if (allSteps.length === 0) return;
    const interval = setInterval(() => {
      setCurrentStepIndex(prev => (prev < allSteps.length - 1 ? prev + 1 : prev));
    }, 1800); // Change step every 1.8 seconds

    return () => clearInterval(interval);
  }, [allSteps.length]);


  return (
    <div className="absolute inset-0 bg-gray-900 bg-opacity-80 flex flex-col items-center justify-center z-50 rounded-lg p-4 text-center backdrop-blur-sm">
      <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-blue-500 mb-6"></div>
      <h2 className="text-white text-xl font-bold mb-4">Applying Skin Retouch...</h2>
      <div className="w-full max-w-xs">
        <ul className="space-y-2 text-left">
          {allSteps.map((step, index) => (
            <li 
              key={index} 
              className={`flex items-center gap-3 transition-opacity duration-500 ${index <= currentStepIndex ? 'opacity-100' : 'opacity-40'}`}
            >
              <div className="w-5 h-5 flex-shrink-0 flex items-center justify-center">
                {index < currentStepIndex ? (
                  <svg className="w-5 h-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                ) : index === currentStepIndex ? (
                  <div className="w-3 h-3 rounded-full bg-blue-400 animate-pulse"></div>
                ) : (
                  <div className="w-3 h-3 rounded-full bg-gray-500"></div>
                )}
              </div>
              <span className="text-gray-300">{step}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};

export default Loader;
