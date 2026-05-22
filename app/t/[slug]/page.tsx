"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Head from "next/head";
import Link from "next/link";
import Image from "next/image";
import { getTrade, getTradeProposals, markProposalViewed } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import type { TradeDetail, Proposal, TradeItem } from "@/lib/types";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSquare, faDiamond, faGem, faCommentDots, faMoneyBill, faEnvelope, faInbox, faUser, faArrowUp, faArrowDown, faLocationDot } from "@fortawesome/free-solid-svg-icons";
import { CardImageGallery } from "@/components/CardImageGallery";

export default function TradePage() {
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;
  const { user } = useAuth();

  const [trade, setTrade] = useState<TradeDetail | null>(null);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Gallery state
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [selectedCard, setSelectedCard] = useState<TradeItem | null>(null);
  const [sourceRect, setSourceRect] = useState<DOMRect | null>(null);

  // Check if current user is the owner
  // The backend should return creator_user_id as the Cognito sub (like it does in FeedPost)
  const isOwner = user && trade && trade.creator_user_id === user.sub;

  // Build gallery images from a card
  function buildGalleryImages(item: TradeItem) {
    const images = [];

    // Add user photos first if they exist
    if (item.user_photos && item.user_photos.length > 0) {
      images.push(...item.user_photos.map(photo => ({
        url: photo.url,
        label: photo.label || "Photo",
        isUserPhoto: true,
      })));
    }

    // Add stock image
    if (item.card?.image_url) {
      images.push({
        url: item.card.image_url,
        label: "Stock Photo",
        isUserPhoto: false,
      });
    }

    return images;
  }

  // Handle card click to open gallery
  function handleCardClick(item: TradeItem, e: React.MouseEvent) {
    e.stopPropagation();
    const target = e.currentTarget as HTMLElement;
    setSourceRect(target.getBoundingClientRect());
    setSelectedCard(item);
    setGalleryOpen(true);
  }

  useEffect(() => {
    loadTrade();
  }, [slug]);

  useEffect(() => {
    // Load proposals if user is owner
    if (isOwner) {
      loadProposals();
    }
  }, [isOwner]);

  async function loadTrade() {
    try {
      const data = await getTrade(slug);
      setTrade(data);
    } catch (err: any) {
      setError(err.message || "Failed to load trade");
    } finally {
      setLoading(false);
    }
  }

  async function loadProposals() {
    try {
      const data = await getTradeProposals(slug);
      setProposals(data);
    } catch (err: any) {
      console.error("Failed to load proposals:", err);
    }
  }

  async function copyShareLink() {
    const url = window.location.href;

    try {
      // Try modern clipboard API first
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } else {
        // Fallback for older browsers or insecure contexts
        const textArea = document.createElement('textarea');
        textArea.value = url;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();

        try {
          document.execCommand('copy');
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        } catch (err) {
          console.error('Fallback copy failed:', err);
          alert('Failed to copy link. Please copy manually: ' + url);
        } finally {
          document.body.removeChild(textArea);
        }
      }
    } catch (err) {
      console.error('Failed to copy link:', err);
      alert('Failed to copy link. Please copy manually: ' + url);
    }
  }

  async function handleProposalClick(proposal: Proposal) {
    // Mark as viewed if not already viewed
    if (!proposal.viewed_at) {
      try {
        await markProposalViewed(proposal.id);
        // Update local state
        setProposals(proposals.map(p =>
          p.id === proposal.id ? { ...p, viewed_at: new Date().toISOString() } : p
        ));
      } catch (err) {
        console.error("Failed to mark proposal as viewed:", err);
      }
    }
    // Navigate to proposal page
    router.push(`/p/${proposal.id}`);
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-orange-50 via-white to-red-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading trade...</p>
        </div>
      </div>
    );
  }

  if (error || !trade) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-orange-50 via-white to-red-50">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Trade Not Found</h1>
          <p className="text-gray-600 mb-4">{error}</p>
          <Link href="/feed" className="text-orange-600 hover:text-orange-700 font-medium">
            Browse Feed
          </Link>
        </div>
      </div>
    );
  }

  // Infer listing type from data
  const getListingType = () => {
    // If only offering cards for cash, it's a sale
    if (trade.offered_items.length > 0 && trade.wanted_items.length === 0 && trade.cash_amount_cents && trade.cash_amount_cents > 0) {
      return "sell";
    }
    // If only wanting cards and offering cash, it's a buy
    if (trade.wanted_items.length > 0 && trade.offered_items.length === 0 && trade.cash_amount_cents && trade.cash_amount_cents < 0) {
      return "buy";
    }
    // Otherwise it's a trade
    return "trade";
  };

  // Generate meta description
  const getMetaDescription = () => {
    const parts = [];
    const listingType = getListingType();

    if (listingType === "sell") {
      parts.push(`Selling ${trade.offered_items.length} card${trade.offered_items.length !== 1 ? 's' : ''}`);
      if (trade.cash_amount_cents && trade.cash_amount_cents > 0) {
        parts.push(`for $${(trade.cash_amount_cents / 100).toFixed(2)}`);
      }
    } else if (listingType === "buy") {
      parts.push(`Buying ${trade.wanted_items.length} card${trade.wanted_items.length !== 1 ? 's' : ''}`);
    } else {
      parts.push(`Trading ${trade.offered_items.length} card${trade.offered_items.length !== 1 ? 's' : ''}`);
    }

    if (trade.offered_items.length > 0) {
      const firstCard = trade.offered_items[0];
      parts.push(`including ${firstCard.card?.name || 'cards'}`);
    }

    return parts.join(' ');
  };

  // Get the best image for OG preview
  const getOgImage = () => {
    // Try to get first card's image
    if (trade.offered_items.length > 0 && trade.offered_items[0].card?.image_url) {
      return trade.offered_items[0].card.image_url;
    }
    // Fallback to default
    return "/charizard.jpg";
  };

  // Generate page title
  const getPageTitle = () => {
    if (trade.title) {
      return `${trade.title} - CardTicker`;
    }
    if (trade.offered_items.length > 0 && trade.offered_items[0].card?.name) {
      return `${trade.offered_items[0].card.name} - CardTicker`;
    }
    return "Trade Listing - CardTicker";
  };

  return (
    <>
      <Head>
        {/* Basic Meta Tags */}
        <title>{getPageTitle()}</title>
        <meta name="description" content={getMetaDescription()} />

        {/* Open Graph Tags */}
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="CardTicker" />
        <meta property="og:title" content={getPageTitle()} />
        <meta property="og:description" content={getMetaDescription()} />
        <meta property="og:image" content={getOgImage()} />
        <meta property="og:url" content={typeof window !== 'undefined' ? window.location.href : ''} />

        {/* Twitter Card Tags */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={getPageTitle()} />
        <meta name="twitter:description" content={getMetaDescription()} />
        <meta name="twitter:image" content={getOgImage()} />

        {/* Additional Meta */}
        {getListingType() === "sell" && trade.cash_amount_cents && trade.cash_amount_cents > 0 && (
          <>
            <meta property="og:price:amount" content={(trade.cash_amount_cents / 100).toFixed(2)} />
            <meta property="og:price:currency" content="USD" />
          </>
        )}
      </Head>

      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-red-50 py-6 md:py-8 px-4">
        <div className="max-w-md mx-auto">
        {/* Back Button */}
        <div className="mb-4">
          <Link href="/feed" className="inline-flex items-center gap-2 text-orange-600 hover:text-orange-700 font-medium transition-colors text-sm">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Feed
          </Link>
        </div>

        {/* Feed Card Style Container */}
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
          {/* Header - Social Media Style */}
          <div className="px-4 py-3 border-b border-gray-100">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center">
                  <span className="text-white font-bold text-sm">
                    {trade.creator_name ? trade.creator_name.charAt(0).toUpperCase() : "?"}
                  </span>
                </div>
                <div>
                  <p className="font-semibold text-gray-900 text-sm">
                    {isOwner ? "Your Listing" : (trade.creator_name || "Trader")}
                  </p>
                  <p className="text-xs text-gray-500">
                    {new Date(trade.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <button
                onClick={copyShareLink}
                className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors text-xs font-medium"
              >
                {copied ? "✓ Copied" : "Share"}
              </button>
            </div>

            {/* Title */}
            {trade.title && (
              <div className="mt-3">
                <h1 className="text-base font-bold text-gray-900">{trade.title}</h1>
              </div>
            )}

            {/* Notes */}
            {trade.notes && (
              <div className="mt-2">
                <p className="text-sm text-gray-700 leading-relaxed">{trade.notes}</p>
              </div>
            )}
          </div>

          {/* Offering Section - Feed Card Style */}
          <div className="px-6 py-4 bg-gradient-to-br from-orange-50 to-yellow-50">
            <div className="text-xs font-semibold text-orange-700 mb-3 uppercase tracking-wide flex items-center gap-2">
              <FontAwesomeIcon icon={faArrowUp} />
              <span>Offering ({trade.offered_items.length})</span>
            </div>
            {trade.offered_items.length === 0 ? (
              <div className="text-center py-6 text-gray-400">
                <FontAwesomeIcon icon={faDiamond} className="text-3xl mb-2" />
                <p className="text-xs">No cards offered</p>
              </div>
            ) : (
              <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                {trade.offered_items.map((item, idx) => (
                  <button
                    key={`offer-${item.id}-${idx}`}
                    type="button"
                    className="flex-shrink-0 w-32 bg-white rounded-lg shadow-md hover:shadow-xl transition-all hover:scale-105 cursor-pointer"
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
                      {/* Quantity badge */}
                      {item.qty > 1 && (
                        <div className="absolute top-1 right-1 bg-black/70 text-white text-xs font-bold px-2 py-0.5 rounded">
                          x{item.qty}
                        </div>
                      )}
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
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Requesting Section - Feed Card Style */}
          <div className="px-6 py-4 bg-gradient-to-br from-blue-50 to-indigo-50">
            {trade.wanted_items.length === 0 && !trade.cash_amount_cents ? (
              <>
                <div className="text-xs font-semibold text-blue-700 mb-3 uppercase tracking-wide flex items-center gap-2">
                  <FontAwesomeIcon icon={faArrowDown} />
                  <span>Looking For</span>
                </div>
                <div className="text-center py-6 text-gray-500 text-sm">
                  <FontAwesomeIcon icon={faCommentDots} className="text-3xl mb-2 text-gray-400" />
                  <p className="text-xs">Open to offers</p>
                </div>
              </>
            ) : (
              <>
                <div className="text-xs font-semibold text-blue-700 mb-3 uppercase tracking-wide flex items-center gap-2">
                  <FontAwesomeIcon icon={faArrowDown} />
                  <span>Requesting ({trade.wanted_items.length}{trade.cash_amount_cents && trade.cash_amount_cents > 0 ? ' + cash' : ''})</span>
                </div>
                <div className="space-y-3">
                  {trade.wanted_items.length > 0 && (
                    <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
                      {trade.wanted_items.map((item, idx) => (
                        <button
                          key={`want-${item.id}-${idx}`}
                          type="button"
                          className="flex-shrink-0 w-28 bg-white rounded-lg shadow-md hover:shadow-xl transition-all hover:scale-105 cursor-pointer"
                          onClick={(e) => handleCardClick(item, e)}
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
                            {/* Quantity badge */}
                            {item.qty > 1 && (
                              <div className="absolute top-1 right-1 bg-black/70 text-white text-xs font-bold px-2 py-0.5 rounded">
                                x{item.qty}
                              </div>
                            )}
                          </div>
                          {/* Card Info */}
                          <div className="p-2">
                            <div className="font-bold text-xs text-gray-900 truncate">
                              {item.card?.name || "Unknown"}
                            </div>
                            <div className="text-xs text-gray-600 mt-1">{item.condition}</div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                  {trade.cash_amount_cents && trade.cash_amount_cents > 0 && (
                    <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-4 border-2 border-green-200">
                      <div className="flex items-center gap-3">
                        <FontAwesomeIcon icon={faMoneyBill} className="text-3xl text-green-600" />
                        <div>
                          <p className="text-sm text-gray-600 font-medium">Cash</p>
                          <p className="text-2xl font-bold text-green-700">
                            ${(trade.cash_amount_cents / 100).toFixed(2)}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* CTA Button */}
          {!isOwner && (
            <div className="p-4 border-t border-gray-200">
              <Link
                href={`/t/${slug}/propose`}
                className="block w-full py-3 text-center font-bold rounded-xl text-base bg-gradient-to-r from-orange-500 to-red-500 text-white hover:from-orange-600 hover:to-red-600 transition-all shadow-lg hover:shadow-xl"
              >
                Make a Proposal
              </Link>
            </div>
          )}
        </div>

        {/* Proposals Section - Only for Owners */}
        {isOwner && proposals.length > 0 && (
          <div className="bg-white rounded-xl shadow-md p-4 border border-gray-200 mt-4">
            <div className="flex items-center gap-2 mb-3 pb-3 border-b border-gray-200">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-100 to-pink-100 flex items-center justify-center flex-shrink-0">
                <FontAwesomeIcon icon={faEnvelope} className="text-base text-purple-600" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold text-gray-900">Proposals Received</h2>
                <p className="text-xs text-gray-600">
                  {proposals.length} {proposals.length === 1 ? 'proposal' : 'proposals'}
                  {proposals.filter(p => !p.viewed_at).length > 0 && (
                    <span className="ml-2 px-2 py-0.5 bg-red-500 text-white text-xs font-bold rounded-full">
                      {proposals.filter(p => !p.viewed_at).length} new
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              {proposals.map((proposal) => (
                <div
                  key={proposal.id}
                  className={`relative rounded-lg p-3 border transition-all cursor-pointer group ${
                    !proposal.viewed_at
                      ? 'bg-gradient-to-br from-blue-50 to-purple-50 border-blue-300 hover:border-blue-400'
                      : 'bg-purple-50 border-purple-200 hover:border-purple-400'
                  }`}
                  onClick={() => handleProposalClick(proposal)}
                >
                  {/* Unread indicator dot */}
                  {!proposal.viewed_at && (
                    <div className="absolute top-2 right-2 w-3 h-3 bg-red-500 rounded-full animate-pulse" />
                  )}

                  <div className="flex items-center justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-purple-200 to-pink-200 flex items-center justify-center flex-shrink-0">
                          <FontAwesomeIcon icon={faUser} className="text-xs text-purple-700" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-gray-900 text-sm truncate">{proposal.proposer_name || 'Anonymous'}</p>
                            {!proposal.viewed_at && (
                              <span className="px-1.5 py-0.5 bg-red-500 text-white text-xs font-bold rounded">NEW</span>
                            )}
                          </div>
                          <p className="text-xs text-gray-500">
                            {new Date(proposal.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`px-2 py-1 rounded text-xs font-semibold ${
                        proposal.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                        proposal.status === 'accepted' ? 'bg-green-100 text-green-700' :
                        'bg-gray-100 text-gray-700'
                      }`}>
                        {proposal.status}
                      </span>
                      <svg className="w-4 h-4 text-gray-400 group-hover:text-purple-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Card Image Gallery Modal */}
      {galleryOpen && selectedCard && (
        <CardImageGallery
          images={buildGalleryImages(selectedCard)}
          cardName={selectedCard.card?.name || "Card"}
          onClose={() => setGalleryOpen(false)}
          sourceRect={sourceRect || undefined}
        />
      )}
    </div>
    </>
  );
}