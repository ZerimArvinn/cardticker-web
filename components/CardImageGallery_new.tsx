"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Zoom } from 'swiper/modules';
import type { Swiper as SwiperType } from 'swiper';

// Import Swiper styles
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/zoom';

interface CardImage {
  url: string;
  label?: string;
  isUserPhoto?: boolean;
}

interface CardImageGalleryProps {
  images: CardImage[];
  initialIndex?: number;
  cardName: string;
  onClose: () => void;
  sourceRect?: DOMRect;
}

export function CardImageGallery({ images, initialIndex = 0, cardName, onClose, sourceRect }: CardImageGalleryProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [isAnimating, setIsAnimating] = useState(true);
  const [isClosing, setIsClosing] = useState(false);
  const [swiperInstance, setSwiperInstance] = useState<SwiperType | null>(null);

  const currentImage = images[currentIndex];

  // End opening animation after duration
  useEffect(() => {
    const timer = setTimeout(() => setIsAnimating(false), 250);
    return () => clearTimeout(timer);
  }, []);

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
      if (e.key === "ArrowLeft") swiperInstance?.slidePrev();
      if (e.key === "ArrowRight") swiperInstance?.slideNext();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [swiperInstance]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    const originalPosition = document.body.style.position;

    document.body.style.overflow = "hidden";
    document.body.style.position = "fixed";
    document.body.style.width = "100%";

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.position = originalPosition;
      document.body.style.width = "";
    };
  }, []);

  // Handle close with animation
  const handleClose = () => {
    setIsClosing(true);
    setTimeout(() => {
      onClose();
    }, 250);
  };

  return (
    <div
      className={`fixed inset-0 z-[9999] flex items-center justify-center bg-black/95 backdrop-blur-sm transition-opacity duration-250 ${
        isClosing ? "opacity-0" : isAnimating ? "opacity-0" : "opacity-100"
      }`}
      onClick={handleClose}
    >
      {/* Close Button */}
      <button
        onClick={handleClose}
        className="absolute top-4 right-4 z-[10001] w-10 h-10 flex items-center justify-center rounded-full bg-gray-800/80 hover:bg-gray-700/80 text-white transition-colors"
        aria-label="Close gallery"
      >
        <FontAwesomeIcon icon={faXmark} className="w-5 h-5" />
      </button>

      {/* Image Counter */}
      <div className="absolute top-4 left-4 z-[10001] px-3 py-1.5 rounded-full bg-gray-800/80 text-white text-sm font-medium">
        {currentIndex + 1} / {images.length}
      </div>

      {/* Image Label */}
      {currentImage.label && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-[10001] px-4 py-2 rounded-full bg-gray-800/80 text-white text-sm font-medium">
          {currentImage.label}
        </div>
      )}

      {/* Swiper Carousel */}
      <div className="w-full h-full flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
        <div className="w-full max-w-[90vw] md:max-w-[500px] aspect-[2.5/3.5]">
          <Swiper
            modules={[Navigation, Zoom]}
            initialSlide={initialIndex}
            spaceBetween={20}
            slidesPerView={1}
            navigation
            zoom={{
              maxRatio: 3,
              minRatio: 1,
            }}
            speed={300}
            onSwiper={setSwiperInstance}
            onSlideChange={(swiper) => setCurrentIndex(swiper.activeIndex)}
            className="w-full h-full"
          >
            {images.map((image, index) => (
              <SwiperSlide key={index}>
                <div className="swiper-zoom-container w-full h-full flex items-center justify-center">
                  <Image
                    src={image.url}
                    alt={`${cardName} - ${image.label || "Photo"}`}
                    fill
                    className="object-contain"
                    unoptimized
                    priority={Math.abs(index - initialIndex) <= 1}
                    draggable={false}
                  />
                </div>
              </SwiperSlide>
            ))}
          </Swiper>
        </div>
      </div>
    </div>
  );
}

