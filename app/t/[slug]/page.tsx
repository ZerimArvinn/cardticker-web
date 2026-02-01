"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { getTrade } from "@/lib/api";
import type { TradeDetail } from "@/lib/types";

export default function TradePage() {
  const params = useParams();
  const slug = params.slug as string;

  const [trade, setTrade] = useState<TradeDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadTrade();
  }, [slug]);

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

  function copyShareLink() {
    const url = window.location.href;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-xl">Loading trade...</div>
      </div>
    );
  }

  if (error || !trade) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Trade Not Found</h1>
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
          <Link href="/" className="text-blue-600 hover:underline">
            ← Back to Home
          </Link>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            {trade.title || "Trade Post"}
          </h1>
          {trade.notes && (
            <p className="text-gray-600 dark:text-gray-400 mb-4">{trade.notes}</p>
          )}
          <div className="flex gap-4">
            <button
              onClick={copyShareLink}
              className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              {copied ? "✓ Copied!" : "📋 Copy Share Link"}
            </button>
            <Link
              href={`/t/${slug}/propose`}
              className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
            >
              Make a Proposal
            </Link>
          </div>
        </div>

        {/* Cards Being Offered */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md mb-6">
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
            Cards Being Offered
          </h2>
          {trade.offered_items.length === 0 ? (
            <p className="text-gray-500">No cards offered</p>
          ) : (
            <div className="space-y-3">
              {trade.offered_items.map((item) => (
                <div
                  key={item.id}
                  className="flex justify-between items-center p-4 border border-gray-200 dark:border-gray-700 rounded-lg"
                >
                  <div>
                    <div className="font-semibold text-gray-900 dark:text-white">
                      {item.card?.name || "Unknown Card"}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      {item.card?.set_name} #{item.card?.card_number}
                      {item.card?.rarity && ` • ${item.card.rarity}`}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-gray-900 dark:text-white">Qty: {item.qty}</div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      {item.condition}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Cards Wanted */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
            Cards Wanted
          </h2>
          {trade.wanted_items.length === 0 ? (
            <p className="text-gray-500">No cards wanted</p>
          ) : (
            <div className="space-y-3">
              {trade.wanted_items.map((item) => (
                <div
                  key={item.id}
                  className="flex justify-between items-center p-4 border border-gray-200 dark:border-gray-700 rounded-lg"
                >
                  <div>
                    <div className="font-semibold text-gray-900 dark:text-white">
                      {item.card?.name || "Unknown Card"}
                    </div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      {item.card?.set_name} #{item.card?.card_number}
                      {item.card?.rarity && ` • ${item.card.rarity}`}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-gray-900 dark:text-white">Qty: {item.qty}</div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      {item.condition}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

