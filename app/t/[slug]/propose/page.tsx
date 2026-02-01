"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { getTrade, getCards, createProposal } from "@/lib/api";
import type { TradeDetail, Card, ProposalItemCreate } from "@/lib/types";

export default function ProposePage() {
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;

  const [trade, setTrade] = useState<TradeDetail | null>(null);
  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [proposerName, setProposerName] = useState("");
  const [offeredItems, setOfferedItems] = useState<ProposalItemCreate[]>([]);
  const [wantedItems, setWantedItems] = useState<ProposalItemCreate[]>([]);

  useEffect(() => {
    loadData();
  }, [slug]);

  async function loadData() {
    try {
      const [tradeData, cardsData] = await Promise.all([getTrade(slug), getCards()]);
      setTrade(tradeData);
      setCards(cardsData);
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

  function updateWantedItem(index: number, field: keyof ProposalItemCreate, value: any) {
    const updated = [...wantedItems];
    updated[index] = { ...updated[index], [field]: value };
    setWantedItems(updated);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (offeredItems.length === 0 || wantedItems.length === 0) {
      setError("Please add at least one card to offer and one card to want.");
      return;
    }

    if (offeredItems.some((item) => !item.card_id) || wantedItems.some((item) => !item.card_id)) {
      setError("Please select a card for all items.");
      return;
    }

    setSubmitting(true);

    try {
      const proposal = await createProposal(slug, {
        proposer_name: proposerName || undefined,
        offered_items: offeredItems,
        wanted_items: wantedItems,
      });

      router.push(`/p/${proposal.id}`);
    } catch (err: any) {
      setError(err.message || "Failed to create proposal");
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  if (error && !trade) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Error</h1>
          <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
          <Link href="/" className="text-blue-600 hover:underline">
            Go Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <Link href={`/t/${slug}`} className="text-blue-600 hover:underline">
            ← Back to Trade
          </Link>
        </div>

        <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-2">
          Make a Proposal
        </h1>
        <p className="text-gray-600 dark:text-gray-400 mb-8">
          For: {trade?.title || "Trade Post"}
        </p>

        {error && (
          <div className="mb-6 p-4 bg-red-100 dark:bg-red-900 text-red-800 dark:text-red-200 rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Your Name (optional)
            </label>
            <input
              type="text"
              value={proposerName}
              onChange={(e) => setProposerName(e.target.value)}
              placeholder="e.g., John Doe"
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>

          {/* Cards You're Offering */}
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              Cards You're Offering
            </h2>
            {offeredItems.map((item, index) => (
              <div key={index} className="mb-4 p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Card
                    </label>
                    <select
                      value={item.card_id}
                      onChange={(e) => updateOfferedItem(index, "card_id", e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      required
                    >
                      <option value="">Select a card...</option>
                      {cards.map((card) => (
                        <option key={card.id} value={card.id}>
                          {card.name} - {card.set_name} #{card.card_number}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Quantity
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={item.qty}
                      onChange={(e) => updateOfferedItem(index, "qty", parseInt(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Condition
                    </label>
                    <select
                      value={item.condition}
                      onChange={(e) => updateOfferedItem(index, "condition", e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    >
                      <option value="NM">Near Mint</option>
                      <option value="LP">Lightly Played</option>
                      <option value="MP">Moderately Played</option>
                      <option value="HP">Heavily Played</option>
                      <option value="DMG">Damaged</option>
                    </select>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeOfferedItem(index)}
                  className="mt-2 text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 text-sm"
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={addOfferedItem}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              + Add Card
            </button>
          </div>

          {/* Cards You Want */}
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
              Cards You Want
            </h2>
            {wantedItems.map((item, index) => (
              <div key={index} className="mb-4 p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Card
                    </label>
                    <select
                      value={item.card_id}
                      onChange={(e) => updateWantedItem(index, "card_id", e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                      required
                    >
                      <option value="">Select a card...</option>
                      {cards.map((card) => (
                        <option key={card.id} value={card.id}>
                          {card.name} - {card.set_name} #{card.card_number}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Quantity
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={item.qty}
                      onChange={(e) => updateWantedItem(index, "qty", parseInt(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Condition
                    </label>
                    <select
                      value={item.condition}
                      onChange={(e) => updateWantedItem(index, "condition", e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    >
                      <option value="NM">Near Mint</option>
                      <option value="LP">Lightly Played</option>
                      <option value="MP">Moderately Played</option>
                      <option value="HP">Heavily Played</option>
                      <option value="DMG">Damaged</option>
                    </select>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeWantedItem(index)}
                  className="mt-2 text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300 text-sm"
                >
                  Remove
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={addWantedItem}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              + Add Card
            </button>
          </div>

          <div className="flex gap-4">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 px-6 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              {submitting ? "Submitting..." : "Submit Proposal"}
            </button>
            <button
              type="button"
              onClick={() => router.push(`/t/${slug}`)}
              className="px-6 py-3 bg-gray-300 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg font-semibold hover:bg-gray-400 dark:hover:bg-gray-600"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

