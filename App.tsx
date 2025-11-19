import React, { useState, useRef } from 'react';
import { Upload, X, Wand2, ArrowRight, Download, RefreshCw, Image as ImageIcon, ScanLine } from 'lucide-react';
import { AnalysisResult, AppState, ProcessedImage } from './types';
import * as GeminiService from './services/geminiService';
import { LoadingOverlay } from './components/LoadingOverlay';
import { AnalysisView } from './components/AnalysisView';

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [images, setImages] = useState<ProcessedImage>({ original: '', cleaned: null, redesigned: null });
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImages({ original: reader.result as string, cleaned: null, redesigned: null });
        setAnalysis(null);
        setAppState(AppState.IDLE);
        setError(null);
      };
      reader.readAsDataURL(file);
    }
  };

  const startProcessing = async () => {
    if (!images.original) return;
    setError(null);

    try {
      // 1. Cleanup
      setAppState(AppState.PROCESSING_CLEANUP);
      const cleanedImage = await GeminiService.cleanProductImage(images.original);
      setImages(prev => ({ ...prev, cleaned: cleanedImage }));

      // 2. Analysis
      setAppState(AppState.PROCESSING_ANALYSIS);
      const analysisResult = await GeminiService.analyzeAndCreatePrompt(images.original);
      setAnalysis(analysisResult);

      // 3. Redesign (Auto trigger)
      setAppState(AppState.PROCESSING_REDESIGN);
      const redesignedImage = await GeminiService.generateRedesignImage(analysisResult.redesignPrompt.fullPrompt);
      setImages(prev => ({ ...prev, redesigned: redesignedImage }));

      setAppState(AppState.COMPLETE);

    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred during processing.");
      setAppState(AppState.ERROR);
    }
  };

  const reset = () => {
    setImages({ original: '', cleaned: null, redesigned: null });
    setAnalysis(null);
    setAppState(AppState.IDLE);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-gray-900 pb-20">
      <LoadingOverlay state={appState} />
      
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-blue-600 text-white p-1.5 rounded-lg">
              <ScanLine size={20} />
            </div>
            <span className="font-bold text-xl tracking-tight text-gray-900">ProductScope<span className="text-blue-600">AI</span></span>
          </div>
          <div className="text-sm text-gray-500 hidden sm:block">
            Gemini 2.5 Flash & Imagen 4.0
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* Error Banner */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center justify-between">
            <span>{error}</span>
            <button onClick={() => setError(null)}><X size={18} /></button>
          </div>
        )}

        {/* Empty State / Upload Area */}
        {!images.original && (
          <div className="max-w-2xl mx-auto mt-12">
            <div 
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-gray-300 hover:border-blue-500 hover:bg-blue-50 rounded-2xl p-12 transition-all cursor-pointer flex flex-col items-center text-center group"
            >
              <div className="bg-white p-4 rounded-full shadow-sm group-hover:scale-110 transition-transform mb-4">
                <Upload className="w-10 h-10 text-blue-600" />
              </div>
              <h2 className="text-2xl font-semibold text-gray-900 mb-2">Upload Product Photo</h2>
              <p className="text-gray-500 max-w-md mb-6">
                Select an image with a background or strings. We will clean it, analyze the design, and generate a professional redesign.
              </p>
              <button className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-lg font-medium transition-colors shadow-sm">
                Select Image
              </button>
              <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept="image/*"
                onChange={handleFileChange} 
              />
            </div>
            
            {/* Feature List */}
            <div className="grid grid-cols-3 gap-6 mt-12 text-center">
               <div>
                 <div className="bg-white w-12 h-12 rounded-xl shadow-sm flex items-center justify-center mx-auto mb-3 text-emerald-600">
                    <EraserIcon />
                 </div>
                 <h3 className="font-medium">Background Removal</h3>
                 <p className="text-xs text-gray-500 mt-1">Clean white background & string removal</p>
               </div>
               <div>
                 <div className="bg-white w-12 h-12 rounded-xl shadow-sm flex items-center justify-center mx-auto mb-3 text-purple-600">
                    <ScanLine size={20} />
                 </div>
                 <h3 className="font-medium">Design Analysis</h3>
                 <p className="text-xs text-gray-500 mt-1">Material, shape & style detection</p>
               </div>
               <div>
                 <div className="bg-white w-12 h-12 rounded-xl shadow-sm flex items-center justify-center mx-auto mb-3 text-pink-600">
                    <ImageIcon size={20} />
                 </div>
                 <h3 className="font-medium">AI Redesign</h3>
                 <p className="text-xs text-gray-500 mt-1">New composition generation</p>
               </div>
            </div>
          </div>
        )}

        {/* Main Workflow Interface */}
        {images.original && (
          <div className="space-y-8">
            
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-4 bg-white p-4 rounded-xl shadow-sm border border-gray-100">
               <div className="flex items-center gap-4">
                  <div className="flex flex-col">
                    <span className="text-sm font-semibold text-gray-900">Project: New Product Shot</span>
                    <span className="text-xs text-gray-500">
                      {appState === AppState.COMPLETE ? 'Processing Complete' : 'Draft Mode'}
                    </span>
                  </div>
               </div>
               <div className="flex gap-3">
                  <button 
                    onClick={reset}
                    className="text-gray-600 hover:bg-gray-100 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                  >
                    New Upload
                  </button>
                  {appState === AppState.IDLE && (
                    <button 
                      onClick={startProcessing}
                      className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg text-sm font-medium flex items-center gap-2 shadow-md shadow-blue-200 hover:shadow-lg transition-all"
                    >
                      <Wand2 size={16} />
                      Process Image
                    </button>
                  )}
                  {appState === AppState.COMPLETE && (
                     <button 
                       onClick={startProcessing} 
                       className="border border-gray-300 text-gray-700 hover:bg-gray-50 px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2"
                     >
                       <RefreshCw size={14} /> Regenerate
                     </button>
                  )}
               </div>
            </div>

            {/* Grid Content */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[800px]">
              
              {/* Left Column: Images (Scrollable) */}
              <div className="lg:col-span-8 flex flex-col gap-6 overflow-y-auto pr-2 custom-scrollbar">
                
                {/* Row 1: Original vs Cleaned */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <ImageCard 
                    title="Original Upload" 
                    image={images.original} 
                    badge="Source"
                    color="gray"
                  />
                  <ImageCard 
                    title="Cleaned & Isolated" 
                    image={images.cleaned} 
                    loading={appState === AppState.PROCESSING_CLEANUP}
                    placeholder="Waiting for cleanup..."
                    badge="Removed BG & Strings"
                    color="blue"
                  />
                </div>

                {/* Row 2: Redesign Result (Full Width) */}
                <div className="flex-1 min-h-[400px]">
                   <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden h-full flex flex-col">
                      <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gradient-to-r from-pink-50 to-white">
                        <h3 className="font-semibold text-gray-800 flex items-center gap-2">
                          <ImageIcon className="w-4 h-4 text-pink-600" />
                          AI Generated Redesign
                        </h3>
                        {images.redesigned && (
                          <a href={images.redesigned} download="redesign.jpg" className="text-xs bg-white border border-gray-200 hover:bg-gray-50 px-3 py-1 rounded-full flex items-center gap-1">
                            <Download size={12} /> Save
                          </a>
                        )}
                      </div>
                      <div className="flex-1 bg-gray-50 relative flex items-center justify-center min-h-[300px]">
                        {appState === AppState.PROCESSING_REDESIGN ? (
                          <div className="flex flex-col items-center animate-pulse">
                             <Wand2 className="w-12 h-12 text-pink-300 mb-2" />
                             <span className="text-gray-400 text-sm">Generating masterpiece...</span>
                          </div>
                        ) : images.redesigned ? (
                          <img src={images.redesigned} alt="Redesign" className="w-full h-full object-contain" />
                        ) : (
                          <div className="text-gray-400 text-sm flex flex-col items-center">
                             <div className="w-16 h-16 border-2 border-dashed border-gray-200 rounded-xl mb-2 flex items-center justify-center">
                               <ImageIcon className="opacity-20" />
                             </div>
                             Waiting for analysis...
                          </div>
                        )}
                      </div>
                   </div>
                </div>

              </div>

              {/* Right Column: Analysis Data (Fixed) */}
              <div className="lg:col-span-4 h-full">
                {analysis ? (
                  <AnalysisView analysis={analysis} />
                ) : (
                   <div className="bg-white rounded-xl shadow-sm border border-gray-200 h-full flex items-center justify-center p-8 text-center">
                      <div>
                         <div className="bg-gray-50 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                            <ScanLine className="text-gray-300 w-8 h-8" />
                         </div>
                         <h3 className="text-gray-900 font-medium mb-2">No Analysis Yet</h3>
                         <p className="text-gray-500 text-sm">Process the image to extract design details and generate prompts.</p>
                      </div>
                   </div>
                )}
              </div>

            </div>
          </div>
        )}
      </main>
    </div>
  );
};

