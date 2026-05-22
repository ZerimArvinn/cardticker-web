"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { getProposal, acceptProposal, rejectProposal } from '@/lib/api';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronDown, faChevronUp, faCheck, faTimes, faSpinner, faStar, faChartLine, faExclamationTriangle } from '@fortawesome/free-solid-svg-icons';

interface Card {
  id: string;
  name: string;
  set_name: string;
  card_number: string;
  rarity: string | null;
  image_url: string | null;
}

interface TradeItem {
  id: string;
  side: "offer" | "want";
  card_id: string;
  qty: number;
  condition: string;
  language: string;
  card?: Card;
}

interface Trade {
  id: string;
  share_slug: string;
  title: string | null;
  post_type: string;
  created_at: string;
  quality_score: number | null;
  proposal_count?: number;
  unread_proposal_count?: number;
  offered_items?: TradeItem[];
  wanted_items?: TradeItem[];
}

interface Proposal {
  id: string;
  trade_id: string;
  proposer_name: string | null;
  status: string;
  viewed_at: string | null;
  created_at: string;
}

interface ProposalDetail extends Proposal {
  offered_items: any[];
  wanted_items: any[];
  cash_amount_cents: number | null;
  scores?: {
    fairness_score: number;
    liquidity_score: number;
    volatility_score: number;
    proposer_offer_total_cents: number;
    proposer_want_total_cents: number;
    value_diff_cents: number;
    value_diff_description: string;
    explanation: string[];
  };
}

