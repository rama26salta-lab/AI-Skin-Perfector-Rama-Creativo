import React, { useState, useRef, useCallback, MouseEvent, TouchEvent } from 'react';

interface ComparisonSliderProps {
  before: string;
  after: string;
}

const ComparisonSlider: React.FC<ComparisonSliderProps> = ({ before, after }) => {
  const [sliderPosition, setSliderPosition] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  const handleMove = useCallback((clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
    const percent = (x / rect.width) * 100;
    setSliderPosition(percent);
  }, []);
  
  const startDragging = (e: MouseEvent | TouchEvent) => {
    e.preventDefault();
    isDragging.current = true;
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    handleMove(clientX);
  };

  const stopDragging = () => {
    isDragging.current = false;
  };
  
  const onDrag = (e: MouseEvent | TouchEvent) => {
    if (!isDragging.current) return;
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    handleMove(clientX);
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full max-w-full aspect-[4/3] mx-auto select-none cursor-ew-resize overflow-hidden rounded-lg shadow-lg"
      onMouseDown={startDragging}
      onMouseUp={stopDragging}
      onMouseLeave={stopDragging}
      onMouseMove={onDrag}
      onTouchStart={startDragging}
      onTouchEnd={stopDragging}
      onTouchCancel={stopDragging}
      onTouchMove={onDrag}
    >
      {/* Before Image and Label */}
      <img
        src={before}
        alt="Before"
        className="absolute top-0 left-0 w-full h-full object-contain pointer-events-none"
      />
      <div className="absolute top-2 left-2 px-3 py-1 bg-black/50 text-white text-sm rounded-full pointer-events-none">BEFORE</div>

      {/* After Image and Label (clipped) */}
      <div
        className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none"
        style={{ clipPath: `inset(0 ${100 - sliderPosition}% 0 0)` }}
      >
        <img
          src={after}
          alt="After"
          className="absolute top-0 left-0 w-full h-full object-contain"
        />
        <div className="absolute top-2 right-2 px-3 py-1 bg-black/50 text-white text-sm rounded-full">AFTER</div>
      </div>

       {/* Slider Handle */}
       <div
        className="absolute top-0 bottom-0 w-1 bg-white/50 pointer-events-none"
        style={{ left: `calc(${sliderPosition}% - 1px)` }}
      >
        <div
          className="absolute top-1/2 -translate-y-1/2 -left-5 w-10 h-10 bg-white rounded-full shadow-2xl flex items-center justify-center"
        >
          <svg className="w-6 h-6 text-gray-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l4-4 4 4m0 6l-4 4-4-4" />
          </svg>
        </div>
      </div>
    </div>
  );
};

export default ComparisonSlider;