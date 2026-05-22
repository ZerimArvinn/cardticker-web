"use client";

import { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import type { FeedPost, TradeItemLite } from "@/lib/types";
import { formatPrice, getTradeItemPhotos } from "@/lib/api";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faHandshake, faEye, faLocationDot, faDollarSign, faArrowDown, faArrowUp, faTruck } from "@fortawesome/free-solid-svg-icons";
import { CardImageGallery } from "./CardImageGallery";

interface FeedCardProps {
  post: FeedPost;
  isExpanded: boolean;
  onToggleExpand: () => void;
  isActive: boolean;
  currentUserId?: string | null;
  index?: number;
  currentIndex?: number;
}

export function FeedCard({ post, isExpanded, onToggleExpand, isActive, currentUserId, index = 0, currentIndex = 0 }: FeedCardProps) {
  // Check if current user is the owner
  const isOwner = currentUserId && post.creator_user_id === currentUserId;

  // Preload images for current card and adjacent cards (within 1 index)
  const shouldPrioritize = Math.abs(index - currentIndex) <= 1;
  const [isDesktop, setIsDesktop] = useState(() => {
    // Initialize with actual window size to prevent flicker
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 768;
    }
    return false;
  });

  // Gallery state
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [selectedCard, setSelectedCard] = useState<TradeItemLite | null>(null);
  const [sourceRect, setSourceRect] = useState<DOMRect | null>(null);
  const [galleryImages, setGalleryImages] = useState<Array<{url: string; label?: string; isUserPhoto?: boolean}>>([]);
  const [loadingPhotos, setLoadingPhotos] = useState(false);

  // Build images array for gallery (lazy load user photos when gallery opens)
  const buildGalleryImages = useCallback(async (item: TradeItemLite) => {
    const images = [];

    // Start with stock image (available immediately)
    images.push({
      url: item.card?.image_url || "/charizard.jpg",
      label: "Stock Photo",
      isUserPhoto: false,
    });

    // Set initial images (just stock)
    setGalleryImages(images);

    // Lazy load user photos
    setLoadingPhotos(true);
    console.log('🔍 Fetching photos for item:', item.id);
    try {
      const photosData = await getTradeItemPhotos(item.id);
      console.log('📸 Photos received:', photosData);
      if (photosData.user_photos && photosData.user_photos.length > 0) {
        // Prepend user photos before stock image
        const userPhotoImages = photosData.user_photos.map(photo => ({
          url: photo.url,
          label: photo.label || "Photo",
          isUserPhoto: true,
        }));
        console.log('✅ Setting gallery images:', [...userPhotoImages, ...images]);
        setGalleryImages([...userPhotoImages, ...images]);
      } else {
        console.log('ℹ️ No user photos found, keeping stock image only');
      }
    } catch (error) {
      console.error("❌ Failed to load user photos:", error);
      // Keep just the stock image
    } finally {
      setLoadingPhotos(false);
    }
  }, []);

  // Close gallery when card becomes inactive (user scrolled to another post)
  useEffect(() => {
    if (!isActive && galleryOpen) {
      setGalleryOpen(false);
      setSelectedCard(null);
      setGalleryImages([]); // Clear images when closing
    }
  }, [isActive, galleryOpen]);

  // Detect desktop vs mobile
  useEffect(() => {
    const checkDesktop = () => {
      const newIsDesktop = window.innerWidth >= 768;
      setIsDesktop(newIsDesktop);
    };

    checkDesktop();
    window.addEventListener("resize", checkDesktop);
    return () => window.removeEventListener("resize", checkDesktop);
  }, []);

  // Handle card image click to open gallery
  const handleCardClick = useCallback(async (item: TradeItemLite, e: React.MouseEvent | React.TouchEvent) => {
    e.stopPropagation(); // Prevent feed scroll handlers from interfering
    e.preventDefault(); // Prevent default touch behavior

    // Get the position of the clicked card for animation
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();

    console.log('Card clicked:', item.card?.name, 'Position:', rect);
    setSelectedCard(item);
    setSourceRect(rect);
    setGalleryOpen(true);

    // Lazy load photos in the background
    await buildGalleryImages(item);
  }, [buildGalleryImages]);

  // Determine post type badge styling
  const getBadgeStyle = () => {
    switch (post.post_type) {
      case "TRADE":
        return "bg-gradient-to-r from-orange-500 to-red-500 text-white";
      case "SALE":
        return "bg-gradient-to-r from-green-500 to-emerald-500 text-white";
      case "WTB":
        return "bg-gradient-to-r from-blue-500 to-indigo-500 text-white";
    }
  };

  const getBadgeText = () => {
    switch (post.post_type) {
      case "TRADE":
        return "WTT";
      case "SALE":
        return "WTS";
      case "WTB":
        return "WTB";
    }
  };

  const getCTAText = () => {
    switch (post.post_type) {
      case "TRADE":
        return "Propose Trade";
      case "SALE":
        return "Buy Now";
      case "WTB":
        return "Make Offer";
    }
  };

  // Calculate total value of offered items
  const calculateOfferedValue = () => {
    return post.offered_items.reduce((sum, item) => {
      return sum + (item.card?.current_price_cents || 0) * item.qty;
    }, 0);
  };

  // Calculate total value of requested items
  const calculateRequestedValue = () => {
    return post.requested_items.reduce((sum, item) => {
      return sum + (item.card?.current_price_cents || 0) * item.qty;
    }, 0) + (post.cash_adjustment || 0);
  };

  // Mobile immersive view
  if (!isDesktop) {
    return (
      <div
        className={`
          relative w-full h-full overflow-hidden
          transition-all duration-500 ease-in-out
          ${isActive ? "opacity-100" : "opacity-70"}
        `}
      >
        {/* Background - Gradient based on listing type */}
        <div className="absolute inset-0">
          {post.post_type === "SALE" && (
            <div className="absolute inset-0 bg-gradient-to-br from-orange-600 via-red-600 to-pink-700"></div>
          )}
          {post.post_type === "WTB" && (
            <div className="absolute inset-0 bg-gradient-to-br from-green-600 via-emerald-600 to-teal-700"></div>
          )}
          {post.post_type === "TRADE" && (
            <div className="absolute inset-0 bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700"></div>
          )}
          {/* Subtle overlay for depth */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/20 via-transparent to-black/40"></div>
        </div>

        {/* Content Overlay */}
        <div className="relative h-full flex flex-col overflow-hidden feed-content">
          {/* Top Section - User Info & Badge */}
          <div className="feed-top-section flex-shrink-0 pt-20 px-4 pb-2 flex items-center justify-between transition-all duration-200">
            {/* Left: Avatar + Username */}
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 flex-shrink-0 rounded-full bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center text-white font-bold shadow-lg">
                {post.creator_name ? post.creator_name.charAt(0).toUpperCase() : "?"}
              </div>
              <div className="min-w-0">
                <div className="font-bold text-white text-sm drop-shadow-lg truncate">
                  {post.creator_name || "Anonymous"}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-white/90 drop-shadow">
                  <FontAwesomeIcon icon={faLocationDot} className="text-xs" />
                  <span>{post.geo.region}</span>
                </div>
              </div>
            </div>
            {/* Right: Post Type Badge */}
            <div className={`flex-shrink-0 px-3 py-1.5 rounded-full font-bold text-xs shadow-lg ${getBadgeStyle()}`}>
              {getBadgeText()}
            </div>
          </div>

          {/* Middle Section - Card Showcase (Scrollable) - Stays Centered */}
          <div className="flex-1 overflow-y-auto px-4 flex items-start justify-start pt-4">
            <div className="w-full max-w-sm">
              {/* Title */}
              {post.title && (
                <h2 className="text-xl font-bold text-white mb-3 drop-shadow-lg text-left line-clamp-2">
                  {post.title}
                </h2>
              )}

              {/* Main Card Grid */}
              <div className="grid grid-cols-3 gap-2 mb-3">
                {post.offered_items.slice(0, 6).map((item, idx) => (
                  <button
                    key={`${post.post_id}-offer-${item.id}-${idx}`}
                    type="button"
                    data-card-clickable="true"
                    className="relative aspect-[2.5/3.5] bg-white/10 backdrop-blur-sm rounded-xl overflow-hidden shadow-2xl border-2 border-white/20 cursor-pointer active:scale-95 transition-transform touch-manipulation"
                    onClick={(e) => handleCardClick(item, e)}
                    onTouchStart={(e) => e.stopPropagation()}
                    onTouchMove={(e) => e.stopPropagation()}
                    onTouchEnd={(e) => e.stopPropagation()}
                  >
                    <Image
                      src={item.card?.image_url || "/charizard.jpg"}
                      alt={item.card?.name || "Pokemon Card"}
                      fill
                      className="object-cover"
                      unoptimized
                    />
                    {/* Quantity badge */}
                    {item.qty > 1 && (
                      <div className="absolute top-1 right-1 bg-orange-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow">
                        x{item.qty}
                      </div>
                    )}
                  </button>
                ))}
                {post.offered_items.length > 6 && (
                  <div className="relative aspect-[2.5/3.5] bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center border-2 border-white/30">
                    <div className="text-center text-white">
                      <div className="text-3xl font-bold drop-shadow-lg">+{post.offered_items.length - 6}</div>
                      <div className="text-xs drop-shadow">more</div>
                    </div>
                  </div>
                )}
              </div>

            </div>
          </div>

          {/* Bottom Section - Description & Info */}
          <div className="flex-shrink-0 px-4 pb-4 space-y-2 pb-safe">
            {/* Value Display - Compact */}
            <div className="bg-white/10 backdrop-blur-md rounded-lg p-2 border border-white/20 shadow-lg">
              <div className="flex items-center justify-between">
                <div className="text-xs text-white/80">Total Value</div>
                <div className="text-lg font-bold text-white drop-shadow-lg">
                  {formatPrice(calculateOfferedValue())}
                </div>
              </div>
              {post.cash_adjustment && post.cash_adjustment > 0 && (
                <div className="flex items-center justify-end gap-1 mt-1">
                  <FontAwesomeIcon icon={faDollarSign} className="text-green-400 text-xs" />
                  <span className="text-white font-bold text-xs">+ {formatPrice(post.cash_adjustment)}</span>
                </div>
              )}
            </div>

            {/* Description */}
            {post.notes && (
              <div className="bg-black/40 backdrop-blur-md rounded-lg p-2 border border-white/10">
                <p className="text-white text-xs leading-relaxed line-clamp-2">
                  {post.notes}
                </p>
              </div>
            )}

            {/* Looking For - Compact */}
            <div className="bg-black/40 backdrop-blur-md rounded-lg p-2 border border-white/10">
              <div className="text-white/70 text-xs mb-0.5">Looking for:</div>
              <div className="text-white font-semibold text-xs line-clamp-1">
                {post.summary.requesting || "Open to offers"}
              </div>
            </div>
          </div>

          {/* Floating Action Buttons - Bottom Right */}
          <div className="absolute bottom-6 right-4 flex flex-col gap-3">
            <Link
              href={isOwner ? `/t/${post.share_slug}` : `/t/${post.share_slug}/propose?from=feed`}
              className={`
                w-14 h-14 rounded-full flex items-center justify-center
                transition-all duration-300 shadow-2xl
                ${isOwner
                  ? "bg-gray-600/90 backdrop-blur-md text-white border-2 border-white/30"
                  : "bg-gradient-to-br from-orange-500 to-red-600 text-white border-2 border-white/30"
                }
                active:scale-90 hover:scale-110
              `}
            >
              <FontAwesomeIcon icon={isOwner ? faEye : faHandshake} className="text-xl" />
            </Link>
          </div>
        </div>

        {/* Card Image Gallery Modal - Mobile */}
        {galleryOpen && selectedCard && (
          <CardImageGallery
            images={galleryImages}
            cardName={selectedCard.card?.name || "Card"}
            onClose={() => setGalleryOpen(false)}
            sourceRect={sourceRect || undefined}
          />
        )}
      </div>
    );
  }

  // Desktop view (keep existing design)
  return (
    <div
      className={`
        w-full bg-white rounded-2xl shadow-2xl overflow-hidden
        transition-all duration-500 ease-in-out
        ${isActive ? "scale-100 opacity-100" : "scale-95 opacity-70"}
        ${isDesktop && isActive ? "max-w-5xl flex" : "max-w-md"}
      `}
    >
      {/* Left Side - Main Card Preview */}
      <div className={`${isDesktop && isActive ? "w-1/2" : "w-full"} flex flex-col`}>
        {/* Header Section - Social Media Style */}
        <div className="px-4 py-3 border-b border-gray-100">
          <div className="flex items-center justify-between">
            {/* Left: Avatar + Username + Time */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center text-white font-bold text-sm">
                {post.creator_name ? post.creator_name.charAt(0).toUpperCase() : "?"}
              </div>
              <div>
                <div className="font-semibold text-gray-900 text-sm">
                  {post.creator_name || "Anonymous"}
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <FontAwesomeIcon icon={faLocationDot} className="text-xs" />
                  <span>{post.geo.region}</span>
                  <span>•</span>
                  <span>{new Date(post.created_at).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
            {/* Right: Post Type Badge */}
            <div className={`px-3 py-1.5 rounded-full font-bold text-xs shadow-sm ${getBadgeStyle()}`}>
              {getBadgeText()}
            </div>
          </div>
          {/* Title */}
          {post.title && (
            <h3 className="mt-2 font-semibold text-gray-900 text-base line-clamp-2">{post.title}</h3>
          )}
        </div>

        {/* Card Carousel - Offered Items */}
        <div className="px-6 py-3 bg-gradient-to-br from-orange-50 to-yellow-50">
          <div className="text-xs font-semibold text-orange-700 mb-2 uppercase tracking-wide flex items-center gap-2">
            <FontAwesomeIcon icon={faArrowUp} />
            <span>Offering ({post.offered_items.length})</span>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
            {post.offered_items.slice(0, 4).map((item, idx) => (
              <div
                key={`${post.post_id}-offer-${item.id}-${idx}`}
                className="flex-shrink-0 w-24 bg-white rounded-lg shadow-md hover:shadow-xl transition-all hover:scale-105 cursor-pointer"
                onClick={(e) => handleCardClick(item, e)}
              >
                {/* Card Image */}
                <div className="relative aspect-[2.5/3.5] bg-gradient-to-br from-yellow-100 to-orange-100 rounded-t-lg overflow-hidden">
                  <Image
                    src={item.card?.image_url || "/charizard.jpg"}
                    alt={item.card?.name || "Pokemon Card"}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                </div>
                {/* Card Info */}
                <div className="p-1.5">
                  <div className="font-bold text-xs text-gray-900 truncate">
                    {item.card?.name || "Unknown"}
                  </div>
                  <div className="flex items-center justify-between mt-0.5">
                    <span className="text-xs bg-gray-100 px-1.5 py-0.5 rounded text-gray-700">
                      {item.condition}
                    </span>
                  </div>
                </div>
              </div>
            ))}
            {post.offered_items.length > 4 && (
              <div className="flex-shrink-0 w-24 bg-gray-100 rounded-lg flex items-center justify-center">
                <div className="text-center text-gray-600">
                  <div className="text-xl font-bold">+{post.offered_items.length - 4}</div>
                  <div className="text-xs">more</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Caption Section - Social Media Style */}
        <div className="px-4 py-3 bg-white">
          {/* Notes/Description as caption */}
          {post.notes && (
            <p className="text-sm text-gray-800 mb-2 line-clamp-2">
              {post.notes}
            </p>
          )}
          {/* Looking for section */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm text-gray-500">Looking for:</span>
            <span className="text-sm font-medium text-gray-900">
              {post.summary.requesting || "Open to offers"}
            </span>
            {post.cash_adjustment && post.cash_adjustment > 0 && (
              <span className="inline-flex items-center gap-1 bg-green-100 px-2 py-0.5 rounded-full text-xs font-semibold text-green-700">
                + {formatPrice(post.cash_adjustment)}
              </span>
            )}
          </div>
        </div>

        {/* Mobile Expand/Collapse Button */}
        {!isDesktop && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              e.preventDefault();
              onToggleExpand();
            }}
            className="w-full px-6 py-5 text-base text-orange-600 hover:text-orange-700 active:bg-orange-50 font-semibold transition-colors border-t border-gray-200 bg-white touch-manipulation"
          >
            {isExpanded ? "Hide details ▴" : "View details ▾"}
          </button>
        )}

        {/* Mobile Expanded Content */}
        {!isDesktop && isExpanded && (
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 max-h-64 overflow-y-auto">
            <div className="space-y-4">
              {/* Requested Items */}
              {post.requested_items.length > 0 && (
                <div>
                  <div className="text-xs font-semibold text-gray-700 mb-2">Requested Items:</div>
                  <div className="space-y-2">
                    {post.requested_items.map((item, idx) => (
                      <div key={`${post.post_id}-mobile-req-${item.id}-${idx}`} className="flex items-center gap-2 bg-white p-2 rounded-lg">
                        <div className="relative w-12 h-16 flex-shrink-0 bg-gradient-to-br from-blue-100 to-indigo-100 rounded overflow-hidden">
                          <Image
                            src={item.card?.image_url || "/charizard.jpg"}
                            alt={item.card?.name || "Card"}
                            fill
                            className="object-cover"
                            unoptimized
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-xs text-gray-900 truncate">{item.card?.name || "Unknown"}</div>
                          <div className="text-xs text-gray-600">{item.condition} • Qty: {item.qty}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* CTA Button - Mobile */}
        {!isDesktop && (
          <div className="p-4 bg-white border-t border-gray-200">
            <Link
              href={isOwner ? `/t/${post.share_slug}` : `/t/${post.share_slug}/propose?from=feed`}
              className={`
                block w-full py-3 text-center font-bold rounded-xl text-base
                transition-all duration-300
                ${isOwner ? "bg-gray-500 text-white" : getBadgeStyle()}
                hover:shadow-lg hover:scale-105
              `}
            >
              {isOwner ? "View Your Listing" : getCTAText()}
            </Link>
          </div>
        )}
      </div>

      {/* Right Side - Expanded Details (Desktop Only) */}
      {isDesktop && isActive && (
        <div className="w-1/2 bg-gradient-to-br from-gray-50 to-white p-6 overflow-y-auto animate-slideInRight border-l border-gray-200 max-h-[80vh]">
          <h3 className="text-xl font-bold text-gray-900 mb-4">Item Details</h3>

          {/* Offered Items */}
          {post.offered_items.length > 0 && (
            <div className="mb-6">
              <div className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                <FontAwesomeIcon icon={faArrowUp} className="text-orange-600" />
                <span>Items Offered</span>
              </div>
              <div className="space-y-3">
                {post.offered_items.map((item, idx) => (
                  <div key={`${post.post_id}-desktop-offered-${item.id}-${idx}`} className="flex items-center gap-3 p-3 bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow">
                    <div className="relative w-16 h-24 flex-shrink-0 bg-gradient-to-br from-yellow-100 to-orange-100 rounded overflow-hidden">
                      <Image
                        src={item.card?.image_url || "/charizard.jpg"}
                        alt={item.card?.name || "Card"}
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    </div>
                    <div className="flex-1">
                      <div className="font-semibold text-gray-900">{item.card?.name || "Unknown Card"}</div>
                      <div className="text-sm text-gray-600">Condition: {item.condition}</div>
                      <div className="text-sm text-gray-500">Qty: {item.qty}</div>
                      {item.card?.current_price_cents && (
                        <div className="text-sm font-semibold text-green-600 mt-1">
                          ${(item.card.current_price_cents / 100).toFixed(2)}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Requested Items */}
          {post.requested_items.length > 0 && (
            <div className="mb-6">
              <div className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                <FontAwesomeIcon icon={faArrowDown} className="text-blue-600" />
                <span>Items Requested</span>
              </div>
              <div className="space-y-3">
                {post.requested_items.map((item, idx) => (
                  <div key={`${post.post_id}-desktop-requested-${item.id}-${idx}`} className="flex items-center gap-3 p-3 bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow">
                    <div className="relative w-16 h-24 flex-shrink-0 bg-gradient-to-br from-blue-100 to-indigo-100 rounded overflow-hidden">
                      <Image
                        src={item.card?.image_url || "/charizard.jpg"}
                        alt={item.card?.name || "Card"}
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    </div>
                    <div className="flex-1">
                      <div className="font-semibold text-gray-900">{item.card?.name || "Unknown Card"}</div>
                      <div className="text-sm text-gray-600">Condition: {item.condition}</div>
                      <div className="text-sm text-gray-500">Qty: {item.qty}</div>
                      {item.card?.current_price_cents && (
                        <div className="text-sm font-semibold text-green-600 mt-1">
                          ${(item.card.current_price_cents / 100).toFixed(2)}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Cash Adjustment */}
          {post.cash_adjustment && post.cash_adjustment > 0 && (
            <div className="mb-6 p-4 bg-green-50 rounded-lg border border-green-200">
              <div className="text-sm font-semibold text-green-800 mb-1">Cash Adjustment</div>
              <div className="text-2xl font-bold text-green-600">{formatPrice(post.cash_adjustment)}</div>
            </div>
          )}

          {/* Stats */}
          <div className="mb-6 p-4 bg-gray-100 rounded-lg">
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Offered Value:</span>
                <span className="font-semibold text-gray-900">${(calculateOfferedValue() / 100).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Requested Value:</span>
                <span className="font-semibold text-gray-900">${(calculateRequestedValue() / 100).toFixed(2)}</span>
              </div>
              {post.geo.domestic_only && (
                <div className="pt-2 border-t border-gray-300">
                  <span className="inline-flex items-center gap-1.5 bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs font-semibold">
                    <FontAwesomeIcon icon={faTruck} />
                    <span>Domestic Only</span>
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* CTA Button - Desktop */}
          <Link
            href={isOwner ? `/t/${post.share_slug}` : `/t/${post.share_slug}/propose?from=feed`}
            className={`
              block w-full py-4 text-center font-bold rounded-xl text-lg
              transition-all duration-300
              ${isOwner ? "bg-gray-500 text-white" : getBadgeStyle()}
              hover:shadow-lg hover:scale-105
            `}
          >
            {isOwner ? "View Your Listing" : getCTAText()}
          </Link>
        </div>
      )}

      {/* Card Image Gallery Modal */}
      {galleryOpen && selectedCard && (
        <CardImageGallery
          images={galleryImages}
          cardName={selectedCard.card?.name || "Card"}
          onClose={() => setGalleryOpen(false)}
          sourceRect={sourceRect || undefined}
        />
      )}
    </div>
  );
}

