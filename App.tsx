import React, { useState, useCallback, ChangeEvent, useMemo } from 'react';
import type { UploadedImage } from './types';
import { retouchImage } from './services/geminiService';
import ComparisonSlider from './components/ComparisonSlider';
import Loader from './components/Loader';
import { UploadIcon, WandIcon, DownloadIcon, ResetIcon, BrushIcon, EraserIcon } from './components/Icons';
import MaskingCanvas from './components/MaskingCanvas';

type Step = 'upload' | 'mask' | 'result';
type Tool = 'brush' | 'eraser';

interface RetouchOptions {
  removeImperfections: boolean;
  unifyTone: boolean;
  smoothTexture: boolean;
}

const App: React.FC = () => {
  const [step, setStep] = useState<Step>('upload');
  const [originalImage, setOriginalImage] = useState<UploadedImage | null>(null);
  const [editedImage, setEditedImage] = useState<string | null>(null);
  const [maskDataUrl, setMaskDataUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingSteps, setLoadingSteps] = useState<string[]>([]);
  const [activeTool, setActiveTool] = useState<Tool>('brush');
  const [brushSize, setBrushSize] = useState(40);
  const [retouchOptions, setRetouchOptions] = useState<RetouchOptions>({
    removeImperfections: true,
    unifyTone: true,
    smoothTexture: true,
  });

  const generatePrompt = useCallback((options: RetouchOptions): string => {
    const promptParts: string[] = [];
    if (options.removeImperfections) {
      promptParts.push("1. Remove all skin imperfections, including but not limited to: blemishes, red spots, blackheads, pimples, acne marks, dark spots, and fine stray hairs on the face.");
    }
    if (options.unifyTone) {
      promptParts.push("2. Clean and unify the skin tone, correcting any discoloration or unevenness.");
    }
    if (options.smoothTexture) {
      promptParts.push("3. Smooth the skin texture delicately to create a soft, luminous, porcelain-like finish, while preserving natural skin details to avoid a plastic look.");
    }

    if (promptParts.length === 0) {
      return "Return the original image without any changes.";
    }
    
    const coreInstruction = "You are an expert photo retoucher. A user has provided an image and a mask. Your task is to perform the following actions ONLY within the masked area. The non-masked area must remain completely untouched and identical to the original image.";
    const criticalConstraint = `ABSOLUTELY CRITICAL CONSTRAINTS:
- APPLY EDITS ONLY WITHIN THE PROVIDED MASK.
- DO NOT alter the subject's facial structure, features, shape, or proportions. The original identity must be perfectly preserved.
- DO NOT change the angle of the head, perspective, or background.
- All elements outside the mask (hair, eyes, lips, background, clothing) must remain identical to the original image.`;

    return `${coreInstruction}\n\nActions to perform in masked area:\n${promptParts.join('\n')}\n\n${criticalConstraint}`;
  }, []);

  const currentPrompt = useMemo(() => generatePrompt(retouchOptions), [retouchOptions, generatePrompt]);

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        handleReset();
        setOriginalImage({
          dataUrl: event.target?.result as string,
          mimeType: file.type,
          name: file.name
        });
        setStep('mask');
      };
      reader.readAsDataURL(file);
    } else {
        setError("Please upload a valid image file (e.g., PNG, JPG).");
    }
  };
  
  const handleOptionChange = (option: keyof RetouchOptions) => {
    setRetouchOptions(prev => ({ ...prev, [option]: !prev[option] }));
  };

  const handleApplyRetouch = useCallback(async () => {
    if (!originalImage || !maskDataUrl) return;

    const steps: string[] = [];
    if (retouchOptions.removeImperfections) steps.push("Removing imperfections");
    if (retouchOptions.unifyTone) steps.push("Unifying skin tone");
    if (retouchOptions.smoothTexture) steps.push("Smoothing texture");
    
    if (steps.length === 0) {
        setError("Please select at least one retouch option.");
        return;
    }

    setLoadingSteps(steps);
    setIsLoading(true);
    setError(null);
    setEditedImage(null);
    setStep('result');

    try {
      const base64Data = originalImage.dataUrl.split(',')[1];
      const promptToUse = generatePrompt(retouchOptions);
      const result = await retouchImage(base64Data, originalImage.mimeType, promptToUse, maskDataUrl);
      setEditedImage(`data:${result.mimeType};base64,${result.base64Data}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred.');
    } finally {
      setIsLoading(false);
    }
  }, [originalImage, retouchOptions, generatePrompt, maskDataUrl]);

  const handleReset = () => {
    setOriginalImage(null);
    setEditedImage(null);
    setIsLoading(false);
    setError(null);
    setMaskDataUrl(null);
    setStep('upload');
    setActiveTool('brush');
    setBrushSize(40);
    setRetouchOptions({
      removeImperfections: true,
      unifyTone: true,
      smoothTexture: true,
    });
  };

  const handleDownload = () => {
    if (!editedImage) return;
    const link = document.createElement('a');
    link.href = editedImage;
    const originalName = originalImage?.name.split('.')[0] || 'retouched';
    link.download = `${originalName}_perfected.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };
  
  const renderUploadView = () => (
    <div className="w-full max-w-2xl text-center">
      <h2 className="text-3xl font-bold text-gray-100 mb-4">Upload Your Portrait</h2>
      <p className="text-gray-400 mb-8">Let our AI give your photo a professional, porcelain skin retouch.</p>
      <label
        htmlFor="image-upload"
        className="relative block w-full h-64 border-2 border-dashed border-gray-600 rounded-lg cursor-pointer hover:border-blue-500 transition-colors duration-300 bg-gray-800/50"
      >
        <div className="flex flex-col items-center justify-center h-full">
          <UploadIcon className="w-12 h-12 text-gray-500 mb-4" />
          <span className="text-lg font-medium text-gray-300">Click to upload an image</span>
          <span className="text-sm text-gray-500">PNG, JPG, WEBP up to 10MB</span>
        </div>
        <input
          id="image-upload"
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={handleImageUpload}
        />
      </label>
      {error && <p className="text-red-400 mt-4">{error}</p>}
    </div>
  );
  
  const renderMaskingView = () => (
    <div className="w-full max-w-7xl mx-auto flex flex-col lg:flex-row gap-8 p-4 md:p-8">
      <div className="flex-grow lg:w-2/3 relative">
        <h3 className="text-xl font-semibold text-center text-gray-200 mb-4">Paint over the skin areas you want to retouch</h3>
        <MaskingCanvas
          imageSrc={originalImage!.dataUrl}
          tool={activeTool}
          brushSize={brushSize}
          onMaskUpdate={setMaskDataUrl}
        />
      </div>
      <div className="lg:w-1/3 flex flex-col gap-6 bg-gray-800 p-6 rounded-lg shadow-2xl">
        <div>
          <h3 className="text-lg font-semibold text-gray-100 mb-3">Masking Tools</h3>
          <div className="flex items-center gap-4 mb-4">
            <button
              onClick={() => setActiveTool('brush')}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg transition-colors ${activeTool === 'brush' ? 'bg-blue-600 text-white' : 'bg-gray-700 hover:bg-gray-600'}`}
            >
              <BrushIcon className="w-5 h-5" /> Brush
            </button>
            <button
              onClick={() => setActiveTool('eraser')}
              className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg transition-colors ${activeTool === 'eraser' ? 'bg-blue-600 text-white' : 'bg-gray-700 hover:bg-gray-600'}`}
            >
              <EraserIcon className="w-5 h-5" /> Eraser
            </button>
          </div>
          <label className="block text-sm font-medium text-gray-300 mb-2">Brush Size</label>
          <input
            type="range"
            min="5"
            max="100"
            value={brushSize}
            onChange={(e) => setBrushSize(Number(e.target.value))}
            className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
          />
        </div>
         <div>
            <h3 className="text-lg font-semibold text-gray-100 mb-3">Retouch Options</h3>
             <div className="space-y-3 text-gray-200">
                <label className="flex items-center space-x-3 cursor-pointer select-none">
                    <input type="checkbox" checked={retouchOptions.removeImperfections} onChange={() => handleOptionChange('removeImperfections')} className="form-checkbox h-5 w-5 bg-gray-700 border-gray-600 text-blue-500 rounded focus:ring-blue-500 focus:ring-offset-gray-800" />
                    <span>Remove Imperfections</span>
                </label>
                <label className="flex items-center space-x-3 cursor-pointer select-none">
                    <input type="checkbox" checked={retouchOptions.unifyTone} onChange={() => handleOptionChange('unifyTone')} className="form-checkbox h-5 w-5 bg-gray-700 border-gray-600 text-blue-500 rounded focus:ring-blue-500 focus:ring-offset-gray-800" />
                    <span>Unify Skin Tone</span>
                </label>
                 <label className="flex items-center space-x-3 cursor-pointer select-none">
                    <input type="checkbox" checked={retouchOptions.smoothTexture} onChange={() => handleOptionChange('smoothTexture')} className="form-checkbox h-5 w-5 bg-gray-700 border-gray-600 text-blue-500 rounded focus:ring-blue-500 focus:ring-offset-gray-800" />
                    <span>Smooth Texture (Porcelain Skin)</span>
                </label>
            </div>
        </div>
        <div className="flex flex-col gap-4 mt-auto">
             <button
                onClick={handleApplyRetouch}
                disabled={isLoading || !maskDataUrl}
                className="flex items-center justify-center w-full px-6 py-3 bg-blue-600 text-white font-bold rounded-lg hover:bg-blue-700 transition-all duration-300 disabled:bg-gray-500 disabled:cursor-not-allowed transform hover:scale-105"
            >
                <WandIcon className="w-5 h-5 mr-2" />
                Apply Skin Perfecting
            </button>
            <button
                onClick={() => setStep('upload')}
                className="flex items-center justify-center w-full px-6 py-3 bg-gray-600 text-white font-bold rounded-lg hover:bg-gray-700 transition-all duration-300"
            >
                <UploadIcon className="w-5 h-5 mr-2" />
                Upload New Image
            </button>
        </div>
      </div>
    </div>
  );

  const renderResultView = () => (
    <div className="w-full max-w-7xl mx-auto flex flex-col lg:flex-row gap-8 p-4 md:p-8">
        <div className="flex-grow lg:w-2/3 relative">
            {isLoading && <Loader steps={loadingSteps} />}
            <ComparisonSlider
                key={editedImage || 'initial-state'}
                before={originalImage!.dataUrl}
                after={editedImage || originalImage!.dataUrl}
            />
        </div>
        <div className="lg:w-1/3 flex flex-col gap-6 bg-gray-800 p-6 rounded-lg shadow-2xl">
             <div>
                <h3 className="text-lg font-semibold text-gray-100 mb-3">Retouch Complete!</h3>
                <p className="text-gray-400 mb-4">Use the slider to compare the before and after. Download your perfected portrait or start over with a new image.</p>
            </div>
            
            <div className="flex flex-col gap-4 mt-auto">
                 <button
                    onClick={handleDownload}
                    disabled={!editedImage || isLoading}
                    className="flex items-center justify-center w-full px-6 py-3 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700 transition-all duration-300 disabled:bg-gray-500 disabled:cursor-not-allowed"
                >
                    <DownloadIcon className="w-5 h-5 mr-2" />
                    Download
                </button>
                <button
                    onClick={handleReset}
                    className="flex items-center justify-center w-full px-6 py-3 bg-gray-600 text-white font-bold rounded-lg hover:bg-gray-700 transition-all duration-300"
                >
                    <ResetIcon className="w-5 h-5 mr-2" />
                    Start Over
                </button>
            </div>
             {error && <p className="text-red-400 text-center">{error}</p>}
        </div>
    </div>
  );

  const renderContent = () => {
    switch (step) {
      case 'upload':
        return renderUploadView();
      case 'mask':
        return renderMaskingView();
      case 'result':
        return renderResultView();
      default:
        return renderUploadView();
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-4">
       <header className="w-full text-center mb-8 pt-4">
            <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-teal-300">
                AI Skin Perfector
            </h1>
        </header>
      <main className="w-full flex-grow flex items-center justify-center">
        {renderContent()}
      </main>
      <footer className="w-full text-center py-4 mt-8">
        <p className="text-gray-500 text-sm">Powered by Gemini AI</p>
      </footer>
    </div>
  );
};

export default App;