// Sub-component for Images
const ImageCard: React.FC<{
  title: string; 
  image: string | null; 
  loading?: boolean; 
  placeholder?: string;
  badge?: string;
  color?: 'blue' | 'gray' | 'pink';
}> = ({ title, image, loading, placeholder, badge, color = 'gray' }) => {
  const badgeColors = {
    gray: 'bg-gray-100 text-gray-600',
    blue: 'bg-blue-100 text-blue-700',
    pink: 'bg-pink-100 text-pink-700'
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col h-[300px]">
      <div className="p-3 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
        <h3 className="font-medium text-gray-700 text-sm">{title}</h3>
        {badge && <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${badgeColors[color]}`}>{badge}</span>}
      </div>
      <div className="flex-1 bg-white relative flex items-center justify-center overflow-hidden p-2">
        {loading ? (
          <div className="flex flex-col items-center animate-pulse">
            <RefreshCw className={`w-8 h-8 mb-2 ${color === 'blue' ? 'text-blue-300' : 'text-gray-300'} animate-spin`} />
            <span className="text-gray-400 text-xs">{placeholder}</span>
          </div>
        ) : image ? (
          <img src={image} alt={title} className="w-full h-full object-contain rounded-lg" />
        ) : (
          <span className="text-gray-300 text-xs">{placeholder || 'No image'}</span>
        )}
      </div>
    </div>
  );
};

const EraserIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/></svg>
);

export default App;