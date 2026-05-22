"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import type { FeedPost } from "@/lib/types";
import { formatPrice } from "@/lib/api";

interface FeedCardProps {
  post: FeedPost;
  isExpanded: boolean;
  onToggleExpand: () => void;
  isActive: boolean;
}

export function FeedCard({ post, isExpanded, onToggleExpand, isActive }: FeedCardProps) {
  const [isDesktop, setIsDesktop] = useState(() => {
    // Initialize with actual window size to prevent flicker
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 768;
    }
    return false;
  });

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

  return (
    <div
      className={`
        w-full bg-white rounded-2xl shadow-2xl overflow-hidden
        transition-all duration-500 ease-in-out
        ${isActive ? "scale-100 opacity-100" : "scale-95 opacity-70"}
        max-w-md
      `}
    >
      {/* Header Section */}
      <div className="bg-gradient-to-r from-orange-50 via-white to-red-50 px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`px-4 py-2 rounded-full font-bold text-sm shadow-md ${getBadgeStyle()}`}>
              {getBadgeText()}
            </div>
            <div className="text-sm text-gray-600">
              📍 {post.geo.region}
            </div>
          </div>
          {post.quality_score !== null && (
            <div className="flex items-center gap-1 bg-yellow-100 px-3 py-1 rounded-full">
              <span className="text-yellow-600 font-bold text-sm">⭐ {post.quality_score}</span>
            </div>
          )}
        </div>
      </div>

      {/* Card Carousel - Offered Items */}
      <div className="px-6 py-4 bg-gradient-to-br from-orange-50 to-yellow-50">
        <div className="text-xs font-semibold text-orange-700 mb-2 uppercase tracking-wide">
          🎴 Offering ({post.offered_items.length} {post.offered_items.length === 1 ? 'card' : 'cards'})
        </div>
        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
          {post.offered_items.slice(0, 5).map((item, idx) => (
            <div
              key={`${post.post_id}-offer-${item.id}-${idx}`}
              className="flex-shrink-0 w-32 bg-white rounded-lg shadow-md hover:shadow-xl transition-all hover:scale-105"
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
              <div className="p-2">
                <div className="font-bold text-xs text-gray-900 truncate">
                  {item.card?.name || "Unknown"}
                </div>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-xs bg-gray-100 px-2 py-0.5 rounded text-gray-700">
                    {item.condition}
                  </span>
                  {item.card?.current_price_cents && (
                    <span className="text-xs font-semibold text-green-600">
                      ${(item.card.current_price_cents / 100).toFixed(0)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
          {post.offered_items.length > 5 && (
            <div className="flex-shrink-0 w-32 bg-gray-100 rounded-lg flex items-center justify-center">
              <div className="text-center text-gray-600">
                <div className="text-2xl font-bold">+{post.offered_items.length - 5}</div>
                <div className="text-xs">more</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Trade Arrow / Divider */}
      <div className="relative py-3 bg-gradient-to-r from-indigo-100 via-purple-100 to-blue-100">
        <div className="flex items-center justify-center gap-2">
          <div className="h-px flex-1 bg-gradient-to-r from-transparent via-indigo-400 to-indigo-400"></div>
          <div className="px-4 py-2 bg-white rounded-full shadow-md border-2 border-indigo-400">
            <span className="text-lg font-bold text-indigo-600">⬇️ WANTS IN RETURN</span>
          </div>
          <div className="h-px flex-1 bg-gradient-to-r from-indigo-400 via-indigo-400 to-transparent"></div>
        </div>
      </div>

      {/* Wanted Items Preview */}
      <div className="px-6 py-4 bg-gradient-to-br from-blue-50 to-indigo-50">
        {post.requested_items.length > 0 ? (
          <>
            <div className="text-xs font-semibold text-blue-700 mb-2 uppercase tracking-wide">
              💎 Requesting ({post.requested_items.length} {post.requested_items.length === 1 ? 'card' : 'cards'})
            </div>
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
              {post.requested_items.slice(0, 3).map((item, idx) => (
                <div
                  key={`${post.post_id}-want-${item.id}-${idx}`}
                  className="flex-shrink-0 w-28 bg-white rounded-lg shadow-md hover:shadow-xl transition-all hover:scale-105"
                >
                  {/* Card Image */}
                  <div className="relative aspect-[2.5/3.5] bg-gradient-to-br from-blue-100 to-indigo-100 rounded-t-lg overflow-hidden">
                    <Image
                      src={item.card?.image_url || "/charizard.jpg"}
                      alt={item.card?.name || "Pokemon Card"}
                      fill
                      className="object-cover"
                      unoptimized
                    />
                  </div>
                  {/* Card Info */}
                  <div className="p-2">
                    <div className="font-bold text-xs text-gray-900 truncate">
                      {item.card?.name || "Unknown"}
                    </div>
                    <div className="text-xs text-gray-600 mt-1">{item.condition}</div>
                  </div>
                </div>
              ))}
              {post.requested_items.length > 3 && (
                <div className="flex-shrink-0 w-28 bg-gray-100 rounded-lg flex items-center justify-center">
                  <div className="text-center text-gray-600">
                    <div className="text-xl font-bold">+{post.requested_items.length - 3}</div>
                    <div className="text-xs">more</div>
                  </div>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="text-center py-4 text-gray-500 text-sm">
            Open to offers
          </div>
        )}

        {/* Cash Amount */}
        {post.cash_adjustment && post.cash_adjustment > 0 && (
          <div className="mt-3 bg-green-100 border-2 border-green-400 rounded-lg p-3 flex items-center justify-between">
            <span className="text-sm font-semibold text-green-800">💵 Cash Included</span>
            <span className="text-lg font-bold text-green-600">{formatPrice(post.cash_adjustment)}</span>
          </div>
        )}
      </div>

      {/* Quick Stats Bar */}
      <div className="px-6 py-3 bg-gray-50 border-t border-gray-200">
        <div className="flex items-center justify-between text-xs">
          <div className="flex items-center gap-3">
            <span className="text-gray-600">
              🃏 {post.offered_items_count} ↔️ {post.requested_items_count}
            </span>
            {post.geo.domestic_only && (
              <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded font-semibold">
                📦 Domestic Only
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {calculateOfferedValue() > 0 && (
              <span className="text-green-600 font-bold">
                💰 ${(calculateOfferedValue() / 100).toFixed(0)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* CTA Button */}
      <div className="p-4 bg-white">
        <Link
          href={`/t/${post.share_slug}`}
          className={`
            block w-full py-4 text-center font-bold rounded-xl text-lg
            transition-all duration-300
            ${getBadgeStyle()}
            hover:shadow-lg hover:scale-105
          `}
        >
          {getCTAText()}
        </Link>
      </div>

    </div>
  );
}

