import React, { useRef, useEffect, useState, useCallback } from 'react';

interface MaskingCanvasProps {
  imageSrc: string;
  tool: 'brush' | 'eraser';
  brushSize: number;
  onMaskUpdate: (maskDataUrl: string | null) => void;
}

const MaskingCanvas: React.FC<MaskingCanvasProps> = ({ imageSrc, tool, brushSize, onMaskUpdate }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const imageCanvasRef = useRef<HTMLCanvasElement>(null);
  const drawingCanvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const lastPosition = useRef<{ x: number; y: number } | null>(null);

  const getCanvasCoordinates = useCallback((clientX: number, clientY: number, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }, []);

  const draw = useCallback((e: MouseEvent | TouchEvent) => {
    if (!isDrawing) return;
    const canvas = drawingCanvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const { x, y } = getCanvasCoordinates(
      'touches' in e ? e.touches[0].clientX : e.clientX,
      'touches' in e ? e.touches[0].clientY : e.clientY,
      canvas
    );

    ctx.globalCompositeOperation = tool === 'brush' ? 'source-over' : 'destination-out';
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.7)'; // red-500 with 70% opacity
    ctx.fillStyle = 'rgba(239, 68, 68, 0.7)';
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (lastPosition.current) {
        ctx.beginPath();
        ctx.moveTo(lastPosition.current.x, lastPosition.current.y);
        ctx.lineTo(x, y);
        ctx.stroke();
    }
    
    // Also draw a circle at the point to fill gaps
    ctx.beginPath();
    ctx.arc(x, y, brushSize / 2, 0, Math.PI * 2);
    ctx.fill();

    lastPosition.current = { x, y };

  }, [isDrawing, tool, brushSize, getCanvasCoordinates]);

  const startDrawing = (e: MouseEvent | TouchEvent) => {
    const canvas = drawingCanvasRef.current;
    if (!canvas) return;
    
    const { x, y } = getCanvasCoordinates(
      'touches' in e ? e.touches[0].clientX : e.clientX,
      'touches' in e ? e.touches[0].clientY : e.clientY,
       canvas
    );
      
    setIsDrawing(true);
    lastPosition.current = { x, y };
    draw(e); // Draw a dot on click
  };
  
  const stopDrawing = () => {
    setIsDrawing(false);
    lastPosition.current = null;
    if (drawingCanvasRef.current) {
      onMaskUpdate(drawingCanvasRef.current.toDataURL());
    }
  };

  useEffect(() => {
    const image = new Image();
    image.src = imageSrc;
    image.onload = () => {
      const container = containerRef.current;
      const imageCanvas = imageCanvasRef.current;
      const drawingCanvas = drawingCanvasRef.current;
      if (!container || !imageCanvas || !drawingCanvas) return;
      
      const containerWidth = container.clientWidth;
      const aspectRatio = image.width / image.height;
      const canvasHeight = containerWidth / aspectRatio;

      container.style.height = `${canvasHeight}px`;

      [imageCanvas, drawingCanvas].forEach(canvas => {
          canvas.width = image.width;
          canvas.height = image.height;
          canvas.style.width = '100%';
          canvas.style.height = '100%';
      });

      const ctx = imageCanvas.getContext('2d');
      ctx?.drawImage(image, 0, 0, image.width, image.height);
      onMaskUpdate(drawingCanvas.toDataURL()); // Provide initial empty mask
    };
  }, [imageSrc, onMaskUpdate]);
  
   useEffect(() => {
    const canvas = drawingCanvasRef.current;
    if (!canvas) return;
    
    const handleMouseUp = () => stopDrawing();
    const handleTouchEnd = () => stopDrawing();
    
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('touchend', handleTouchEnd);
    
    return () => {
        window.removeEventListener('mouseup', handleMouseUp);
        window.removeEventListener('touchend', handleTouchEnd);
    };
  }, [stopDrawing]);


  return (
    <div ref={containerRef} className="relative w-full aspect-[4/3] mx-auto rounded-lg overflow-hidden shadow-lg cursor-crosshair">
      <canvas ref={imageCanvasRef} className="absolute top-0 left-0 w-full h-full" />
      <canvas
        ref={drawingCanvasRef}
        className="absolute top-0 left-0 w-full h-full"
        onMouseDown={(e) => startDrawing(e.nativeEvent)}
        onMouseMove={(e) => draw(e.nativeEvent)}
        onTouchStart={(e) => startDrawing(e.nativeEvent)}
        onTouchMove={(e) => draw(e.nativeEvent)}
      />
    </div>
  );
};

export default MaskingCanvas;