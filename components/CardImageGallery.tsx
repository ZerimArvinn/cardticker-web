"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { Swiper, SwiperSlide } from 'swiper/react';
import { Zoom } from 'swiper/modules';
import type { Swiper as SwiperType } from 'swiper';

// Import Swiper styles
import 'swiper/css';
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

  // Use refs for swipe-down to avoid React re-renders
  const contentRef = useRef<HTMLDivElement>(null);
  const swipeDownDistanceRef = useRef(0);
  const touchStartYRef = useRef(0);
  const touchStartXRef = useRef(0);
  const swipeDirectionRef = useRef<'horizontal' | 'vertical' | null>(null);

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

  // Prevent body scroll and hide header when modal is open
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    const originalPosition = document.body.style.position;

    // Hide the header - find the nav element
    const nav = document.querySelector('nav');

    let originalNavDisplay = '';
    if (nav) {
      originalNavDisplay = (nav as HTMLElement).style.display;
      (nav as HTMLElement).style.display = 'none';
      console.log('Gallery: Header hidden');
    } else {
      console.log('Gallery: Nav element not found');
    }

    document.body.style.overflow = "hidden";
    document.body.style.position = "fixed";
    document.body.style.width = "100%";

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.position = originalPosition;
      document.body.style.width = "";

      // Restore the header
      if (nav) {
        (nav as HTMLElement).style.display = originalNavDisplay;
        console.log('Gallery: Header restored');
      }
    };
  }, []);

  // Handle close with animation
  const handleClose = () => {
    setIsClosing(true);
    setTimeout(() => {
      onClose();
    }, 250);
  };

  // Handle touch events for swipe-down-to-close with direction locking
  const handleTouchStart = (e: React.TouchEvent) => {
    // BLOCK all touch events from reaching the feed
    e.stopPropagation();
    e.preventDefault();

    if (swiperInstance?.zoom && (swiperInstance.zoom as any).scale > 1) {
      // Don't handle swipe down if zoomed in
      return;
    }
    touchStartYRef.current = e.touches[0].clientY;
    touchStartXRef.current = e.touches[0].clientX;
    swipeDirectionRef.current = null; // Reset direction
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    // BLOCK all touch events from reaching the feed
    e.stopPropagation();

    if (swiperInstance?.zoom && (swiperInstance.zoom as any).scale > 1) {
      // Don't handle swipe down if zoomed in
      return;
    }

    const currentY = e.touches[0].clientY;
    const currentX = e.touches[0].clientX;
    const deltaY = currentY - touchStartYRef.current;
    const deltaX = currentX - touchStartXRef.current;

    // Determine swipe direction if not set
    if (!swipeDirectionRef.current) {
      const absX = Math.abs(deltaX);
      const absY = Math.abs(deltaY);

      // Only lock direction after moving at least 10px
      if (absX > 10 || absY > 10) {
        if (absX > absY) {
          swipeDirectionRef.current = 'horizontal';
        } else {
          swipeDirectionRef.current = 'vertical';
        }
      }
    }

    // Only handle vertical swipe if direction is locked to vertical
    if (swipeDirectionRef.current === 'vertical' && deltaY > 0) {
      // Swiping down - prevent default to stop any scrolling
      e.preventDefault();

      swipeDownDistanceRef.current = Math.min(deltaY, 400);

      // Update DOM directly for smooth 60fps performance
      if (contentRef.current) {
        contentRef.current.style.transform = `translateY(${swipeDownDistanceRef.current}px)`;
        contentRef.current.style.transition = 'none';
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    // BLOCK all touch events from reaching the feed
    e.stopPropagation();
    e.preventDefault();

    if (swipeDirectionRef.current === 'vertical' && swipeDownDistanceRef.current > 100) {
      handleClose();
    } else {
      swipeDownDistanceRef.current = 0;
      // Reset position smoothly
      if (contentRef.current) {
        contentRef.current.style.transform = 'translateY(0px)';
        contentRef.current.style.transition = 'transform 0.3s ease-out';
      }
    }
    swipeDirectionRef.current = null; // Reset for next touch
  };

  // Calculate initial position for animation
  const getInitialStyle = () => {
    if (!sourceRect) return {};

    // Calculate the center of the clicked image
    const sourceCenterX = sourceRect.left + sourceRect.width / 2;
    const sourceCenterY = sourceRect.top + sourceRect.height / 2;

    // Calculate the center of the viewport
    const viewportCenterX = window.innerWidth / 2;
    const viewportCenterY = window.innerHeight / 2;

    // Calculate translation needed
    const translateX = sourceCenterX - viewportCenterX;
    const translateY = sourceCenterY - viewportCenterY;

    if (isAnimating) {
      // Start from the clicked image position with small scale
      return {
        transform: `translate(${translateX}px, ${translateY}px) scale(0.2)`,
        transformOrigin: 'center center',
      };
    }

    return {};
  };

  return (
    <div
      className={`fixed inset-0 z-[9999] bg-black/95 backdrop-blur-sm transition-opacity duration-250 ${
        isClosing ? "opacity-0" : "opacity-100"
      }`}
      style={{ touchAction: 'none' }}
      onClick={handleClose}
      onTouchStart={(e) => { e.stopPropagation(); e.preventDefault(); }}
      onTouchMove={(e) => { e.stopPropagation(); e.preventDefault(); }}
      onTouchEnd={(e) => { e.stopPropagation(); e.preventDefault(); }}
    >
      {/* Content wrapper that moves with swipe */}
      <div
        ref={contentRef}
        className="fixed inset-0 flex items-center justify-center"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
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
        <div
          className="w-full h-full flex items-center justify-center"
          onClick={(e) => e.stopPropagation()}
        >
        <div
          className="w-full max-w-[90vw] md:max-w-[500px] aspect-[2.5/3.5] transition-all duration-250 ease-out"
          style={getInitialStyle()}
        >
          <Swiper
            modules={[Zoom]}
            initialSlide={initialIndex}
            spaceBetween={20}
            slidesPerView={1}
            zoom={{
              maxRatio: 4,
              minRatio: 1,
              toggle: true,
            }}
            speed={300}
            effect="slide"
            followFinger={true}
            threshold={10}
            touchRatio={1}
            shortSwipes={true}
            longSwipes={true}
            longSwipesRatio={0.35}
            longSwipesMs={300}
            onSwiper={setSwiperInstance}
            onSlideChange={(swiper) => setCurrentIndex(swiper.activeIndex)}
            className="w-full h-full [&_.swiper-button-next]:hidden [&_.swiper-button-prev]:hidden"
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
    </div>
  );
}

