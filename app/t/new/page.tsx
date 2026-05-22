"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { getCards, createTrade } from "@/lib/api";
import type { Card, TradeItemCreate } from "@/lib/types";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSquare, faMoneyBill, faWandSparkles, faDollarSign, faHandHoldingDollar, faArrowRightArrowLeft } from "@fortawesome/free-solid-svg-icons";
import PhotoUpload from "@/components/PhotoUpload";

interface SelectedCard extends TradeItemCreate {
  card?: Card;
  current_price_cents?: number;
  price_percentage?: number; // Percentage of market value (e.g., 85 for 85%)
}

export default function NewTradePage() {
  const router = useRouter();
  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [offeredItems, setOfferedItems] = useState<SelectedCard[]>([]);
  const [wantedItems, setWantedItems] = useState<SelectedCard[]>([]);
  const [cashAmount, setCashAmount] = useState<number>(0);
  const [cashPercentage, setCashPercentage] = useState<number>(100); // Percentage of total wanted cards value
  const [listingType, setListingType] = useState<"trade" | "sell" | "buy">("trade");

  const [searchQuery, setSearchQuery] = useState("");
  const [showCardPicker, setShowCardPicker] = useState<"offered" | "wanted" | null>(null);
  const [offeredCollapsed, setOfferedCollapsed] = useState(false);
  const [wantedCollapsed, setWantedCollapsed] = useState(false);

  useEffect(() => {
    loadCards();
  }, []);

  async function loadCards() {
    try {
      const data = await getCards();
      setCards(data);
    } catch (err) {
      setError("Failed to load cards. Make sure the API is running.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  async function addCard(card: Card, type: "offered" | "wanted") {
    // Fetch current price for the card
    // TODO: This will need a backend endpoint to get latest price
    // For now, we'll use a placeholder
    const mockPrice = Math.floor(Math.random() * 10000) + 1000; // Random price between $10-$110

    const selectedCard: SelectedCard = {
      card_id: card.id,
      qty: 1,
      condition: "NM",
      language: "EN",
      card: card,
      current_price_cents: mockPrice,
      price_percentage: 100, // Default to 100% of market value
    };

    if (type === "offered") {
      setOfferedItems([...offeredItems, selectedCard]);
    } else {
      setWantedItems([...wantedItems, selectedCard]);
    }
    setShowCardPicker(null);
    setSearchQuery("");
  }

  function removeOfferedItem(index: number) {
    setOfferedItems(offeredItems.filter((_, i) => i !== index));
  }

  function removeWantedItem(index: number) {
    setWantedItems(wantedItems.filter((_, i) => i !== index));
  }

  function updateOfferedItem(index: number, field: keyof SelectedCard, value: any) {
    const updated = [...offeredItems];
    updated[index] = { ...updated[index], [field]: value };
    setOfferedItems(updated);
  }

  function updateWantedItem(index: number, field: keyof SelectedCard, value: any) {
    const updated = [...wantedItems];
    updated[index] = { ...updated[index], [field]: value };
    setWantedItems(updated);
  }

  function calculatePrice(priceCents: number, percentage: number): number {
    return Math.round((priceCents * percentage) / 100);
  }

  // Calculate total market value of offered cards (what you're selling)
  function calculateOfferedCardsTotal(): number {
    return offeredItems.reduce((total, item) => {
      const cardPrice = item.current_price_cents || 0;
      return total + (cardPrice * item.qty);
    }, 0);
  }

  // Calculate cash amount based on percentage of offered cards total
  function calculateCashFromPercentage(): number {
    const offeredTotal = calculateOfferedCardsTotal();
    return Math.round((offeredTotal * cashPercentage) / 100);
  }

  // Update cash percentage when user changes slider
  function handleCashPercentageChange(percentage: number) {
    setCashPercentage(percentage);
  }

  const filteredCards = cards.filter((card) =>
    card.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    card.set_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    // Validate title and notes
    if (!title.trim()) {
      setError("Please add a title for your listing.");
      return;
    }

    if (!notes.trim()) {
      setError("Please add a description for your listing.");
      return;
    }

    // Validate based on listing type
    if (listingType === "sell" || listingType === "trade") {
      if (offeredItems.length === 0) {
        setError("Please add at least one card you're offering.");
        return;
      }
    }

    if (listingType === "buy" || listingType === "trade") {
      if (wantedItems.length === 0 && cashAmount === 0) {
        setError("Please add cards you want or specify a cash amount.");
        return;
      }
    }

    // For sell listings, check if they want anything in return (cards or cash)
    const cashFromPercentage = calculateCashFromPercentage();
    if (listingType === "sell" && wantedItems.length === 0 && cashFromPercentage === 0) {
      setError("Please specify what you want in return (cards or cash).");
      return;
    }

    setSubmitting(true);

    try {
      // Calculate final cash amount in cents
      const finalCashCents = calculateCashFromPercentage();

      // Clean up the items - remove extra fields that backend doesn't expect
      const cleanOfferedItems = offeredItems.map(item => ({
        card_id: item.card_id,
        qty: item.qty,
        condition: item.condition,
        language: item.language,
        user_photos: item.user_photos,
      }));

      const cleanWantedItems = wantedItems.map(item => ({
        card_id: item.card_id,
        qty: item.qty,
        condition: item.condition,
        language: item.language,
        user_photos: item.user_photos,
      }));

      // Map listing type to post_type
      const postTypeMap: Record<string, "TRADE" | "SALE" | "WTB"> = {
        buy: "WTB",
        sell: "SALE",
        trade: "TRADE",
      };

      const trade = await createTrade({
        title: title.trim(),
        notes: notes.trim(),
        cash_amount_cents: finalCashCents > 0 ? finalCashCents : undefined,
        post_type: postTypeMap[listingType],
        offered_items: cleanOfferedItems,
        wanted_items: cleanWantedItems,
      });

      router.push(`/t/${trade.share_slug}`);
    } catch (err: any) {
      setError(err.message || "Failed to create listing");
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white dark:bg-gray-950">
        <div className="text-xl text-gray-600 dark:text-gray-400">Loading cards...</div>
      </div>
    );
  }

  // Get theme colors based on listing type
  const getThemeColors = () => {
    switch (listingType) {
      case "trade":
        return {
          gradient: "from-orange-600 to-red-600",
          bgGradient: "rgba(255, 200, 100, 0.3)",
          bgGradient2: "rgba(255, 100, 150, 0.3)",
          text: "text-orange-600 dark:text-orange-400",
          hoverBorder: "hover:border-orange-500",
          sectionBg: "from-orange-50 to-red-50 dark:from-orange-950/20 dark:to-red-950/20",
          sectionBorder: "border-orange-200 dark:border-orange-900/50",
          buttonGradient: "from-orange-600 to-red-600",
          buttonHover: "hover:from-orange-700 hover:to-red-700",
          emptyBorder: "border-orange-300 dark:border-orange-800",
          focusRing: "focus:ring-orange-500"
        };
      case "sell":
        return {
          gradient: "from-green-600 to-emerald-600",
          bgGradient: "rgba(100, 255, 150, 0.3)",
          bgGradient2: "rgba(50, 200, 100, 0.3)",
          text: "text-green-600 dark:text-green-400",
          hoverBorder: "hover:border-green-500",
          sectionBg: "from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20",
          sectionBorder: "border-green-200 dark:border-green-900/50",
          buttonGradient: "from-green-600 to-emerald-600",
          buttonHover: "hover:from-green-700 hover:to-emerald-700",
          emptyBorder: "border-green-300 dark:border-green-800",
          focusRing: "focus:ring-green-500"
        };
      case "buy":
        return {
          gradient: "from-blue-600 to-indigo-600",
          bgGradient: "rgba(100, 150, 255, 0.3)",
          bgGradient2: "rgba(150, 100, 255, 0.3)",
          text: "text-blue-600 dark:text-blue-400",
          hoverBorder: "hover:border-blue-500",
          sectionBg: "from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20",
          sectionBorder: "border-blue-200 dark:border-blue-900/50",
          buttonGradient: "from-blue-600 to-indigo-600",
          buttonHover: "hover:from-blue-700 hover:to-indigo-700",
          emptyBorder: "border-blue-300 dark:border-blue-800",
          focusRing: "focus:ring-blue-500"
        };
    }
  };

  const theme = getThemeColors();

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-red-50 relative overflow-hidden">
      {/* Holographic background - animates based on listing type */}
      <div className="absolute inset-0 opacity-10 transition-all duration-700" style={{
        background: `
          radial-gradient(circle at 20% 50%, ${theme.bgGradient} 0%, transparent 50%),
          radial-gradient(circle at 80% 80%, ${theme.bgGradient2} 0%, transparent 50%),
          radial-gradient(circle at 40% 20%, rgba(150, 200, 255, 0.3) 0%, transparent 50%)
        `
      }}></div>

      <div className="relative z-10 py-6 px-4 max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => router.push("/feed")}
            className={`${theme.text} hover:opacity-70 mb-3 flex items-center gap-2 transition-colors duration-300 font-medium text-sm`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Feed
          </button>
          <h1 className="text-3xl font-bold text-gray-900 mb-1">
            Create Listing
          </h1>
          <p className="text-gray-600 text-sm">
            Trade, sell, or buy Pokémon cards
          </p>
        </div>

        {/* Listing Type Selector - Compact Pills */}
        <div className="mb-6">
          <h3 className="text-xs font-semibold text-gray-500 mb-2 uppercase tracking-wide">Listing Type</h3>
          <div className="inline-flex bg-white/80 backdrop-blur-sm rounded-xl p-1 border border-gray-200 shadow-sm">
            {/* WTB - Want to Buy */}
            <button
              type="button"
              onClick={() => setListingType("buy")}
              className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all duration-200 flex items-center gap-2 ${
                listingType === "buy"
                  ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md"
                  : "text-gray-600 hover:text-blue-600 hover:bg-blue-50"
              }`}
            >
              <FontAwesomeIcon icon={faDollarSign} className="text-xs" />
              Buy
            </button>

            {/* WTS - Want to Sell */}
            <button
              type="button"
              onClick={() => setListingType("sell")}
              className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all duration-200 flex items-center gap-2 ${
                listingType === "sell"
                  ? "bg-gradient-to-r from-green-600 to-emerald-600 text-white shadow-md"
                  : "text-gray-600 hover:text-green-600 hover:bg-green-50"
              }`}
            >
              <FontAwesomeIcon icon={faHandHoldingDollar} className="text-xs" />
              Sell
            </button>

            {/* WTT - Want to Trade */}
            <button
              type="button"
              onClick={() => setListingType("trade")}
              className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all duration-200 flex items-center gap-2 ${
                listingType === "trade"
                  ? "bg-gradient-to-r from-orange-600 to-red-600 text-white shadow-md"
                  : "text-gray-600 hover:text-orange-600 hover:bg-orange-50"
              }`}
            >
              <FontAwesomeIcon icon={faArrowRightArrowLeft} className="text-xs" />
              Trade
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 text-red-800 rounded">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Listing Details */}
          <div className="bg-white/80 backdrop-blur-sm p-4 rounded-xl border border-gray-200 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">Listing Details</h3>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Give your listing a title..."
                  required
                  className={`w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 text-sm placeholder-gray-400 focus:ring-2 ${theme.focusRing} focus:border-transparent transition-all`}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Description <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Describe your listing, condition details, shipping info, etc..."
                  rows={3}
                  required
                  className={`w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 text-sm placeholder-gray-400 focus:ring-2 ${theme.focusRing} focus:border-transparent resize-none transition-all`}
                />
              </div>
            </div>
          </div>

          {/* Wrapper with flex to control order */}
          <div className={`flex flex-col gap-5 ${listingType === "buy" ? "flex-col-reverse" : ""}`}>
            {/* Cards I'm Offering */}
            <div className={`bg-gradient-to-br ${theme.sectionBg} p-5 rounded-xl border ${theme.sectionBorder} shadow-md transition-all duration-700`}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <h2 className="text-xl font-bold text-gray-900">
                      {listingType === "sell" ? "I'm Selling" : listingType === "buy" ? "I'm Offering" : "I'm Offering"}
                    </h2>
                    {offeredItems.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setOfferedCollapsed(!offeredCollapsed)}
                        className="text-xs font-medium text-gray-500 hover:text-gray-700 transition-colors flex items-center gap-1"
                      >
                        {offeredCollapsed ? "Expand" : "Collapse"}
                        <svg className={`w-3 h-3 transition-transform ${offeredCollapsed ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    )}
                  </div>
                  <p className="text-sm text-gray-600">
                    {listingType === "sell" ? "Cards you want to sell" : listingType === "buy" ? "What you're offering in return" : "Cards you want to trade away"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCardPicker("offered")}
                  className={`px-4 py-2 bg-gradient-to-r ${theme.buttonGradient} text-white rounded-lg font-semibold text-sm ${theme.buttonHover} transition-all shadow-sm hover:shadow-md flex items-center gap-1.5`}
                >
                  <span className="text-lg">+</span> Add
                </button>
              </div>

              {offeredItems.length === 0 ? (
              <div className={`text-center py-6 border-2 border-dashed ${theme.emptyBorder} rounded-lg bg-white/50 transition-colors duration-700`}>
                <FontAwesomeIcon icon={faSquare} className="text-3xl mb-2 text-orange-300" />
                <p className="text-gray-500 text-sm">No cards added yet</p>
              </div>
            ) : offeredCollapsed ? (
              <div className="bg-white/80 backdrop-blur-sm rounded-lg p-4 border border-gray-200">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-gray-700">
                    {offeredItems.length} {offeredItems.length === 1 ? "Card" : "Cards"} Added
                  </h3>
                  <div className="text-xs text-gray-500">
                    Total: ${(calculateOfferedCardsTotal() / 100).toFixed(2)}
                  </div>
                </div>
                <div className="space-y-1.5">
                  {offeredItems.map((item, index) => (
                    <div key={index} className="flex items-center justify-between text-xs py-1.5 px-2 bg-gray-50 rounded">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <span className="font-medium text-gray-900 truncate">
                          {item.qty}x {item.card?.name || "Unknown Card"}
                        </span>
                        <span className="text-gray-500">({item.condition})</span>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {item.current_price_cents && (
                          <span className="text-gray-600 font-medium">
                            ${(item.current_price_cents / 100).toFixed(2)}
                          </span>
                        )}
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
                  ))}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {offeredItems.map((item, index) => (
                  <div key={index} className="bg-white/80 backdrop-blur-sm rounded-lg p-3 shadow-sm border border-gray-200 hover:shadow-md transition-all">
                    <div className="flex gap-3">
                      {/* Compact Card Image */}
                      <div className="w-16 h-20 flex-shrink-0 rounded overflow-hidden bg-gradient-to-br from-yellow-100 to-orange-100">
                        <img
                          src="/charizard.jpg"
                          alt={item.card?.name || "Pokemon Card"}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      {/* Card Info & Controls */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-gray-900 text-sm leading-tight truncate">
                              {item.card?.name || "Unknown Card"}
                            </h3>
                            <p className="text-xs text-gray-500 truncate">
                              {item.card?.set_name} #{item.card?.card_number}
                            </p>
                            {item.current_price_cents && (
                              <p className="text-xs text-gray-600 font-medium mt-0.5">
                                ${(item.current_price_cents / 100).toFixed(2)}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => removeOfferedItem(index)}
                            className="text-red-500 hover:text-red-700 p-1 flex-shrink-0"
                            title="Remove card"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>

                        {/* Compact Controls */}
                        <div className="flex gap-2 mb-2">
                          <div className="w-20">
                            <label className="block text-xs font-medium text-gray-600 mb-0.5">Qty</label>
                            <input
                              type="number"
                              min="1"
                              value={item.qty}
                              onChange={(e) => updateOfferedItem(index, "qty", parseInt(e.target.value))}
                              className="w-full px-2 py-1 border border-gray-300 rounded bg-white text-gray-900 text-xs focus:ring-1 focus:ring-orange-500"
                            />
                          </div>
                          <div className="flex-1">
                            <label className="block text-xs font-medium text-gray-600 mb-0.5">Condition</label>
                            <select
                              value={item.condition}
                              onChange={(e) => updateOfferedItem(index, "condition", e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 rounded bg-white text-gray-900 text-xs focus:ring-1 focus:ring-orange-500"
                            >
                              <option value="NM">NM</option>
                              <option value="LP">LP</option>
                              <option value="MP">MP</option>
                              <option value="HP">HP</option>
                              <option value="DMG">DMG</option>
                            </select>
                          </div>
                        </div>

                        {/* Photo Upload - Compact */}
                        <div className="pt-2 border-t border-gray-200">
                          <PhotoUpload
                            cardName={item.card?.name || "Card"}
                            photos={item.user_photos || []}
                            onChange={(photos) => updateOfferedItem(index, "user_photos", photos)}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Cards I Want */}
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 p-5 rounded-xl border border-blue-200 shadow-md">
            <div className="flex items-center justify-between mb-4">
              <div className="flex-1">
                <div className="flex items-center gap-3">
                  <h2 className="text-xl font-bold text-gray-900">
                    {listingType === "sell" ? "I Want in Return" : listingType === "buy" ? "I'm Buying" : "I Want"}
                  </h2>
                  {wantedItems.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setWantedCollapsed(!wantedCollapsed)}
                      className="text-xs font-medium text-gray-500 hover:text-gray-700 transition-colors flex items-center gap-1"
                    >
                      {wantedCollapsed ? "Expand" : "Collapse"}
                      <svg className={`w-3 h-3 transition-transform ${wantedCollapsed ? "rotate-180" : ""}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  )}
                </div>
                <p className="text-sm text-gray-600">
                  {listingType === "sell" ? "Cards or cash you want" : "Cards you're looking for"}
                  {listingType !== "trade" && " (optional)"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCardPicker("wanted")}
                className="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg font-semibold text-sm hover:from-blue-700 hover:to-indigo-700 transition-all shadow-sm hover:shadow-md flex items-center gap-1.5"
              >
                <span className="text-lg">+</span> Add
              </button>
            </div>

            {/* Total Offered Cards Value - shown in "I Want" section */}
            {listingType !== "trade" && offeredItems.length > 0 && (
              <div className="mb-4 p-4 bg-orange-100 border border-orange-200 rounded-xl">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-700">
                    Total Market Value of Cards You're Selling:
                  </span>
                  <span className="text-2xl font-bold text-orange-600">
                    ${(calculateOfferedCardsTotal() / 100).toFixed(2)}
                  </span>
                </div>
              </div>
            )}

            {/* Cash Amount Input - Percentage of Offered Cards */}
            {listingType !== "trade" && offeredItems.length > 0 && (
              <div className="mb-6 bg-white/80 backdrop-blur-sm rounded-xl p-6 border border-gray-200 shadow-md">
                <div className="flex items-center justify-between mb-4">
                  <label className="text-sm font-medium text-gray-700 flex items-center gap-2">
                    <FontAwesomeIcon icon={faMoneyBill} className="text-green-600" />
                    <span>Cash Amount (optional)</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-3xl font-bold text-green-600">
                      ${(calculateCashFromPercentage() / 100).toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Manual Cash Input */}
                <div className="mb-4">
                  <label className="block text-xs font-medium text-gray-600 mb-2">
                    Enter Exact Amount
                  </label>
                  <div className="flex items-center gap-3">
                    <div className="relative flex-1">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl font-bold text-gray-400">$</span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={(calculateCashFromPercentage() / 100).toFixed(2)}
                        onChange={(e) => {
                          const newCashCents = Math.round(parseFloat(e.target.value || "0") * 100);
                          const offeredTotal = calculateOfferedCardsTotal();
                          if (offeredTotal > 0) {
                            const newPercentage = Math.round((newCashCents / offeredTotal) * 100);
                            setCashPercentage(Math.min(150, Math.max(0, newPercentage)));
                          }
                        }}
                        placeholder="0.00"
                        className="w-full pl-10 pr-4 py-3 border-2 border-gray-300 rounded-xl bg-white text-gray-900 text-lg font-semibold focus:border-green-500 focus:ring-2 focus:ring-green-500/20 transition-all"
                      />
                    </div>
                    {cashPercentage > 0 && (
                      <button
                        type="button"
                        onClick={() => setCashPercentage(0)}
                        className="px-4 py-3 bg-red-100 text-red-600 rounded-xl hover:bg-red-200 transition-all font-medium"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                {/* Divider */}
                <div className="relative my-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-gray-300"></div>
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="px-2 bg-white text-gray-500">OR USE PERCENTAGE</span>
                  </div>
                </div>

                {/* Percentage Slider */}
                <div className="relative mb-4">
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-xs font-medium text-gray-600">
                      Percentage of Your Cards' Market Value
                    </label>
                    <span className="text-sm font-bold text-green-600">{cashPercentage}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="150"
                    step="5"
                    value={cashPercentage}
                    onChange={(e) => handleCashPercentageChange(parseInt(e.target.value))}
                    className="w-full h-3 bg-gray-200 rounded-lg appearance-none cursor-pointer slider"
                    style={{
                      background: `linear-gradient(to right, rgb(34, 197, 94) 0%, rgb(34, 197, 94) ${(cashPercentage / 150) * 100}%, rgb(229, 231, 235) ${(cashPercentage / 150) * 100}%, rgb(229, 231, 235) 100%)`
                    }}
                  />
                  <div className="flex justify-between text-xs text-gray-500 mt-2">
                    <span>0%</span>
                    <span>50%</span>
                    <span>100%</span>
                    <span>150%</span>
                  </div>
                </div>

                {/* Quick Percentage Buttons */}
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-2">
                    Quick Percentages
                  </label>
                  <div className="flex gap-2 flex-wrap">
                    {[0, 50, 75, 80, 85, 90, 100, 125].map((percentage) => (
                      <button
                        key={percentage}
                        type="button"
                        onClick={() => handleCashPercentageChange(percentage)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                          cashPercentage === percentage
                            ? "bg-green-600 text-white shadow-md"
                            : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                        }`}
                      >
                        {percentage}%
                      </button>
                    ))}
                  </div>
                </div>

                {cashPercentage > 0 && (
                  <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                    <p className="text-sm text-gray-700 text-center">
                      {listingType === "sell" ? "You want" : "You're offering"} <span className="font-bold text-green-600 text-lg">${(calculateCashFromPercentage() / 100).toFixed(2)}</span> in cash
                      <span className="text-xs text-gray-500 block mt-1">
                        ({cashPercentage}% of ${(calculateOfferedCardsTotal() / 100).toFixed(2)})
                      </span>
                    </p>
                  </div>
                )}
              </div>
            )}

            {wantedItems.length === 0 ? (
              <div className="text-center py-6 border-2 border-dashed border-blue-300 rounded-lg bg-white/50">
                <FontAwesomeIcon icon={faWandSparkles} className="text-3xl mb-2 text-blue-300" />
                <p className="text-gray-500 text-sm">No cards added yet</p>
              </div>
            ) : wantedCollapsed ? (
              <div className="bg-white/80 backdrop-blur-sm rounded-lg p-4 border border-gray-200">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-semibold text-gray-700">
                    {wantedItems.length} {wantedItems.length === 1 ? "Card" : "Cards"} Added
                  </h3>
                </div>
                <div className="space-y-1.5">
                  {wantedItems.map((item, index) => (
                    <div key={index} className="flex items-center justify-between text-xs py-1.5 px-2 bg-gray-50 rounded">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <span className="font-medium text-gray-900 truncate">
                          {item.qty}x {item.card?.name || "Unknown Card"}
                        </span>
                        <span className="text-gray-500">({item.condition})</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeWantedItem(index)}
                        className="text-red-500 hover:text-red-700 p-0.5 flex-shrink-0"
                        title="Remove"
                      >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {wantedItems.map((item, index) => (
                  <div key={index} className="bg-white/80 backdrop-blur-sm rounded-lg p-3 shadow-sm border border-gray-200 hover:shadow-md transition-all">
                    <div className="flex gap-3">
                      {/* Compact Card Image */}
                      <div className="w-16 h-20 flex-shrink-0 rounded overflow-hidden bg-gradient-to-br from-yellow-100 to-orange-100">
                        <img
                          src="/charizard.jpg"
                          alt={item.card?.name || "Pokemon Card"}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      {/* Card Info & Controls */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-gray-900 text-sm leading-tight truncate">
                              {item.card?.name || "Unknown Card"}
                            </h3>
                            <p className="text-xs text-gray-500 truncate">
                              {item.card?.set_name} #{item.card?.card_number}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeWantedItem(index)}
                            className="text-red-500 hover:text-red-700 p-1 flex-shrink-0"
                            title="Remove card"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </div>

                        {/* Compact Controls */}
                        <div className="flex gap-2">
                          <div className="w-20">
                            <label className="block text-xs font-medium text-gray-600 mb-0.5">Qty</label>
                            <input
                              type="number"
                              min="1"
                              value={item.qty}
                              onChange={(e) => updateWantedItem(index, "qty", parseInt(e.target.value))}
                              className="w-full px-2 py-1 border border-gray-300 rounded bg-white text-gray-900 text-xs focus:ring-1 focus:ring-blue-500"
                            />
                          </div>
                          <div className="flex-1">
                            <label className="block text-xs font-medium text-gray-600 mb-0.5">Condition</label>
                            <select
                              value={item.condition}
                              onChange={(e) => updateWantedItem(index, "condition", e.target.value)}
                              className="w-full px-2 py-1 border border-gray-300 rounded bg-white text-gray-900 text-xs focus:ring-1 focus:ring-blue-500"
                            >
                              <option value="NM">NM</option>
                              <option value="LP">LP</option>
                              <option value="MP">MP</option>
                              <option value="HP">HP</option>
                              <option value="DMG">DMG</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          </div>
          {/* End of wrapper for section ordering */}

          {/* Submit Button */}
          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={submitting || offeredItems.length === 0 || !title.trim() || !notes.trim()}
              className={`flex-1 px-6 py-3 bg-gradient-to-r ${theme.buttonGradient} text-white rounded-lg font-semibold ${theme.buttonHover} disabled:from-gray-400 disabled:to-gray-500 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg`}
            >
              {submitting
                ? `Creating ${listingType === "trade" ? "Trade" : listingType === "sell" ? "Sale" : "Buy Request"}...`
                : `Create ${listingType === "trade" ? "Trade" : listingType === "sell" ? "Sale" : "Buy Request"}`
              }
            </button>
            <button
              type="button"
              onClick={() => router.push("/feed")}
              className="px-6 py-3 bg-white text-gray-700 border border-gray-300 rounded-lg font-semibold hover:border-gray-400 hover:bg-gray-50 transition-all"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>

      {/* Card Picker Modal */}
      {showCardPicker && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowCardPicker(null)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[80vh] overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-2xl font-bold text-gray-900">
                  Select a Card
                </h3>
                <button
                  onClick={() => setShowCardPicker(null)}
                  className="text-gray-500 hover:text-gray-700 p-2"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search cards by name or set..."
                className="w-full px-4 py-3 border border-gray-300 rounded-xl bg-white text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                autoFocus
              />
            </div>
            <div className="p-6 overflow-y-auto max-h-[calc(80vh-180px)]">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredCards.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => addCard(card, showCardPicker)}
                    className="text-left p-4 border border-gray-200 rounded-xl hover:border-orange-500 hover:bg-orange-50 transition-all group"
                  >
                    <h4 className="font-bold text-gray-900 group-hover:text-orange-600 text-lg">
                      {card.name}
                    </h4>
                    <p className="text-sm text-gray-500 mt-1">
                      {card.set_name} • #{card.card_number}
                    </p>
                    {card.rarity && (
                      <p className="text-xs text-gray-400 mt-1">
                        {card.rarity}
                      </p>
                    )}
                  </button>
                ))}
              </div>
              {filteredCards.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  No cards found matching "{searchQuery}"
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

