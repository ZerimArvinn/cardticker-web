"use client";

import { useState, useRef } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCamera, faTrash, faPlus } from "@fortawesome/free-solid-svg-icons";

interface Photo {
  url: string;
  label: string;
}

interface PhotoUploadProps {
  cardName: string;
  photos: Photo[];
  onChange: (photos: Photo[]) => void;
  maxPhotos?: number;
}

const PHOTO_LABELS = ["Front", "Back", "Corners", "Edges", "Surface"];

export default function PhotoUpload({ cardName, photos, onChange, maxPhotos = 5 }: PhotoUploadProps) {
  const [currentLabel, setCurrentLabel] = useState<string>("Front");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Convert to base64 for preview (in production, you'd upload to S3/CDN)
    const reader = new FileReader();
    reader.onloadend = () => {
      const newPhoto: Photo = {
        url: reader.result as string,
        label: currentLabel,
      };
      
      onChange([...photos, newPhoto]);
      
      // Move to next label
      const currentIndex = PHOTO_LABELS.indexOf(currentLabel);
      if (currentIndex < PHOTO_LABELS.length - 1) {
        setCurrentLabel(PHOTO_LABELS[currentIndex + 1]);
      }
    };
    reader.readAsDataURL(file);

    // Reset input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleRemovePhoto = (index: number) => {
    const newPhotos = photos.filter((_, i) => i !== index);
    onChange(newPhotos);
  };

  const handleAddPhoto = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-gray-700">
          <FontAwesomeIcon icon={faCamera} className="mr-2 text-orange-600" />
          Photos of {cardName}
        </h4>
        <span className="text-xs text-gray-500">
          {photos.length}/{maxPhotos} photos
        </span>
      </div>

      {/* Photo Grid */}
      {photos.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {photos.map((photo, index) => (
            <div key={index} className="relative aspect-[2.5/3.5] rounded-lg overflow-hidden border-2 border-gray-200">
              <img
                src={photo.url}
                alt={photo.label}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-1 left-1 bg-black/70 text-white text-xs px-2 py-0.5 rounded">
                {photo.label}
              </div>
              <button
                type="button"
                onClick={() => handleRemovePhoto(index)}
                className="absolute top-1 right-1 bg-red-600 text-white w-6 h-6 rounded-full flex items-center justify-center hover:bg-red-700 transition-colors"
              >
                <FontAwesomeIcon icon={faTrash} className="text-xs" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Add Photo Button */}
      {photos.length < maxPhotos && (
        <div className="space-y-2">
          <label className="text-xs text-gray-600 block">
            Next photo: <span className="font-semibold text-orange-600">{currentLabel}</span>
          </label>
          <button
            type="button"
            onClick={handleAddPhoto}
            className="w-full py-3 border-2 border-dashed border-gray-300 rounded-xl text-gray-600 hover:border-orange-500 hover:text-orange-600 hover:bg-orange-50 transition-all flex items-center justify-center gap-2 font-medium"
          >
            <FontAwesomeIcon icon={faPlus} />
            <FontAwesomeIcon icon={faCamera} />
            Add {currentLabel} Photo
          </button>
          
          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileSelect}
            className="hidden"
          />
        </div>
      )}

      {/* Helper Text */}
      {photos.length === 0 && (
        <p className="text-xs text-gray-500 text-center py-2">
          Add photos of your actual card to build trust with buyers
        </p>
      )}
    </div>
  );
}

