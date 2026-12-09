import React, { useRef, useState } from 'react';
import { Upload, Camera, Image as ImageIcon, X, Check } from 'lucide-react';
import { compressImageFile } from '../../utils/imageCompressor';

interface DeviceImageUploadProps {
  value: string;
  onChange: (base64Url: string) => void;
  label?: string;
  maxDimension?: number;
  aspectRatio?: 'square' | 'banner';
}

export const DeviceImageUpload: React.FC<DeviceImageUploadProps> = ({
  value,
  onChange,
  label = 'Upload Image from Device',
  maxDimension = 800,
  aspectRatio = 'square'
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFileChange = async (file: File) => {
    if (!file || !file.type.startsWith('image/')) {
      setUploadError('Please choose a valid JPG, PNG, or WEBP image file.');
      return;
    }
    setUploadError(null);
    setIsUploading(true);
    try {
      const quality = aspectRatio === 'banner' ? 0.8 : 0.82;
      const compressed = await compressImageFile(file, maxDimension, quality);
      onChange(compressed);
    } catch {
      setUploadError('Failed to process image file. Please try another photo.');
    } finally {
      setIsUploading(false);
    }
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="space-y-2">
      {label && <label className="block text-xs font-semibold text-slate-700">{label}</label>}

      <div
        onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={onDrop}
        className={`border-2 border-dashed rounded-2xl p-4 transition text-center cursor-pointer relative overflow-hidden ${
          isDragOver ? 'border-amber-500 bg-amber-50/60' : 'border-slate-300 hover:border-amber-400 bg-slate-50/50'
        }`}
        onClick={() => fileInputRef.current?.click()}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files[0]) {
              handleFileChange(e.target.files[0]);
            }
          }}
        />

        {(value || '').trim() ? (
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className={`relative bg-white rounded-xl overflow-hidden border shadow-sm shrink-0 ${
              aspectRatio === 'banner' ? 'w-full sm:w-52 aspect-[3/1]' : 'w-24 h-24'
            }`}>
              <img src={(value || '').trim()} alt="Preview" className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange('');
                }}
                className="absolute top-1 right-1 bg-slate-900/70 hover:bg-rose-600 text-white p-1 rounded-full transition"
                title="Remove photo"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="text-left space-y-1">
              <div className="flex items-center gap-1.5 text-emerald-700 text-xs font-bold">
                <Check className="w-4 h-4" /> Photo Loaded from Device
              </div>
              <p className="text-[11px] text-slate-500">
                Click anywhere or drop another image to replace with new device photo/camera capture.
              </p>
            </div>
          </div>
        ) : (
          <div className="py-3 flex flex-col items-center justify-center space-y-2">
            <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">
              {isUploading ? (
                <div className="w-5 h-5 border-2 border-amber-600 border-t-transparent rounded-full animate-spin" />
              ) : (
                <Upload className="w-5 h-5" />
              )}
            </div>
            <div>
              <span className="text-xs font-bold text-amber-800">
                Choose Device Photo / Camera
              </span>
              <p className="text-[10px] text-slate-400 mt-0.5">
                {aspectRatio === 'banner'
                  ? 'Recommended: 1200 × 400 px (3:1 Landscape) • JPG, PNG, WEBP auto-compressed'
                  : 'Supports JPG, PNG, WEBP from phone gallery or camera (auto-compressed)'}
              </p>
            </div>
          </div>
        )}
      </div>

      {uploadError && (
        <p className="text-xs font-semibold text-rose-600">{uploadError}</p>
      )}
    </div>
  );
};
