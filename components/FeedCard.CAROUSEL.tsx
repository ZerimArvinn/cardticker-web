// BACKUP: New Carousel Design (Option 1)
// This is the card carousel preview design with horizontal scrolling cards
// To restore this design, copy this file to FeedCard.tsx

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
    if (typeof window !== 'undefined') {
      return window.innerWidth >= 768;
    }
    return false;
  });

  useEffect(() => {
    const checkDesktop = () => {
      const newIsDesktop = window.innerWidth >= 768;
      setIsDesktop(newIsDesktop);
    };

    checkDesktop();
    window.addEventListener("resize", checkDesktop);
    return () => window.removeEventListener("resize", checkDesktop);
  }, []);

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

  const calculateOfferedValue = () => {
    return post.offered_items.reduce((sum, item) => {
      return sum + (item.card?.current_price_cents || 0) * item.qty;
    }, 0);
  };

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

