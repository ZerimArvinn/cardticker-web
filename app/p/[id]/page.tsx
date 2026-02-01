"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { getProposal, formatPrice, getScoreColor } from "@/lib/api";
import type { ProposalDetail } from "@/lib/types";

export default function ProposalPage() {
  const params = useParams();
  const proposalId = params.id as string;

  const [proposal, setProposal] = useState<ProposalDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadProposal();
  }, [proposalId]);

  async function loadProposal() {
    try {
      const data = await getProposal(proposalId);
      setProposal(data);
    } catch (err: any) {
      setError(err.message || "Failed to load proposal");
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-xl">Loading proposal...</div>
      </div>
    );
  }

  if (error || !proposal) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Proposal Not Found</h1>
          <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
          <Link href="/" className="text-blue-600 hover:underline">
            Go Home
          </Link>
        </div>
      </div>
    );
  }

  const scores = proposal.scores;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="mb-6">
          <Link href="/" className="text-blue-600 hover:underline">
            ← Back to Home
          </Link>
        </div>

        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md mb-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Trade Proposal
          </h1>
          {proposal.proposer_name && (
            <p className="text-gray-600 dark:text-gray-400">
              From: {proposal.proposer_name}
            </p>
          )}
          <p className="text-sm text-gray-500 dark:text-gray-500">
            Status: <span className="font-semibold">{proposal.status}</span>
          </p>
        </div>

        {/* AI Scores */}
        {scores && (
          <div className="bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-800 dark:to-gray-700 p-6 rounded-lg shadow-lg mb-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
              <span>🤖</span> AI Trade Analysis
            </h2>

            <div className="grid md:grid-cols-3 gap-6 mb-6">
              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md text-center">
                <div className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">
                  Fairness Score
                </div>
                <div className={`text-5xl font-bold ${getScoreColor(scores.fairness_score)}`}>
                  {scores.fairness_score}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-500 mt-2">
                  out of 100
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md text-center">
                <div className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">
                  Liquidity Score
                </div>
                <div className={`text-5xl font-bold ${getScoreColor(scores.liquidity_score)}`}>
                  {scores.liquidity_score}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-500 mt-2">
                  out of 100
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md text-center">
                <div className="text-sm font-medium text-gray-600 dark:text-gray-400 mb-2">
                  Volatility Score
                </div>
                <div className={`text-5xl font-bold ${getScoreColor(scores.volatility_score)}`}>
                  {scores.volatility_score}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-500 mt-2">
                  out of 100 (lower = more stable)
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md mb-4">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-3">
                Value Analysis
              </h3>
              <div className="grid md:grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-600 dark:text-gray-400">Proposer Offers:</span>
                  <span className="ml-2 font-semibold text-gray-900 dark:text-white">
                    {formatPrice(scores.proposer_offer_total_cents)}
                  </span>
                </div>
                <div>
                  <span className="text-gray-600 dark:text-gray-400">Proposer Wants:</span>
                  <span className="ml-2 font-semibold text-gray-900 dark:text-white">
                    {formatPrice(scores.proposer_want_total_cents)}
                  </span>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                <span className="text-gray-600 dark:text-gray-400">Value Difference:</span>
                <span className="ml-2 font-semibold text-gray-900 dark:text-white">
                  {formatPrice(Math.abs(scores.value_diff_cents))}
                </span>
                <span className="ml-2 text-sm text-gray-500">
                  ({scores.value_diff_description})
                </span>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-3">
                Explanation
              </h3>
              <ul className="space-y-2">
                {scores.explanation.map((line, index) => (
                  <li key={index} className="text-sm text-gray-700 dark:text-gray-300 flex gap-2">
                    <span className="text-blue-600">•</span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Proposer's Offered Cards */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md mb-6">
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
            Proposer Offers
          </h2>
          {proposal.offered_items.length === 0 ? (
            <p className="text-gray-500">No cards offered</p>
          ) : (
            <div className="space-y-3">
              {proposal.offered_items.map((item) => (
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

        {/* Proposer's Wanted Cards */}
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
          <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-4">
            Proposer Wants
          </h2>
          {proposal.wanted_items.length === 0 ? (
            <p className="text-gray-500">No cards wanted</p>
          ) : (
            <div className="space-y-3">
              {proposal.wanted_items.map((item) => (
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

