import React, { useRef, useState } from 'react';
import { Camera, Image as ImageIcon, Plus, Trash2 } from 'lucide-react';
import { PhotoEvidence } from '../types/safety';
import { compressImageFile } from '../utils/imageUtils';

interface PhotoUploaderProps {
  label: string;
  photos: PhotoEvidence[];
  onChange: (photos: PhotoEvidence[]) => void;
  helperText?: string;
}

export const PhotoUploader: React.FC<PhotoUploaderProps> = ({
  label,
  photos,
  onChange,
  helperText,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsProcessing(true);
    setErrorMsg('');
    try {
      const nextPhotos: PhotoEvidence[] = [];
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/')) continue;
        const dataUrl = await compressImageFile(file, 1280, 0.82);
        nextPhotos.push({
          id: `photo-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          dataUrl,
          caption: '',
          uploadedAt: new Date().toISOString(),
        });
      }
      if (nextPhotos.length === 0) {
        setErrorMsg('Please select valid image files (JPG, PNG, WebP).');
      } else {
        onChange([...photos, ...nextPhotos]);
      }
    } catch {
      setErrorMsg('Could not process one or more photos. Please try another image.');
    } finally {
      setIsProcessing(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const updateCaption = (id: string, caption: string) => {
    onChange(photos.map((p) => (p.id === id ? { ...p, caption } : p)));
  };

  const removePhoto = (id: string) => {
    onChange(photos.filter((p) => p.id !== id));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-4">
        <div>
          <span className="block text-sm font-semibold text-slate-800">{label}</span>
          {helperText && <span className="block text-xs text-slate-500 mt-0.5">{helperText}</span>}
        </div>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={isProcessing}
          className="inline-flex items-center gap-2 min-h-[44px] sm:min-h-0 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-xl sm:rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <Camera className="w-4 h-4 text-amber-600" />
          {isProcessing ? 'Processing...' : 'Add Photo'}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      {errorMsg && (
        <p className="text-xs font-medium text-red-600">{errorMsg}</p>
      )}

      {photos.length === 0 ? (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="w-full py-6 px-4 border border-dashed border-slate-300 rounded-xl sm:rounded-lg bg-slate-50/70 hover:bg-slate-100/70 transition-colors flex flex-col items-center justify-center gap-1.5 text-slate-500 cursor-pointer"
        >
          <Plus className="w-5 h-5 text-slate-400" />
          <span className="text-xs font-medium text-slate-600 text-center">
            Tap to upload or capture site photo proof (supports multiple photos)
          </span>
        </button>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {photos.map((photo) => (
            <div
              key={photo.id}
              className="border border-slate-200 rounded-xl sm:rounded-lg bg-white overflow-hidden"
            >
              <div className="relative aspect-[4/3] bg-slate-100 flex items-center justify-center overflow-hidden">
                <img
                  src={photo.dataUrl}
                  alt={photo.caption || 'Site photo evidence'}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                  }}
                />
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center -z-10">
                  <ImageIcon className="w-8 h-8 text-slate-300" />
                </div>
                <button
                  type="button"
                  onClick={() => removePhoto(photo.id)}
                  aria-label="Remove photo"
                  className="absolute top-2 right-2 min-w-[36px] min-h-[36px] flex items-center justify-center p-2 bg-slate-900/80 text-white rounded-lg sm:rounded-md hover:bg-red-600 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                </button>
              </div>
              <div className="p-2.5 sm:p-2 border-t border-slate-100">
                <input
                  type="text"
                  value={photo.caption}
                  onChange={(e) => updateCaption(photo.id, e.target.value)}
                  placeholder="Optional photo caption..."
                  className="w-full text-sm sm:text-xs text-slate-700 placeholder:text-slate-400 bg-transparent focus:outline-none"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
