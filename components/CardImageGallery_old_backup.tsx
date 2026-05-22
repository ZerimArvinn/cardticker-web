"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark, faChevronLeft, faChevronRight } from "@fortawesome/free-solid-svg-icons";
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Zoom } from 'swiper/modules';
import type { Swiper as SwiperType } from 'swiper';

// Import Swiper styles
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/zoom';

interface CardImage {
  url: string;
  label?: string; // e.g., "Front", "Back", "Corners"
  isUserPhoto?: boolean; // true if user uploaded, false if stock
}

interface CardImageGalleryProps {
  images: CardImage[];
  initialIndex?: number;
  cardName: string;
  onClose: () => void;
  sourceRect?: DOMRect; // Position of the clicked card for animation
}

export function CardImageGallery({ images, initialIndex = 0, cardName, onClose, sourceRect }: CardImageGalleryProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [isAnimating, setIsAnimating] = useState(true);
  const [isClosing, setIsClosing] = useState(false);
  const [swiperInstance, setSwiperInstance] = useState<SwiperType | null>(null);

  const currentImage = images[currentIndex];

  // Debug logging
  useEffect(() => {
    console.log('CardImageGallery mounted:', { cardName, images });
  }, []);

  // End opening animation after duration
  useEffect(() => {
    const timer = setTimeout(() => setIsAnimating(false), 250);
    return () => clearTimeout(timer);
  }, []);

  // Handle keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
      if (e.key === "ArrowLeft") handlePrevious();
      if (e.key === "ArrowRight") handleNext();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentIndex]);

  // Prevent body scroll and touch actions when modal is open
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    const originalTouchAction = document.body.style.touchAction;
    const originalPosition = document.body.style.position;

    document.body.style.overflow = "hidden";
    document.body.style.touchAction = "none";
    document.body.style.position = "fixed";
    document.body.style.width = "100%";

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.touchAction = originalTouchAction;
      document.body.style.position = originalPosition;
      document.body.style.width = "";
    };
  }, []);

  // Reset zoom when changing images
  const resetZoom = () => {
    setScale(1);
    setPositionX(0);
    setPositionY(0);
  };

  const handleNext = () => {
    if (currentIndex < images.length - 1) {
      setIsTransitioning(true);
      setCurrentIndex(currentIndex + 1);
      swipeOffsetRef.current = 0;
      if (carouselRef.current) {
        carouselRef.current.style.transform = 'translate3d(0, 0, 0)';
      }
      resetZoom();
      setTimeout(() => setIsTransitioning(false), 300);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setIsTransitioning(true);
      setCurrentIndex(currentIndex - 1);
      swipeOffsetRef.current = 0;
      if (carouselRef.current) {
        carouselRef.current.style.transform = 'translate3d(0, 0, 0)';
      }
      resetZoom();
      setTimeout(() => setIsTransitioning(false), 300);
    }
  };

  // Handle close with animation
  const handleClose = () => {
    setIsClosing(true);
    // Wait for animation to complete before actually closing
    setTimeout(() => {
      onClose();
    }, 250);
  };

  // Get distance between two touch points
  const getDistance = (touch1: React.Touch, touch2: React.Touch) => {
    const dx = touch1.clientX - touch2.clientX;
    const dy = touch1.clientY - touch2.clientY;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      // Pinch zoom start
      e.preventDefault();
      const distance = getDistance(e.touches[0], e.touches[1]);
      setInitialDistance(distance);
      setInitialScale(scale);
    } else if (e.touches.length === 1) {
      // Single touch - could be swipe or pan
      const touch = e.touches[0];
      setTouchStartYPos(touch.clientY);
      setSwipeDirection(null); // Reset swipe direction

      if (scale > 1) {
        // If zoomed, enable panning
        setIsPanning(true);
        setStartPanX(touch.clientX - positionX);
        setStartPanY(touch.clientY - positionY);
      } else {
        // If not zoomed, enable swipe - store touch immediately
        setTouchEnd(null);
        setTouchStart(touch.clientX);
        swipeOffsetRef.current = 0; // Reset offset at start
        if (carouselRef.current) {
          carouselRef.current.style.transform = 'translate3d(0, 0, 0)';
        }
      }
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && initialDistance) {
      // Pinch zoom - smooth and stable
      e.preventDefault();
      e.stopPropagation();

      const distance = getDistance(e.touches[0], e.touches[1]);
      const newScale = Math.max(1, Math.min(4, (distance / initialDistance) * initialScale));

      // Apply the new scale without adjusting position (prevents glitchy movement)
      setScale(newScale);

    } else if (e.touches.length === 1) {
      const touch = e.touches[0];
      const currentY = touch.clientY;
      const currentX = touch.clientX;
      const deltaY = currentY - touchStartYPos;
      const deltaX = touchStart ? currentX - touchStart : 0;

      if (isPanning && scale > 1) {
        // Pan the zoomed image
        e.preventDefault();
        e.stopPropagation();
        const newX = e.touches[0].clientX - startPanX;
        const newY = e.touches[0].clientY - startPanY;

        // Limit panning to image bounds (adjusted for scale)
        const maxPanX = (scale - 1) * 200;
        const maxPanY = (scale - 1) * 250;

        setPositionX(Math.max(-maxPanX, Math.min(maxPanX, newX)));
        setPositionY(Math.max(-maxPanY, Math.min(maxPanY, newY)));
      } else if (!isPanning && scale === 1) {
        // Determine swipe direction on first significant movement
        if (swipeDirection === null && (Math.abs(deltaX) > 10 || Math.abs(deltaY) > 10)) {
          // Lock to the dominant direction
          if (Math.abs(deltaX) > Math.abs(deltaY)) {
            setSwipeDirection('horizontal');
          } else {
            setSwipeDirection('vertical');
          }
        }

        // Only allow the locked direction to continue
        if (swipeDirection === 'vertical' && deltaY > 20) {
          // Swiping down to close
          e.preventDefault();
          setSwipeDownDistance(Math.min(deltaY, 400));
        } else if (swipeDirection === 'horizontal' && touchStart) {
          // Horizontal swipe gesture for navigation - show live feedback
          e.preventDefault();

          // Allow unlimited swipe distance for natural feel
          // Add resistance at edges with rubber-band effect
          let adjustedDeltaX = deltaX;

          // Apply resistance if swiping beyond available images
          if (deltaX > 0 && currentIndex === 0) {
            // Swiping right at first image - add resistance
            adjustedDeltaX = deltaX * 0.3;
          } else if (deltaX < 0 && currentIndex === images.length - 1) {
            // Swiping left at last image - add resistance
            adjustedDeltaX = deltaX * 0.3;
          }

          // Update DOM directly via ref - no React re-render!
          swipeOffsetRef.current = adjustedDeltaX;
          if (carouselRef.current) {
            carouselRef.current.style.transform = `translate3d(${adjustedDeltaX}px, 0, 0)`;
          }
          setTouchEnd(currentX);
        }
      }
    }
  };

  const handleTouchEnd = () => {
    setInitialDistance(null);
    setIsPanning(false);
    setSwipeDirection(null); // Reset swipe direction

    // Check if swipe down to close
    if (swipeDownDistance > 100) {
      handleClose();
      return;
    }

    // Reset swipe down distance
    setSwipeDownDistance(0);

    // Handle horizontal swipe only if not zoomed
    if (scale === 1 && touchStart && touchEnd) {
      const distance = touchStart - touchEnd;
      const swipeThreshold = 50; // Reduced from 80px to 50px for better responsiveness
      const isLeftSwipe = distance > swipeThreshold;
      const isRightSwipe = distance < -swipeThreshold;

      if (isLeftSwipe && currentIndex < images.length - 1) {
        // Swipe left to next - slide carousel exactly one image width
        setIsTransitioning(true);
        const imageWidth = typeof window !== 'undefined' ? Math.min(window.innerWidth * 0.9, 500) : 400;
        swipeOffsetRef.current = -imageWidth;
        if (carouselRef.current) {
          carouselRef.current.style.transition = 'transform 0.2s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
          carouselRef.current.style.transform = `translate3d(${-imageWidth}px, 0, 0)`;
        }
        setTimeout(() => {
          setIsTransitioning(false);
          setCurrentIndex(currentIndex + 1);
          swipeOffsetRef.current = 0;
          if (carouselRef.current) {
            carouselRef.current.style.transition = 'none';
            carouselRef.current.style.transform = 'translate3d(0, 0, 0)';
          }
          resetZoom();
        }, 200);
      } else if (isRightSwipe && currentIndex > 0) {
        // Swipe right to previous - slide carousel exactly one image width
        setIsTransitioning(true);
        const imageWidth = typeof window !== 'undefined' ? Math.min(window.innerWidth * 0.9, 500) : 400;
        swipeOffsetRef.current = imageWidth;
        if (carouselRef.current) {
          carouselRef.current.style.transition = 'transform 0.2s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
          carouselRef.current.style.transform = `translate3d(${imageWidth}px, 0, 0)`;
        }
        setTimeout(() => {
          setIsTransitioning(false);
          setCurrentIndex(currentIndex - 1);
          swipeOffsetRef.current = 0;
          if (carouselRef.current) {
            carouselRef.current.style.transition = 'none';
            carouselRef.current.style.transform = 'translate3d(0, 0, 0)';
          }
          resetZoom();
        }, 200);
      } else {
        // Didn't swipe far enough - spring back to center
        setIsTransitioning(true);
        swipeOffsetRef.current = 0;
        if (carouselRef.current) {
          carouselRef.current.style.transition = 'transform 0.2s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
          carouselRef.current.style.transform = 'translate3d(0, 0, 0)';
        }
        setTimeout(() => setIsTransitioning(false), 200);
      }
    } else {
      // Reset swipe offset with animation if no valid swipe
      setIsTransitioning(true);
      swipeOffsetRef.current = 0;
      if (carouselRef.current) {
        carouselRef.current.style.transition = 'transform 0.2s cubic-bezier(0.25, 0.46, 0.45, 0.94)';
        carouselRef.current.style.transform = 'translate3d(0, 0, 0)';
      }
      setTimeout(() => setIsTransitioning(false), 200);
    }
  };

  const handleImageClick = () => {
    if (scale > 1) {
      // If zoomed, reset to normal
      resetZoom();
    } else {
      // If normal, zoom to 2x
      setScale(2);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center"
      onClick={handleClose}
      onTouchStart={(e) => e.stopPropagation()}
      onTouchMove={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      onTouchEnd={(e) => e.stopPropagation()}
      style={{
        background: isClosing ? 'rgba(0, 0, 0, 0)' : 'rgba(0, 0, 0, 0.8)',
        backdropFilter: isClosing ? 'blur(0px)' : 'blur(10px)',
        touchAction: 'none',
        transition: isClosing ? 'background 0.25s ease-out, backdrop-filter 0.25s ease-out' : 'background 0.2s ease-out, backdrop-filter 0.2s ease-out',
      }}
    >
      {/* Close Button */}
      <button
        onClick={handleClose}
        className="absolute top-4 right-4 z-[10000] w-10 h-10 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md flex items-center justify-center transition-all hover:scale-110 active:scale-95 shadow-lg"
        style={{
          opacity: isClosing ? 0 : 1,
          transition: 'opacity 0.2s ease-out',
        }}
      >
        <FontAwesomeIcon icon={faXmark} className="text-white text-xl" />
      </button>

      {/* Main Content - Card Container */}
      <div
        className="relative w-full max-w-sm md:max-w-md mx-4"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        onTouchMove={(e) => e.stopPropagation()}
        onTouchEnd={(e) => e.stopPropagation()}
        style={{
          transform: isAnimating && sourceRect
            ? `translate(${sourceRect.left + sourceRect.width / 2 - window.innerWidth / 2}px, ${sourceRect.top + sourceRect.height / 2 - window.innerHeight / 2 + swipeDownDistance}px) scale(${sourceRect.width / 320})`
            : isClosing && sourceRect
              ? `translate(${sourceRect.left + sourceRect.width / 2 - window.innerWidth / 2}px, ${sourceRect.top + sourceRect.height / 2 - window.innerHeight / 2}px) scale(${sourceRect.width / 320})`
              : `translateY(${swipeDownDistance}px) scale(1)`,
          opacity: isAnimating ? 0 : isClosing ? 0 : Math.max(0.3, 1 - swipeDownDistance / 400),
          transition: isAnimating
            ? 'transform 0.25s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.25s ease-out'
            : isClosing
              ? 'transform 0.25s cubic-bezier(0.68, -0.55, 0.27, 1.55), opacity 0.25s ease-out'
              : swipeDownDistance === 0
                ? 'transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.2s ease-out'
                : 'none',
          touchAction: 'none',
        }}
      >
        {/* Card Image Container with shadow and rounded corners */}
        <div
          className="relative w-full aspect-[2.5/3.5] bg-gradient-to-br from-gray-900 to-black rounded-3xl shadow-2xl overflow-hidden border-2 border-white/20 touch-none"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onClick={handleImageClick}
        >
          {/* Carousel Container - holds all images side by side */}
          <div
            ref={carouselRef}
            style={{
              transform: 'translate3d(0, 0, 0)',
              willChange: 'transform',
            }}
            className="absolute inset-0 flex"
          >
            {/* Previous Image (left) */}
            {currentIndex > 0 && (
              <div className="absolute inset-0 w-full h-full" style={{ left: '-100%' }}>
                <Image
                  src={images[currentIndex - 1].url}
                  alt={`${cardName} - Previous`}
                  fill
                  className="object-contain"
                  unoptimized
                  priority
                  draggable={false}
                />
              </div>
            )}

            {/* Current Image (center) */}
            <div
              style={{
                transform: `translate3d(${positionX}px, ${positionY}px, 0) scale(${scale})`,
                transition: isPanning ? 'none' : isTransitioning ? 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)' : 'transform 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                WebkitTransform: `translate3d(${positionX}px, ${positionY}px, 0) scale(${scale})`,
              }}
              className="absolute inset-0 w-full h-full"
            >
              <Image
                src={currentImage.url}
                alt={`${cardName} - ${currentImage.label || "Photo"}`}
                fill
                className={`object-contain ${scale > 1 ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in"}`}
                unoptimized
                priority
                draggable={false}
              />
            </div>

            {/* Next Image (right) */}
            {currentIndex < images.length - 1 && (
              <div className="absolute inset-0 w-full h-full" style={{ left: '100%' }}>
                <Image
                  src={images[currentIndex + 1].url}
                  alt={`${cardName} - Next`}
                  fill
                  className="object-contain"
                  unoptimized
                  priority
                  draggable={false}
                />
              </div>
            )}
          </div>

          {/* Preload adjacent images (hidden, just for loading) */}
          <div className="hidden">
            {currentIndex > 1 && (
              <Image
                src={images[currentIndex - 2].url}
                alt="Preload"
                width={1}
                height={1}
                unoptimized
              />
            )}
            {currentIndex < images.length - 2 && (
              <Image
                src={images[currentIndex + 2].url}
                alt="Preload"
                width={1}
                height={1}
                unoptimized
              />
            )}
          </div>

          {/* Swipe Down Indicator - Top Center */}
          {scale === 1 && swipeDownDistance === 0 && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 w-10 h-1 bg-white/20 rounded-full" />
          )}

          {/* Photo Type Badge - Top Left */}
          <div className="absolute top-8 left-3 bg-black/50 backdrop-blur-md px-2.5 py-1 rounded-lg shadow-lg">
            <span className="text-white text-[11px] font-medium">
              {currentImage.isUserPhoto ? "📸 Seller" : "Stock"}
            </span>
          </div>

          {/* Photo Counter - Top Right (only if multiple images) */}
          {images.length > 1 && (
            <div className="absolute top-8 right-3 bg-black/50 backdrop-blur-md px-2.5 py-1 rounded-lg shadow-lg">
              <span className="text-white text-[11px] font-medium">
                {currentIndex + 1}/{images.length}
              </span>
            </div>
          )}

          {/* Dots Indicator - Bottom Center (only if multiple images) */}
          {images.length > 1 && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 bg-black/50 backdrop-blur-md px-3 py-2 rounded-full shadow-lg">
              {images.map((_, idx) => (
                <button
                  key={idx}
                  onClick={(e) => {
                    e.stopPropagation();
                    setCurrentIndex(idx);
                    resetZoom();
                  }}
                  className={`rounded-full transition-all ${
                    idx === currentIndex
                      ? "bg-white w-5 h-1.5"
                      : "bg-white/40 w-1.5 h-1.5 hover:bg-white/60"
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Navigation Arrows - Desktop Only */}
        {images.length > 1 && (
          <>
            <button
              onClick={handlePrevious}
              disabled={currentIndex === 0}
              className={`hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-sm items-center justify-center transition-all ${
                currentIndex === 0 ? "opacity-30 cursor-not-allowed" : ""
              }`}
            >
              <FontAwesomeIcon icon={faChevronLeft} className="text-white text-xl" />
            </button>

            <button
              onClick={handleNext}
              disabled={currentIndex === images.length - 1}
              className={`hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-sm items-center justify-center transition-all ${
                currentIndex === images.length - 1 ? "opacity-30 cursor-not-allowed" : ""
              }`}
            >
              <FontAwesomeIcon icon={faChevronRight} className="text-white text-xl" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}

