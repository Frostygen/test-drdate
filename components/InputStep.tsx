
import React, { useRef, useState, useEffect } from 'react';
import { AppMode, ProfileContext, DB_InputType } from '../types';
import { MessageSquare, UserPlus, ImagePlus, Loader2, Sparkles, X } from 'lucide-react';

interface InputStepProps {
  context: ProfileContext;
  setContext: (ctx: ProfileContext | ((prev: ProfileContext) => ProfileContext)) => void;
  mode: AppMode;
  setMode: (mode: AppMode) => void;
  onInputTypeChange: (type: DB_InputType) => void;
  onImageChange: (file: File | null) => void;
}

export const InputStep: React.FC<InputStepProps> = ({ 
  context, 
  setContext, 
  mode, 
  setMode, 
  onInputTypeChange,
  onImageChange
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Clean up object URL on unmount or change
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleUploadClick = () => {
    if (!isProcessing && !previewUrl) {
      fileInputRef.current?.click();
    }
  };

  const handleRemoveImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPreviewUrl(null);
    onImageChange(null);
    onInputTypeChange('manual');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Helper: Resize Image (returns Blob/File)
  const resizeImage = (file: File): Promise<File> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 1080; // Reasonable max width for screenshots
          let width = img.width;
          let height = img.height;

          if (width > MAX_WIDTH) {
            height = Math.round((height * MAX_WIDTH) / width);
            width = MAX_WIDTH;
          }

          canvas.width = width;
          canvas.height = height;
          
          const ctx = canvas.getContext('2d');
          if (ctx) {
             ctx.drawImage(img, 0, 0, width, height);
             canvas.toBlob((blob) => {
                if (blob) {
                    const resizedFile = new File([blob], file.name, { type: 'image/jpeg', lastModified: Date.now() });
                    resolve(resizedFile);
                } else {
                    reject(new Error("Canvas to Blob failed"));
                }
             }, 'image/jpeg', 0.8);
          } else {
            reject(new Error("Canvas context failed"));
          }
        };
        img.onerror = (err) => reject(err);
      };
      reader.onerror = (err) => reject(err);
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsProcessing(true);
    
    try {
      // 1. Show Preview immediately (temporarily using original file for speed)
      // Note: We'll update the preview with the processed one if needed, but usually original is fine for preview.
      const objectUrl = URL.createObjectURL(file);
      setPreviewUrl(objectUrl);

      // 2. Resize/Optimize for Upload
      const resizedFile = await resizeImage(file);
      
      // 3. Update Parent State with the FILE object
      onInputTypeChange('screenshot');
      onImageChange(resizedFile);
      
      setIsProcessing(false);

    } catch (error) {
      console.error("Image processing failed", error);
      setIsProcessing(false);
      setPreviewUrl(null);
      alert("Bild konnte nicht verarbeitet werden.");
    }
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setContext({ ...context, lastMessageReceived: val });
    
    // If text is entered, ensure input type is manual (unless an image is also present)
    if (val.length > 0 && !previewUrl) {
        onInputTypeChange('manual');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Hidden File Input */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange}
        onClick={(e) => { (e.target as HTMLInputElement).value = ''; }} 
        accept="image/*" 
        className="hidden" 
      />

      {/* Mode Switcher */}
      <div className="flex bg-gray-900/50 p-1 rounded-xl border border-white/5">
        <button
          onClick={() => {
             setMode(AppMode.OPENER);
             setContext({ ...context, lastMessageReceived: '' }); // Clear text on mode switch if needed
          }}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-semibold transition-all ${
            mode === AppMode.OPENER ? 'bg-gray-800 text-white shadow-sm' : 'text-gray-400 hover:text-gray-200'
          }`}
        >
          <UserPlus size={16} />
          Neues Match
        </button>
        <button
          onClick={() => setMode(AppMode.REPLY)}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-semibold transition-all ${
            mode === AppMode.REPLY ? 'bg-gray-800 text-white shadow-sm' : 'text-gray-400 hover:text-gray-200'
          }`}
        >
          <MessageSquare size={16} />
          Antwort Coach
        </button>
      </div>

      {/* UPLOAD SCREENSHOT */}
      <div 
        onClick={handleUploadClick}
        className={`
          relative w-full aspect-[4/3] rounded-3xl border-2 border-dashed transition-all duration-300 cursor-pointer group overflow-hidden
          flex flex-col items-center justify-center text-center gap-4
          ${previewUrl 
            ? 'border-purple-500/50 bg-black' 
            : 'border-white/10 hover:border-purple-500/50 hover:bg-white/5 bg-gray-900/30'}
        `}
      >
        {isProcessing ? (
          <div className="flex flex-col items-center">
            <Loader2 size={32} className="text-purple-400 animate-spin mb-2" />
            <span className="text-sm text-gray-400">Verarbeite Bild...</span>
          </div>
        ) : previewUrl ? (
          <>
            <img src={previewUrl} alt="Preview" className="absolute inset-0 w-full h-full object-contain opacity-80" />
            <div className="absolute inset-0 bg-black/40 hover:bg-black/20 transition-colors" />
            
            <button 
              onClick={handleRemoveImage}
              className="absolute top-4 right-4 p-2 bg-red-500/20 text-red-400 rounded-full hover:bg-red-500 hover:text-white transition-all z-10"
            >
              <X size={20} />
            </button>
            
            <div className="relative z-0 pointer-events-none">
                <div className="bg-black/60 backdrop-blur-md px-4 py-2 rounded-full border border-white/10">
                    <span className="text-white font-bold text-sm flex items-center gap-2">
                        <ImagePlus size={16} className="text-purple-400" /> Bild ausgewählt
                    </span>
                </div>
            </div>
          </>
        ) : (
          <>
            <div className="p-5 rounded-full bg-gray-800 group-hover:bg-purple-500/20 group-hover:scale-110 transition-all duration-300 shadow-lg shadow-black/20">
              <ImagePlus size={40} className="text-purple-400 group-hover:text-purple-300" />
            </div>
            <div className="space-y-1 px-4">
              <h3 className="text-xl font-bold text-white group-hover:text-purple-300 transition-colors">
                {mode === AppMode.OPENER ? 'Profil-Screenshot hochladen' : 'Chat-Screenshot hochladen'}
              </h3>
              <p className="text-sm text-gray-400 group-hover:text-gray-300 transition-colors">
                Tippe hier, um ein Bild auszuwählen.
              </p>
            </div>
          </>
        )}
      </div>

      {/* MANUAL TEXT */}
      <div className={`space-y-4 transition-all duration-500 ${previewUrl ? 'opacity-50 grayscale pointer-events-none' : 'opacity-100'}`}>
        
        {mode === AppMode.REPLY ? (
           <>
            <div className="relative flex py-2 items-center">
                <div className="flex-grow border-t border-gray-800"></div>
                <span className="flex-shrink-0 mx-4 text-gray-500 text-xs uppercase font-bold tracking-widest">ODER TEXT EINGEBEN</span>
                <div className="flex-grow border-t border-gray-800"></div>
            </div>

            <div className="space-y-2">
                <label className="text-xs font-bold text-purple-400 uppercase flex items-center gap-2 ml-1">
                <MessageSquare size={12} /> Nachricht von ihr
                </label>
                <textarea
                value={context.lastMessageReceived}
                onChange={handleTextChange}
                placeholder="Sie: Hey, wie war dein Wochenende?"
                className="w-full bg-gray-900/50 border border-gray-800 focus:border-purple-500 rounded-xl px-4 py-4 text-white focus:outline-none focus:ring-1 focus:ring-purple-500 placeholder-gray-600 h-32 resize-none transition-all text-base"
                />
            </div>
           </>
        ) : (
            <div className="text-center">
                 <p className="text-xs text-gray-600">Für den besten Opener empfehlen wir einen Screenshot vom Profil.</p>
            </div>
        )}
      </div>
    </div>
  );
};