export default function ProfilePage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<'listings' | 'proposals'>('listings');
  const [trades, setTrades] = useState<Trade[]>([]);
  const [proposals, setProposals] = useState<Proposal[]>([]);
  const [loading, setLoading] = useState(true);

  // State for expandable listings
  const [expandedTradeId, setExpandedTradeId] = useState<string | null>(null);
  const [tradeProposals, setTradeProposals] = useState<Record<string, Proposal[]>>({});
  const [proposalDetails, setProposalDetails] = useState<Record<string, ProposalDetail>>({});
  const [loadingProposals, setLoadingProposals] = useState<Record<string, boolean>>({});
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/auth/login');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) {
      loadUserData();
    }
  }, [user]);

  const loadUserData = async () => {
    setLoading(true);
    try {
      // Get auth token
      const { fetchAuthSession } = await import('aws-amplify/auth');
      const session = await fetchAuthSession();
      const token = session.tokens?.idToken?.toString();

      if (!token) {
        console.error('No auth token available');
        return;
      }

      console.log('Fetching user data with token...');

      // Use dynamic API URL
      const API_BASE_URL = typeof window !== 'undefined'
        ? `http://${window.location.hostname}:8000`
        : 'http://localhost:8000';

      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      };

      // Fetch user's trades and proposals
      const tradesResponse = await fetch(`${API_BASE_URL}/api/users/me/trades`, { headers });
      const proposalsResponse = await fetch(`${API_BASE_URL}/api/users/me/proposals`, { headers });

      console.log('Trades response status:', tradesResponse.status);
      console.log('Proposals response status:', proposalsResponse.status);

      if (tradesResponse.ok) {
        const tradesData = await tradesResponse.json();
        console.log('Trades data:', tradesData);
        console.log('First trade offered_items:', tradesData[0]?.offered_items);
        console.log('First trade wanted_items:', tradesData[0]?.wanted_items);

        // Fetch proposal counts for each trade
        const tradesWithCounts = await Promise.all(
          tradesData.map(async (trade: Trade) => {
            try {
              const proposalsResponse = await fetch(
                `${API_BASE_URL}/api/trades/${trade.share_slug}/proposals`,
                { headers }
              );
              if (proposalsResponse.ok) {
                const proposalsData = await proposalsResponse.json();
                const unreadCount = proposalsData.filter((p: any) => !p.viewed_at).length;
                return {
                  ...trade,
                  proposal_count: proposalsData.length,
                  unread_proposal_count: unreadCount
                };
              }
            } catch (error) {
              console.error(`Failed to fetch proposals for trade ${trade.id}:`, error);
            }
            return { ...trade, proposal_count: 0, unread_proposal_count: 0 };
          })
        );

        setTrades(tradesWithCounts);
      } else {
        const errorText = await tradesResponse.text();
        console.error('Trades error:', errorText);
      }

      if (proposalsResponse.ok) {
        const proposalsData = await proposalsResponse.json();
        console.log('Proposals data:', proposalsData);
        setProposals(proposalsData);
      } else {
        const errorText = await proposalsResponse.text();
        console.error('Proposals error:', errorText);
      }
    } catch (error) {
      console.error('Failed to load user data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Toggle listing expansion and load proposals
  const toggleListing = async (tradeId: string, slug: string) => {
    if (expandedTradeId === tradeId) {
      setExpandedTradeId(null);
      return;
    }

    setExpandedTradeId(tradeId);

    // Load proposals if not already loaded
    if (!tradeProposals[tradeId]) {
      setLoadingProposals({ ...loadingProposals, [tradeId]: true });
      try {
        const { fetchAuthSession } = await import('aws-amplify/auth');
        const session = await fetchAuthSession();
        const token = session.tokens?.idToken?.toString();

        if (!token) return;

        const API_BASE_URL = typeof window !== 'undefined'
          ? `http://${window.location.hostname}:8000`
          : 'http://localhost:8000';

        const headers = {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        };

        const response = await fetch(`${API_BASE_URL}/api/trades/${slug}/proposals`, { headers });
        if (response.ok) {
          const proposalsData = await response.json();
          setTradeProposals({ ...tradeProposals, [tradeId]: proposalsData });

          // Load details for each proposal
          for (const proposal of proposalsData) {
            loadProposalDetails(proposal.id);
          }
        }
      } catch (error) {
        console.error('Failed to load proposals:', error);
      } finally {
        setLoadingProposals({ ...loadingProposals, [tradeId]: false });
      }
    }
  };

  // Load detailed proposal info with scores
  const loadProposalDetails = async (proposalId: string) => {
    if (proposalDetails[proposalId]) return; // Already loaded

    try {
      const detail = await getProposal(proposalId);
      setProposalDetails({ ...proposalDetails, [proposalId]: detail });
    } catch (error) {
      console.error('Failed to load proposal details:', error);
    }
  };

  // Accept a proposal
  const handleAccept = async (proposalId: string) => {
    setActionLoading({ ...actionLoading, [proposalId]: true });
    try {
      await acceptProposal(proposalId);
      // Reload user data to refresh counts
      await loadUserData();
      // Update proposal status in local state
      if (proposalDetails[proposalId]) {
        setProposalDetails({
          ...proposalDetails,
          [proposalId]: { ...proposalDetails[proposalId], status: 'accepted' }
        });
      }
    } catch (error: any) {
      alert(error.message || 'Failed to accept proposal');
    } finally {
      setActionLoading({ ...actionLoading, [proposalId]: false });
    }
  };

  // Reject a proposal
  const handleReject = async (proposalId: string) => {
    setActionLoading({ ...actionLoading, [proposalId]: true });
    try {
      await rejectProposal(proposalId);
      // Reload user data to refresh counts
      await loadUserData();
      // Update proposal status in local state
      if (proposalDetails[proposalId]) {
        setProposalDetails({
          ...proposalDetails,
          [proposalId]: { ...proposalDetails[proposalId], status: 'rejected' }
        });
      }
    } catch (error: any) {
      alert(error.message || 'Failed to reject proposal');
    } finally {
      setActionLoading({ ...actionLoading, [proposalId]: false });
    }
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-600 text-sm">Loading...</div>
      </div>
    );
  }

  const getPostTypeColor = (postType: string) => {
    switch (postType) {
      case 'TRADE': return 'bg-blue-100 text-blue-700';
      case 'SALE': return 'bg-green-100 text-green-700';
      case 'WTB': return 'bg-purple-100 text-purple-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'submitted': return 'bg-yellow-100 text-yellow-700';
      case 'accepted': return 'bg-green-100 text-green-700';
      case 'rejected': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-6">
      <div className="max-w-4xl mx-auto px-4">
        {/* Profile Header */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 bg-gradient-to-r from-orange-500 to-red-500 rounded-full flex items-center justify-center text-white text-xl font-bold flex-shrink-0">
              {user.name?.[0]?.toUpperCase() || user.email[0].toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-xl font-bold text-gray-900 truncate">{user.name || 'User'}</h1>
              <p className="text-sm text-gray-600 truncate">{user.email}</p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="flex gap-2 p-3 bg-gray-50 border-b border-gray-200">
            <button
              onClick={() => setActiveTab('listings')}
              className={`flex-1 px-4 py-2.5 font-semibold text-sm rounded-lg transition-all ${
                activeTab === 'listings'
                  ? 'bg-gradient-to-r from-orange-500 to-red-500 text-white shadow-md'
                  : 'text-gray-600 hover:bg-white hover:shadow-sm'
              }`}
            >
              My Listings ({trades.length})
              {trades.reduce((sum, t) => sum + (t.unread_proposal_count || 0), 0) > 0 && (
                <span className="ml-1.5 px-1.5 py-0.5 bg-white/20 rounded text-xs font-bold">
                  {trades.reduce((sum, t) => sum + (t.unread_proposal_count || 0), 0)} new
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('proposals')}
              className={`flex-1 px-4 py-2.5 font-semibold text-sm rounded-lg transition-all ${
                activeTab === 'proposals'
                  ? 'bg-gradient-to-r from-orange-500 to-red-500 text-white shadow-md'
                  : 'text-gray-600 hover:bg-white hover:shadow-sm'
              }`}
            >
              My Proposals ({proposals.length})
            </button>
          </div>

          <div className="p-4">
            {loading ? (
              <div className="text-center py-12 text-gray-600 text-sm">Loading...</div>
            ) : activeTab === 'listings' ? (
              <div className="space-y-2.5">
                {trades.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-gray-600 mb-4 text-sm">You haven't created any listings yet</p>
                    <Link
                      href="/t/new"
                      className="inline-block bg-gradient-to-r from-orange-500 to-red-500 text-white font-semibold text-sm py-2.5 px-5 rounded-lg hover:from-orange-600 hover:to-red-600 transition-all shadow-md"
                    >
                      Create Your First Listing
                    </Link>
                  </div>
                ) : (
                  trades.map((trade) => {
                    const isExpanded = expandedTradeId === trade.id;
                    const proposals = tradeProposals[trade.id] || [];
                    const isLoadingProposals = loadingProposals[trade.id];

                    return (
                      <div
                        key={trade.id}
                        className={`rounded-lg border transition-all ${
                          trade.unread_proposal_count && trade.unread_proposal_count > 0
                            ? 'bg-gradient-to-br from-blue-50 to-purple-50 border-blue-300'
                            : trade.proposal_count && trade.proposal_count > 0
                            ? 'bg-purple-50/50 border-purple-200'
                            : 'bg-white border-gray-200'
                        }`}
                      >
                        {/* Listing Header - Clickable to expand */}
                        <button
                          onClick={() => toggleListing(trade.id, trade.share_slug)}
                          className="w-full p-3.5 text-left hover:bg-black/5 transition-colors rounded-t-lg"
                        >
                          <div className="flex items-start gap-3">
                            {/* Card Preview Images - Show offered items for TRADE/SALE, wanted items for WTB */}
                            {(() => {
                              const previewItems = trade.post_type === 'WTB'
                                ? (trade.wanted_items || [])
                                : (trade.offered_items || []);

                              if (previewItems.length === 0) return null;

                              return (
                                <div className="flex-shrink-0">
                                  <div className="flex gap-1">
                                    {previewItems.slice(0, 3).map((item, idx) => (
                                      <div
                                        key={item.id}
                                        className="w-12 h-16 rounded border border-gray-300 overflow-hidden bg-gray-100 shadow-sm"
                                        style={{ marginLeft: idx > 0 ? '-8px' : '0', zIndex: 3 - idx }}
                                      >
                                        {item.card?.image_url ? (
                                          <img
                                            src={item.card.image_url}
                                            alt={item.card.name}
                                            className="w-full h-full object-cover"
                                          />
                                        ) : (
                                          <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">
                                            No img
                                          </div>
                                        )}
                                      </div>
                                    ))}
                                    {previewItems.length > 3 && (
                                      <div className="w-12 h-16 rounded border border-gray-300 bg-gray-200 flex items-center justify-center text-xs font-semibold text-gray-600 shadow-sm" style={{ marginLeft: '-8px', zIndex: 0 }}>
                                        +{previewItems.length - 3}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              );
                            })()}

                            {/* Listing Info */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
                                <span className={`px-2 py-0.5 rounded text-xs font-semibold ${getPostTypeColor(trade.post_type)}`}>
                                  {trade.post_type}
                                </span>
                                {trade.quality_score && (
                                  <span className="text-xs text-gray-500">
                                    {trade.quality_score}%
                                  </span>
                                )}
                              </div>
                              <h3 className="font-semibold text-gray-900 mb-1 text-sm truncate">
                                {trade.title || `${trade.post_type} Post`}
                              </h3>
                              <p className="text-xs text-gray-500">
                                {new Date(trade.created_at).toLocaleDateString()}
                              </p>
                            </div>

                            {/* Proposal Count & Expand Icon */}
                            <div className="flex items-center gap-2 flex-shrink-0">
                              {trade.proposal_count !== undefined && trade.proposal_count > 0 && (
                                <div className="flex flex-col items-center gap-1">
                                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-md ${
                                    trade.unread_proposal_count && trade.unread_proposal_count > 0
                                      ? 'bg-gradient-to-br from-red-500 to-pink-500 animate-pulse'
                                      : 'bg-gradient-to-br from-purple-500 to-pink-500'
                                  }`}>
                                    {trade.proposal_count}
                                  </div>
                                  {trade.unread_proposal_count !== undefined && trade.unread_proposal_count > 0 && (
                                    <span className="px-1.5 py-0.5 bg-red-500 text-white text-xs font-bold rounded">
                                      {trade.unread_proposal_count} new
                                    </span>
                                  )}
                                </div>
                              )}
                              <FontAwesomeIcon
                                icon={isExpanded ? faChevronUp : faChevronDown}
                                className="w-4 h-4 text-gray-400"
                              />
                            </div>
                          </div>
                        </button>

                        {/* View Full Listing Link */}
                        <div className="px-3.5 pb-2">
                          <Link
                            href={`/t/${trade.share_slug}`}
                            className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                          >
                            View Full Listing →
                          </Link>
                        </div>

                        {/* Expanded Proposals Section */}
                        {isExpanded && (
                          <div className="border-t border-gray-200 p-3.5 bg-white/50">
                            {isLoadingProposals ? (
                              <div className="text-center py-6 text-gray-600 text-sm">
                                <FontAwesomeIcon icon={faSpinner} className="animate-spin mr-2" />
                                Loading proposals...
                              </div>
                            ) : proposals.length === 0 ? (
                              <div className="text-center py-6 text-gray-500 text-sm">
                                No proposals yet
                              </div>
                            ) : (
                              <div className="space-y-3">
                                <h4 className="font-semibold text-gray-900 text-sm mb-2">
                                  Proposals ({proposals.length})
                                </h4>
                                {proposals.map((proposal) => {
                                  const detail = proposalDetails[proposal.id];
                                  const isActionLoading = actionLoading[proposal.id];

                                  return (
                                    <div
                                      key={proposal.id}
                                      className="bg-white rounded-lg border border-gray-200 p-3 shadow-sm"
                                    >
                                      {/* Proposal Header */}
                                      <div className="flex items-start justify-between mb-2">
                                        <div>
                                          <p className="font-semibold text-gray-900 text-sm">
                                            {proposal.proposer_name || 'Anonymous'}
                                          </p>
                                          <p className="text-xs text-gray-500">
                                            {new Date(proposal.created_at).toLocaleDateString()}
                                          </p>
                                        </div>
                                        <span className={`px-2 py-0.5 rounded text-xs font-semibold ${getStatusColor(proposal.status)}`}>
                                          {proposal.status}
                                        </span>
                                      </div>

                                      {/* Proposal Details - Show if loaded */}
                                      {detail && detail.scores && (
                                        <div className="mt-3 space-y-2">
                                          {/* AI Scores */}
                                          <div className="grid grid-cols-3 gap-2">
                                            <div className="text-center">
                                              <div className="text-xs text-gray-600 mb-1">Fairness</div>
                                              <div className={`text-lg font-bold ${
                                                detail.scores.fairness_score >= 80 ? 'text-green-600' :
                                                detail.scores.fairness_score >= 60 ? 'text-yellow-600' : 'text-red-600'
                                              }`}>
                                                {detail.scores.fairness_score}
                                              </div>
                                            </div>
                                            <div className="text-center">
                                              <div className="text-xs text-gray-600 mb-1">Liquidity</div>
                                              <div className={`text-lg font-bold ${
                                                detail.scores.liquidity_score >= 80 ? 'text-green-600' :
                                                detail.scores.liquidity_score >= 60 ? 'text-yellow-600' : 'text-red-600'
                                              }`}>
                                                {detail.scores.liquidity_score}
                                              </div>
                                            </div>
                                            <div className="text-center">
                                              <div className="text-xs text-gray-600 mb-1">Volatility</div>
                                              <div className={`text-lg font-bold ${
                                                detail.scores.volatility_score >= 80 ? 'text-green-600' :
                                                detail.scores.volatility_score >= 60 ? 'text-yellow-600' : 'text-red-600'
                                              }`}>
                                                {detail.scores.volatility_score}
                                              </div>
                                            </div>
                                          </div>

                                          {/* Value Summary */}
                                          <div className="bg-gray-50 rounded p-2 text-xs">
                                            <div className="flex justify-between mb-1">
                                              <span className="text-gray-600">They're offering:</span>
                                              <span className="font-semibold">${(detail.scores.proposer_offer_total_cents / 100).toFixed(2)}</span>
                                            </div>
                                            <div className="flex justify-between">
                                              <span className="text-gray-600">They want:</span>
                                              <span className="font-semibold">${(detail.scores.proposer_want_total_cents / 100).toFixed(2)}</span>
                                            </div>
                                          </div>
                                        </div>
                                      )}

                                      {/* Action Buttons */}
                                      {proposal.status === 'submitted' && (
                                        <div className="flex gap-2 mt-3">
                                          <button
                                            onClick={() => handleAccept(proposal.id)}
                                            disabled={isActionLoading}
                                            className="flex-1 bg-green-600 text-white text-sm font-semibold py-2 px-3 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                          >
                                            {isActionLoading ? (
                                              <><FontAwesomeIcon icon={faSpinner} className="animate-spin mr-1" /> Processing...</>
                                            ) : (
                                              <><FontAwesomeIcon icon={faCheck} className="mr-1" /> Accept</>
                                            )}
                                          </button>
                                          <button
                                            onClick={() => handleReject(proposal.id)}
                                            disabled={isActionLoading}
                                            className="flex-1 bg-red-600 text-white text-sm font-semibold py-2 px-3 rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                          >
                                            {isActionLoading ? (
                                              <><FontAwesomeIcon icon={faSpinner} className="animate-spin mr-1" /> Processing...</>
                                            ) : (
                                              <><FontAwesomeIcon icon={faTimes} className="mr-1" /> Reject</>
                                            )}
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                {proposals.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-gray-600 mb-4 text-sm">You haven't made any proposals yet</p>
                    <Link
                      href="/feed"
                      className="inline-block bg-gradient-to-r from-orange-500 to-red-500 text-white font-semibold text-sm py-2.5 px-5 rounded-lg hover:from-orange-600 hover:to-red-600 transition-all shadow-md"
                    >
                      Browse Feed
                    </Link>
                  </div>
                ) : (
                  proposals.map((proposal) => (
                    <Link
                      key={proposal.id}
                      href={`/p/${proposal.id}`}
                      className="block bg-white rounded-lg border border-gray-200 p-3.5 hover:shadow-md hover:border-gray-300 transition-all"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 mb-1.5">
                            <span className={`px-2 py-0.5 rounded text-xs font-semibold ${getStatusColor(proposal.status)}`}>
                              {proposal.status.toUpperCase()}
                            </span>
                          </div>
                          <h3 className="font-semibold text-gray-900 mb-1 text-sm truncate">
                            Proposal by {proposal.proposer_name || 'Anonymous'}
                          </h3>
                          <p className="text-xs text-gray-500">
                            Submitted {new Date(proposal.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <svg className="w-5 h-5 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </div>
                    </Link>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}


