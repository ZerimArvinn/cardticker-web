"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { getTrade, getCards, createProposal } from "@/lib/api";
import type { TradeDetail, Card, ProposalItemCreate } from "@/lib/types";
import { useAuth } from "@/contexts/AuthContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMoneyBill, faSquare, faGem, faLightbulb, faDiamond, faArrowRight, faInfoCircle, faExclamationTriangle, faCheckCircle, faLock, faCamera } from "@fortawesome/free-solid-svg-icons";
import { CardImageGallery } from "@/components/CardImageGallery";
import PhotoUpload from "@/components/PhotoUpload";

export default function ProposePage() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const slug = params.slug as string;
  const { user } = useAuth();
  const fromFeed = searchParams.get('from') === 'feed';

  const [trade, setTrade] = useState<TradeDetail | null>(null);
  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [offeredItems, setOfferedItems] = useState<ProposalItemCreate[]>([]);
  const [wantedItems, setWantedItems] = useState<ProposalItemCreate[]>([]);
  const [cashAmount, setCashAmount] = useState<string>("");
  const [offerType, setOfferType] = useState<"cash" | "cards" | "both" | null>(null);

  // Gallery state for viewing seller's card photos
  const [selectedCardIndex, setSelectedCardIndex] = useState<number | null>(null);

  // Photo upload state
  const [uploadingPhotoForIndex, setUploadingPhotoForIndex] = useState<number | null>(null);

  // Card selection state - track which cards from the listing the user wants to offer on
  const [selectedCardIndices, setSelectedCardIndices] = useState<Set<number>>(new Set());

  useEffect(() => {
    loadData();
  }, [slug]);

  // Redirect if user tries to propose on their own listing
  useEffect(() => {
    if (trade && user && trade.creator_user_id === user.sub) {
      router.push(`/t/${slug}`);
    }
  }, [trade, user, slug, router]);

  async function loadData() {
    try {
      const [tradeData, cardsData] = await Promise.all([getTrade(slug), getCards()]);
      setTrade(tradeData);
      setCards(cardsData);

      // Auto-select all cards by default
      if (tradeData.offered_items && tradeData.offered_items.length > 0) {
        const allIndices = new Set(tradeData.offered_items.map((_, index) => index));
        setSelectedCardIndices(allIndices);

        // Auto-populate wanted items from the trade's offered items
        const autoWantedItems: ProposalItemCreate[] = tradeData.offered_items.map(item => ({
          card_id: item.card_id,
          qty: item.qty,
          condition: item.condition,
          language: item.language
        }));
        setWantedItems(autoWantedItems);
      }
    } catch (err: any) {
      setError(err.message || "Failed to load data");
    } finally {
      setLoading(false);
    }
  }

  function addOfferedItem() {
    setOfferedItems([
      ...offeredItems,
      { card_id: "", qty: 1, condition: "NM", language: "EN" },
    ]);
  }

  function addWantedItem() {
    setWantedItems([
      ...wantedItems,
      { card_id: "", qty: 1, condition: "NM", language: "EN" },
    ]);
  }

  function removeOfferedItem(index: number) {
    setOfferedItems(offeredItems.filter((_, i) => i !== index));
  }

  function removeWantedItem(index: number) {
    setWantedItems(wantedItems.filter((_, i) => i !== index));
  }

  function updateOfferedItem(index: number, field: keyof ProposalItemCreate, value: any) {
    const updated = [...offeredItems];
    updated[index] = { ...updated[index], [field]: value };
    setOfferedItems(updated);
  }

  // Toggle card selection
  function toggleCardSelection(index: number) {
    const newSelection = new Set(selectedCardIndices);
    if (newSelection.has(index)) {
      newSelection.delete(index);
    } else {
      newSelection.add(index);
    }
    setSelectedCardIndices(newSelection);

    // Update wanted items to only include selected cards
    if (trade?.offered_items) {
      const selectedWantedItems: ProposalItemCreate[] = [];
      newSelection.forEach(idx => {
        const item = trade.offered_items[idx];
        if (item) {
          selectedWantedItems.push({
            card_id: item.card_id,
            qty: item.qty,
            condition: item.condition,
            language: item.language
          });
        }
      });
      setWantedItems(selectedWantedItems);
    }
  }

  // Select/deselect all cards
  function toggleSelectAll() {
    if (trade?.offered_items) {
      if (selectedCardIndices.size === trade.offered_items.length) {
        // Deselect all
        setSelectedCardIndices(new Set());
        setWantedItems([]);
      } else {
        // Select all
        const allIndices = new Set(trade.offered_items.map((_, index) => index));
        setSelectedCardIndices(allIndices);
        const allWantedItems: ProposalItemCreate[] = trade.offered_items.map(item => ({
          card_id: item.card_id,
          qty: item.qty,
          condition: item.condition,
          language: item.language
        }));
        setWantedItems(allWantedItems);
      }
    }
  }

  function updateWantedItem(index: number, field: keyof ProposalItemCreate, value: any) {
    const updated = [...wantedItems];
    updated[index] = { ...updated[index], [field]: value };
    setWantedItems(updated);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    // Validate based on offer type
    if (offerType === "cards" || offerType === "both") {
      if (offeredItems.length === 0) {
        setError("Please add at least one card to offer.");
        return;
      }
      if (offeredItems.some((item) => !item.card_id)) {
        setError("Please select a card for all items you're offering.");
        return;
      }
    }

    if (offerType === "cash" || offerType === "both") {
      if (!cashAmount || parseFloat(cashAmount) <= 0) {
        setError("Please enter a cash amount greater than $0.");
        return;
      }
    }

    if (!offerType) {
      setError("Please select what you'd like to offer.");
      return;
    }

    if (wantedItems.length === 0) {
      setError("The original listing has no cards. Cannot create a proposal.");
      return;
    }

    setSubmitting(true);

    try {
      const cashAmountCents = cashAmount ? Math.round(parseFloat(cashAmount) * 100) : undefined;

      const proposal = await createProposal(slug, {
        offered_items: offeredItems,
        wanted_items: wantedItems,
        cash_amount_cents: cashAmountCents,
      });

      router.push(`/p/${proposal.id}`);
    } catch (err: any) {
      setError(err.message || "Failed to create proposal");
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-orange-50 via-white to-red-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (error && !trade) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-orange-50 via-white to-red-50">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Error</h1>
          <p className="text-gray-600 mb-4">{error}</p>
          <Link href="/feed" className="text-orange-600 hover:text-orange-700 font-medium">
            Browse Feed
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-red-50 py-4 md:py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6 flex items-center justify-between">
          <Link href={fromFeed ? "/feed" : `/t/${slug}`} className="inline-flex items-center gap-2 text-orange-600 hover:text-orange-700 font-medium transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            {fromFeed ? "Back to Feed" : "Back to Trade"}
          </Link>

          {/* View Listing Button */}
          <Link
            href={`/t/${slug}`}
            className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-lg font-medium text-sm transition-colors border border-blue-200"
          >
            <FontAwesomeIcon icon={faInfoCircle} className="text-sm" />
            View Full Listing
          </Link>
        </div>

        {/* Header with Trade Summary */}
        <div className="mb-6">
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3">
            Make a Proposal
          </h1>

          {/* What You're Trading For - Summary Box with Card Preview */}
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 border-2 border-blue-200 shadow-md">
            <div className="flex items-center gap-2 mb-2">
              <FontAwesomeIcon icon={faInfoCircle} className="text-blue-600" />
              <h3 className="font-bold text-gray-900">You're Trading For:</h3>
            </div>
            <p className="text-sm text-gray-700 font-semibold mb-2">
              {trade?.title || "Trade Post"}
            </p>
            {trade?.notes && (
              <p className="text-xs text-gray-600 line-clamp-2 mb-3">{trade.notes}</p>
            )}

            {/* Card Preview Carousel with Selection */}
            {trade?.offered_items && trade.offered_items.length > 0 && (
              <div className="mt-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-gray-700">
                    {selectedCardIndices.size} of {trade.offered_items.length} {trade.offered_items.length === 1 ? 'card' : 'cards'} selected
                  </span>
                  <button
                    type="button"
                    onClick={toggleSelectAll}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-700 transition-colors"
                  >
                    {selectedCardIndices.size === trade.offered_items.length ? 'Deselect All' : 'Select All'}
                  </button>
                </div>
                <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1 scrollbar-thin scrollbar-thumb-blue-300 scrollbar-track-blue-100">
                  {trade.offered_items.map((item, index) => {
                    // Determine which image to show: user photo if available, otherwise stock image
                    const hasUserPhotos = item.user_photos && item.user_photos.length > 0;
                    const displayImage = hasUserPhotos ? item.user_photos[0].url : (item.card?.image_url || "/charizard.jpg");
                    const isSelected = selectedCardIndices.has(index);

                    return (
                      <div key={index} className="flex-shrink-0 w-20">
                        <div className="relative">
                          {/* Card Image - Click to view gallery */}
                          <button
                            type="button"
                            onClick={() => setSelectedCardIndex(index)}
                            className="w-full group cursor-pointer relative"
                          >
                            <div className={`relative aspect-[2.5/3.5] bg-gradient-to-br from-blue-100 to-indigo-100 rounded-lg overflow-hidden shadow-sm border-2 transition-all ${
                              isSelected
                                ? 'border-blue-600 shadow-md'
                                : 'border-gray-300 opacity-50 group-hover:border-blue-400 group-hover:opacity-75'
                            }`}>
                              <Image
                                src={displayImage}
                                alt={item.card?.name || "Card"}
                                fill
                                className="object-cover"
                                unoptimized
                              />
                              {/* Badge to indicate user photos */}
                              {hasUserPhotos && (
                                <div className="absolute top-1 right-1 bg-blue-600 text-white text-xs px-1.5 py-0.5 rounded-full font-bold shadow-sm">
                                  {item.user_photos.length}
                                </div>
                              )}
                            </div>
                          </button>

                          {/* Selection Checkbox - Separate clickable area */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleCardSelection(index);
                            }}
                            className={`absolute top-1 left-1 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all z-10 ${
                              isSelected
                                ? 'bg-blue-600 border-blue-600'
                                : 'bg-white/90 border-gray-400 hover:border-blue-500 hover:bg-white'
                            }`}
                          >
                            {isSelected && (
                              <FontAwesomeIcon icon={faCheckCircle} className="text-white text-xs" />
                            )}
                          </button>
                        </div>

                        <p className={`text-xs font-medium mt-1 truncate text-center transition-colors ${
                          isSelected ? 'text-gray-900' : 'text-gray-500'
                        }`}>
                          {item.card?.name || "Card"}
                        </p>
                        <p className="text-xs text-gray-500 text-center">
                          x{item.qty}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-100 text-red-800 rounded-lg border border-red-200 shadow-sm">
            <div className="flex items-start gap-2">
              <FontAwesomeIcon icon={faExclamationTriangle} className="text-red-600 mt-0.5" />
              <span className="text-sm">{error}</span>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Offer Type Selection */}
          <div className="bg-white/80 backdrop-blur-sm p-3 md:p-4 rounded-xl shadow-md border border-gray-200">
            <h2 className="text-lg md:text-xl font-bold text-gray-900 mb-3">
              What would you like to offer?
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setOfferType("cash")}
                className={`p-4 rounded-lg border-2 transition-all ${
                  offerType === "cash"
                    ? "border-green-500 bg-green-50 shadow-md"
                    : "border-gray-200 bg-white hover:border-green-300 hover:shadow-sm"
                }`}
              >
                <FontAwesomeIcon icon={faMoneyBill} className="text-3xl mb-1.5 text-green-600" />
                <div className="font-bold text-base text-gray-900">Cash Only</div>
                <div className="text-xs text-gray-600 mt-0.5">Offer money for the cards</div>
              </button>

              <button
                type="button"
                onClick={() => setOfferType("cards")}
                className={`p-4 rounded-lg border-2 transition-all ${
                  offerType === "cards"
                    ? "border-orange-500 bg-orange-50 shadow-md"
                    : "border-gray-200 bg-white hover:border-orange-300 hover:shadow-sm"
                }`}
              >
                <FontAwesomeIcon icon={faSquare} className="text-3xl mb-1.5 text-orange-600" />
                <div className="font-bold text-base text-gray-900">Cards Only</div>
                <div className="text-xs text-gray-600 mt-0.5">Trade your cards</div>
              </button>

              <button
                type="button"
                onClick={() => setOfferType("both")}
                className={`p-4 rounded-lg border-2 transition-all ${
                  offerType === "both"
                    ? "border-purple-500 bg-purple-50 shadow-md"
                    : "border-gray-200 bg-white hover:border-purple-300 hover:shadow-sm"
                }`}
              >
                <FontAwesomeIcon icon={faGem} className="text-3xl mb-1.5 text-purple-600" />
                <div className="font-bold text-base text-gray-900">Cash + Cards</div>
                <div className="text-xs text-gray-600 mt-0.5">Combine both offers</div>
              </button>
            </div>
          </div>

          {/* Cash Section - Show if cash or both */}
          {(offerType === "cash" || offerType === "both") && (
            <div className="bg-white/80 backdrop-blur-sm p-3 md:p-4 rounded-xl shadow-md border border-gray-200">
              <div className="flex items-center gap-2 mb-3">
                <FontAwesomeIcon icon={faMoneyBill} className="text-lg text-green-600" />
                <h2 className="text-lg md:text-xl font-bold text-gray-900">Cash Offer</h2>
              </div>

              <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg p-3 border-2 border-green-200">
                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                  How much cash are you offering?
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-base font-bold">$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={cashAmount}
                    onChange={(e) => setCashAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full pl-7 pr-3 py-2 text-base border-2 border-green-300 rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all font-semibold"
                  />
                </div>
                <p className="mt-1.5 text-xs text-gray-600 flex items-center gap-1.5">
                  <FontAwesomeIcon icon={faLightbulb} className="text-yellow-500 text-xs" />
                  <span>Enter the amount of cash you're willing to offer</span>
                </p>
              </div>
            </div>
          )}

          {/* Cards You're Offering - Show if cards or both */}
          {(offerType === "cards" || offerType === "both") && (
          <div className="bg-white/80 backdrop-blur-sm p-3 md:p-4 rounded-xl shadow-md border border-gray-200">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <FontAwesomeIcon icon={faSquare} className="text-lg text-orange-600" />
                <h2 className="text-lg md:text-xl font-bold text-gray-900">Your Offer</h2>
              </div>
              <span className="text-xs text-gray-500 bg-orange-100 px-2 py-0.5 rounded-full font-semibold">
                {offeredItems.length} {offeredItems.length === 1 ? 'card' : 'cards'}
              </span>
            </div>

            {/* Compact Card List */}
            {offeredItems.length > 0 ? (
              <div className="bg-white/80 backdrop-blur-sm rounded-lg p-3 border border-gray-200 mb-3">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-semibold text-gray-700">
                    {offeredItems.length} {offeredItems.length === 1 ? "Card" : "Cards"} Added
                  </h3>
                </div>
                <div className="space-y-1.5">
                  {offeredItems.map((item, index) => {
                    const selectedCard = cards.find(c => c.id === item.card_id);
                    return (
                      <div key={index} className="flex items-center justify-between text-xs py-1.5 px-2 bg-gray-50 rounded">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <span className="font-medium text-gray-900 truncate">
                            {item.qty}x {selectedCard?.name || "Unknown Card"}
                          </span>
                          <span className="text-gray-500">({item.condition})</span>
                          {item.user_photos && item.user_photos.length > 0 && (
                            <span className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">
                              {item.user_photos.length} photos
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <button
                            type="button"
                            onClick={() => setUploadingPhotoForIndex(index)}
                            className="text-blue-500 hover:text-blue-700 p-0.5"
                            title="Add Photos"
                          >
                            <FontAwesomeIcon icon={faCamera} className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeOfferedItem(index)}
                            className="text-red-500 hover:text-red-700 p-0.5"
                            title="Remove"
                          >
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="text-center py-8 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300 mb-3">
                <FontAwesomeIcon icon={faDiamond} className="text-3xl mb-2 text-gray-400" />
                <p className="text-gray-500 font-medium text-sm">No cards added yet</p>
                <p className="text-xs text-gray-400">Click the button below to add cards</p>
              </div>
            )}

            {/* Add Card Button */}
            <button
              type="button"
              onClick={addOfferedItem}
              className="w-full px-4 py-3 bg-gradient-to-r from-orange-500 to-red-500 text-white rounded-xl hover:from-orange-600 hover:to-red-600 transition-all shadow-md hover:shadow-lg font-semibold flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Add Card to Offer
            </button>
          </div>
          )}

          {/* Submit Section - Only show if offer type is selected */}
          {offerType && (
          <div className="bg-white/80 backdrop-blur-sm p-3 md:p-4 rounded-xl shadow-md border border-gray-200">
            <div className="flex flex-col sm:flex-row gap-2">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 px-4 py-3 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-lg font-bold text-base hover:from-green-600 hover:to-emerald-600 disabled:from-gray-400 disabled:to-gray-400 disabled:cursor-not-allowed shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <>
                    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Submitting...
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    Submit Proposal
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => router.push(fromFeed ? "/feed" : `/t/${slug}`)}
                className="px-4 py-3 bg-white text-gray-900 rounded-lg font-bold text-base hover:bg-gray-50 border-2 border-gray-300 hover:border-orange-400 transition-all shadow-sm hover:shadow-md"
              >
                Cancel
              </button>
            </div>

            {/* Helper Text */}
            <div className="mt-3 text-center text-xs text-gray-500">
              {offerType === "cash" && (!cashAmount || parseFloat(cashAmount) <= 0) ? (
                <p className="flex items-center justify-center gap-1.5">
                  <FontAwesomeIcon icon={faExclamationTriangle} className="text-orange-500" />
                  Enter a cash amount to continue
                </p>
              ) : (offerType === "cards" || offerType === "both") && offeredItems.length === 0 ? (
                <p className="flex items-center justify-center gap-1.5">
                  <FontAwesomeIcon icon={faExclamationTriangle} className="text-orange-500" />
                  Add at least one card to offer
                </p>
              ) : offerType === "both" && (!cashAmount || parseFloat(cashAmount) <= 0) ? (
                <p className="flex items-center justify-center gap-1.5">
                  <FontAwesomeIcon icon={faExclamationTriangle} className="text-orange-500" />
                  Enter a cash amount to continue
                </p>
              ) : (
                <p className="flex items-center justify-center gap-1.5 text-green-600">
                  <FontAwesomeIcon icon={faCheckCircle} className="text-green-600" />
                  Ready to submit your proposal!
                </p>
              )}
            </div>
          </div>
          )}
        </form>

        {/* Photo Upload Modal - For adding photos to proposal cards */}
        {uploadingPhotoForIndex !== null && offeredItems[uploadingPhotoForIndex] && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl p-4 max-w-md w-full max-h-[90vh] overflow-y-auto">
              <h3 className="text-lg font-bold mb-3">
                Add Photos for {cards.find(c => c.id === offeredItems[uploadingPhotoForIndex].card_id)?.name || "Card"}
              </h3>
              <PhotoUpload
                cardName={cards.find(c => c.id === offeredItems[uploadingPhotoForIndex].card_id)?.name || "Card"}
                photos={offeredItems[uploadingPhotoForIndex].user_photos || []}
                onChange={(photos) => {
                  updateOfferedItem(uploadingPhotoForIndex, "user_photos", photos);
                }}
                maxPhotos={5}
              />
              <button
                type="button"
                onClick={() => setUploadingPhotoForIndex(null)}
                className="mt-4 w-full px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded-lg font-medium"
              >
                Done
              </button>
            </div>
          </div>
        )}

        {/* Card Image Gallery Modal - For viewing seller's card photos */}
        {selectedCardIndex !== null && trade?.offered_items && trade.offered_items[selectedCardIndex] && (
          <CardImageGallery
            images={(() => {
              const item = trade.offered_items[selectedCardIndex];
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
              images.push({
                url: item.card?.image_url || "/charizard.jpg",
                label: "Stock Photo",
                isUserPhoto: false,
              });

              return images;
            })()}
            cardName={trade.offered_items[selectedCardIndex].card?.name || "Card"}
            onClose={() => setSelectedCardIndex(null)}
          />
        )}
      </div>
    </div>
  );
}

