"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { getProposal, formatPrice, getScoreColor } from "@/lib/api";
import type { ProposalDetail } from "@/lib/types";
import { useAuth } from "@/contexts/AuthContext";
import { fetchAuthSession } from 'aws-amplify/auth';
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMoneyBill, faGift, faBox } from "@fortawesome/free-solid-svg-icons";

export default function ProposalPage() {
  const params = useParams();
  const proposalId = params.id as string;
  const { user } = useAuth();

  const [proposal, setProposal] = useState<ProposalDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentUserDbId, setCurrentUserDbId] = useState<string | null>(null);
  const [showAIInsights, setShowAIInsights] = useState(false);

  useEffect(() => {
    loadProposal();
    fetchCurrentUserDbId();
  }, [proposalId, user]);

  async function fetchCurrentUserDbId() {
    if (!user) return;

    try {
      const session = await fetchAuthSession();
      const token = session.tokens?.idToken?.toString();
      if (!token) return;

      const API_BASE_URL = typeof window !== 'undefined'
        ? `http://${window.location.hostname}:8000`
        : 'http://localhost:8000';

      const response = await fetch(`${API_BASE_URL}/api/users/me`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const userData = await response.json();
        setCurrentUserDbId(userData.id);
      }
    } catch (err) {
      console.error('Failed to fetch current user DB ID:', err);
    }
  }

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

  // Determine user's role in this proposal
  const isProposer = currentUserDbId && proposal?.proposer_user_id === currentUserDbId;
  const isReceiver = currentUserDbId && proposal?.trade_creator_user_id === currentUserDbId;

  // Debug logging
  console.log('Proposal Page Debug:', {
    currentUserDbId,
    proposer_user_id: proposal?.proposer_user_id,
    trade_creator_user_id: proposal?.trade_creator_user_id,
    isProposer,
    isReceiver
  });

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-orange-50 via-white to-red-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading proposal...</p>
        </div>
      </div>
    );
  }

  if (error || !proposal) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-orange-50 via-white to-red-50">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Proposal Not Found</h1>
          <p className="text-gray-600 mb-4">{error}</p>
          <Link href="/feed" className="text-orange-600 hover:text-orange-700 font-medium">
            Browse Feed
          </Link>
        </div>
      </div>
    );
  }

  const scores = proposal.scores;

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-red-50 py-6 md:py-8 px-4">
      <div className="max-w-5xl mx-auto">
        {/* Back Button */}
        <div className="mb-6">
          <Link href="/notifications" className="inline-flex items-center gap-2 text-orange-600 hover:text-orange-700 font-medium transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Notifications
          </Link>
        </div>

        {/* Header - Compact */}
        <div className="bg-white rounded-xl shadow-md p-4 md:p-5 border border-gray-200 mb-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center flex-shrink-0">
                <span className="text-base font-bold text-white">
                  {proposal.proposer_name ? proposal.proposer_name.charAt(0).toUpperCase() : "?"}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <h1 className="text-lg md:text-xl font-bold text-gray-900">
                  Trade Proposal
                </h1>
                <p className="text-sm text-gray-600 truncate">
                  From <span className="font-semibold">{proposal.proposer_name || "Anonymous"}</span>
                </p>
              </div>
            </div>
            <div className={`px-2.5 py-1 rounded-md text-xs font-semibold uppercase tracking-wide flex-shrink-0 ${
              proposal.status === 'pending' || proposal.status === 'submitted' ? 'bg-yellow-100 text-yellow-800' :
              proposal.status === 'accepted' ? 'bg-green-100 text-green-800' :
              'bg-gray-100 text-gray-700'
            }`}>
              {proposal.status}
            </div>
          </div>
          {proposal.trade_slug && (
            <Link
              href={`/t/${proposal.trade_slug}`}
              className="inline-flex items-center gap-2 text-xs text-orange-600 hover:text-orange-700 font-medium transition-colors mt-3"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              View Original Listing
            </Link>
          )}
        </div>

        {/* Trade Summary - Compact */}
        {scores && (
          <div className="bg-white rounded-xl shadow-md p-4 md:p-5 border border-gray-200 mb-4">
            <div className="flex items-center justify-between gap-4 mb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-100 to-red-100 flex items-center justify-center flex-shrink-0">
                  <span className="text-lg">⇄</span>
                </div>
                <h2 className="text-base font-bold text-gray-900">
                  {isProposer ? "Your Proposal" : isReceiver ? "Proposal for Your Listing" : "Trade Summary"}
                </h2>
              </div>
              {scores.fairness_score >= 80 && (
                <span className="px-2.5 py-1 bg-green-100 text-green-700 rounded-md text-xs font-semibold flex items-center gap-1">
                  ✓ Fair ({scores.fairness_score})
                </span>
              )}
              {scores.fairness_score < 80 && scores.fairness_score >= 60 && (
                <span className="px-2.5 py-1 bg-yellow-100 text-yellow-700 rounded-md text-xs font-semibold flex items-center gap-1">
                  ⚠ Moderate ({scores.fairness_score})
                </span>
              )}
              {scores.fairness_score < 60 && (
                <span className="px-2.5 py-1 bg-red-100 text-red-700 rounded-md text-xs font-semibold flex items-center gap-1">
                  ⚠ Unbalanced ({scores.fairness_score})
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                <p className="text-xs text-gray-600 mb-1 font-medium">
                  {isProposer ? "You're offering" : isReceiver ? "They're offering" : "Offering"}
                </p>
                <p className="text-xl md:text-2xl font-bold text-green-600">
                  {formatPrice(scores.proposer_offer_total_cents)}
                </p>
                {proposal.cash_amount_cents && proposal.cash_amount_cents > 0 && (
                  <p className="text-xs text-gray-600 mt-1 flex items-center gap-1">
                    <FontAwesomeIcon icon={faMoneyBill} className="text-green-600" />
                    +{formatPrice(proposal.cash_amount_cents)} cash
                  </p>
                )}
              </div>

              <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                <p className="text-xs text-gray-600 mb-1 font-medium">
                  {isProposer ? "You want" : isReceiver ? "They want" : "Wanting"}
                </p>
                <p className="text-xl md:text-2xl font-bold text-orange-600">
                  {formatPrice(scores.proposer_want_total_cents)}
                </p>
              </div>
            </div>
          </div>
        )}



        {/* Trade Exchange - Side by Side */}
        <div className="grid md:grid-cols-2 gap-3 mb-4">
          {/* What Proposer Offers */}
          <div className="bg-white rounded-xl shadow-md p-4 border border-green-200">
            <div className="flex items-center gap-2 mb-3 pb-3 border-b border-gray-200">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-green-500 to-green-600 flex items-center justify-center flex-shrink-0">
                <FontAwesomeIcon icon={faGift} className="text-base text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold text-gray-900">
                  {isProposer ? "You're Offering" : isReceiver ? "They're Offering" : "Offering"}
                </h2>
                <p className="text-xs text-gray-600">
                  {isReceiver ? "For your listing" : isProposer ? "For their listing" : "Proposer's cards"}
                </p>
              </div>
            </div>
            {proposal.offered_items.length === 0 && (!proposal.cash_amount_cents || proposal.cash_amount_cents === 0) ? (
              <p className="text-gray-500 text-center py-6 text-sm">No cards or cash offered</p>
            ) : (
              <div className="space-y-2">
                {proposal.cash_amount_cents && proposal.cash_amount_cents > 0 && (
                  <div className="bg-green-50 p-3 rounded-lg border border-green-200">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <FontAwesomeIcon icon={faMoneyBill} className="text-xl text-green-600" />
                        <div>
                          <div className="font-bold text-gray-900 text-sm">Cash Offer</div>
                          <div className="text-xs text-gray-600">Money included</div>
                        </div>
                      </div>
                      <div className="text-xl font-bold text-green-600">
                        {formatPrice(proposal.cash_amount_cents)}
                      </div>
                    </div>
                  </div>
                )}
                {proposal.offered_items.map((item) => (
                  <div
                    key={item.id}
                    className="bg-gray-50 p-3 rounded-lg border border-gray-200 hover:border-green-300 transition-colors"
                  >
                    <div className="flex justify-between items-start gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-gray-900 text-sm truncate">
                          {item.card?.name || "Unknown Card"}
                        </div>
                        <div className="text-xs text-gray-600">
                          {item.card?.set_name} #{item.card?.card_number}
                          {item.card?.rarity && ` • ${item.card.rarity}`}
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <div className="bg-green-100 px-2 py-1 rounded text-green-700 text-xs font-bold mb-0.5">
                          Qty: {item.qty}
                        </div>
                        <div className="text-xs text-gray-600">
                          {item.condition}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* What Proposer Wants */}
          <div className="bg-white rounded-xl shadow-md p-4 border border-orange-200">
            <div className="flex items-center gap-2 mb-3 pb-3 border-b border-gray-200">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center flex-shrink-0">
                <FontAwesomeIcon icon={faBox} className="text-base text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold text-gray-900">
                  {isProposer ? "You Want" : isReceiver ? "They Want" : "Wanting"}
                </h2>
                <p className="text-xs text-gray-600">
                  {isReceiver ? "From your listing" : isProposer ? "From their listing" : "Proposer's request"}
                </p>
              </div>
            </div>
            {proposal.wanted_items.length === 0 ? (
              <p className="text-gray-500 text-center py-6 text-sm">No cards wanted</p>
            ) : (
              <div className="space-y-2">
                {proposal.wanted_items.map((item) => (
                  <div
                    key={item.id}
                    className="bg-gray-50 p-3 rounded-lg border border-gray-200 hover:border-orange-300 transition-colors"
                  >
                    <div className="flex justify-between items-start gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-gray-900 text-sm truncate">
                          {item.card?.name || "Unknown Card"}
                        </div>
                        <div className="text-xs text-gray-600">
                          {item.card?.set_name} #{item.card?.card_number}
                          {item.card?.rarity && ` • ${item.card.rarity}`}
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <div className="bg-orange-100 px-2 py-1 rounded text-orange-700 text-xs font-bold mb-0.5">
                          Qty: {item.qty}
                        </div>
                        <div className="text-xs text-gray-600">
                          {item.condition}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* AI Insights - Collapsible */}
        {scores && (
          <div className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
            <button
              onClick={() => setShowAIInsights(!showAIInsights)}
              className="w-full p-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center flex-shrink-0">
                  <span className="text-base">🤖</span>
                </div>
                <div className="text-left">
                  <h2 className="text-base font-bold text-gray-900">
                    AI Trade Analysis
                  </h2>
                  <p className="text-xs text-gray-600">
                    Detailed scoring and insights
                  </p>
                </div>
              </div>
              <svg
                className={`w-5 h-5 text-gray-400 transition-transform ${showAIInsights ? 'rotate-180' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {showAIInsights && (
              <div className="p-4 pt-0 border-t border-gray-200">
                <div className="grid grid-cols-3 gap-2 mb-3">
                  <div className="bg-gray-50 p-3 rounded-lg border border-gray-200 text-center">
                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                      Fairness
                    </div>
                    <div className={`text-2xl font-bold ${getScoreColor(scores.fairness_score)}`}>
                      {scores.fairness_score}
                    </div>
                    <div className="text-xs text-gray-400">
                      / 100
                    </div>
                  </div>

                  <div className="bg-gray-50 p-3 rounded-lg border border-gray-200 text-center">
                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                      Liquidity
                    </div>
                    <div className={`text-2xl font-bold ${getScoreColor(scores.liquidity_score)}`}>
                      {scores.liquidity_score}
                    </div>
                    <div className="text-xs text-gray-400">
                      / 100
                    </div>
                  </div>

                  <div className="bg-gray-50 p-3 rounded-lg border border-gray-200 text-center">
                    <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                      Volatility
                    </div>
                    <div className={`text-2xl font-bold ${getScoreColor(scores.volatility_score)}`}>
                      {scores.volatility_score}
                    </div>
                    <div className="text-xs text-gray-400">
                      / 100
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
                  <h3 className="font-semibold text-gray-900 mb-2 text-sm">
                    AI Insights
                  </h3>
                  <ul className="space-y-1.5">
                    {scores.explanation.map((line, index) => (
                      <li key={index} className="flex gap-2 items-start text-xs">
                        <span className="text-purple-500 font-bold mt-0.5">•</span>
                        <span className="text-gray-700">{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

