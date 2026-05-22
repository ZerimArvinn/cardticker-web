"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBell, faInbox, faArrowRight } from "@fortawesome/free-solid-svg-icons";
import Image from 'next/image';

interface ReceivedProposal {
  id: string;
  trade_id: string;
  proposer_name: string | null;
  status: string;
  created_at: string;
  cash_amount_cents: number | null;
  trade?: {
    share_slug: string;
    title: string | null;
    post_type: string;
  };
  offered_items?: Array<{
    card?: { name: string; image_url?: string };
    qty: number;
    condition: string;
  }>;
  wanted_items?: Array<{
    card?: { name: string; image_url?: string };
    qty: number;
    condition: string;
  }>;
}

export default function NotificationsPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [proposals, setProposals] = useState<ReceivedProposal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/auth/login');
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) {
      loadReceivedProposals();
    }
  }, [user]);

  const loadReceivedProposals = async () => {
    setLoading(true);
    try {
      const { fetchAuthSession } = await import('aws-amplify/auth');
      const session = await fetchAuthSession();
      const token = session.tokens?.idToken?.toString();

      if (!token) {
        console.error('No auth token available');
        return;
      }

      const API_BASE_URL = typeof window !== 'undefined'
        ? `http://${window.location.hostname}:8000`
        : 'http://localhost:8000';

      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      };

      const response = await fetch(`${API_BASE_URL}/api/users/me/received-proposals`, { headers });

      if (response.ok) {
        const data = await response.json();
        setProposals(data);
      } else {
        console.error('Failed to fetch received proposals:', await response.text());
      }
    } catch (error) {
      console.error('Failed to load received proposals:', error);
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-red-50 flex items-center justify-center">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-red-50 py-6 md:py-8">
      <div className="max-w-5xl mx-auto px-4">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
            Notifications
          </h1>
          <p className="text-gray-600">Proposals received on your listings</p>
        </div>

        {/* Proposals List */}
        <div>
          {loading ? (
            <div className="text-center py-16">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading notifications...</p>
            </div>
          ) : proposals.length === 0 ? (
            <div className="text-center py-16">
              <FontAwesomeIcon icon={faInbox} className="text-6xl mb-4 text-gray-300" />
              <p className="text-gray-900 font-semibold text-lg mb-2">No proposals yet</p>
              <p className="text-gray-500">When someone makes a proposal on your listings, you'll see them here!</p>
            </div>
          ) : (
            <div className="space-y-3">
              {proposals.map((proposal) => (
                <Link
                  key={proposal.id}
                  href={`/p/${proposal.id}`}
                  className="block bg-white rounded-xl p-4 md:p-5 border border-gray-200 hover:border-orange-400 hover:shadow-md transition-all group"
                >
                  {/* Header: Proposer + Status */}
                  <div className="flex items-start justify-between mb-3 pb-3 border-b border-gray-100">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-500 to-red-600 flex items-center justify-center flex-shrink-0">
                        <span className="text-base font-bold text-white">
                          {proposal.proposer_name ? proposal.proposer_name.charAt(0).toUpperCase() : "?"}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-gray-900 truncate">{proposal.proposer_name || 'Anonymous'}</p>
                        <p className="text-xs text-gray-500">
                          {new Date(proposal.created_at).toLocaleDateString()} · {new Date(proposal.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`px-2.5 py-1 rounded-md text-xs font-semibold uppercase tracking-wide ${
                        proposal.status === 'pending' || proposal.status === 'submitted' ? 'bg-yellow-100 text-yellow-800' :
                        proposal.status === 'accepted' ? 'bg-green-100 text-green-800' :
                        'bg-gray-100 text-gray-700'
                      }`}>
                        {proposal.status}
                      </span>
                      <FontAwesomeIcon icon={faArrowRight} className="text-gray-400 group-hover:text-orange-600 transition-colors text-sm" />
                    </div>
                  </div>

                  {/* Your Listing Context */}
                  {proposal.trade && (
                    <div className="mb-3 p-2.5 bg-gray-50 rounded-lg border border-gray-200">
                      <p className="text-xs font-medium text-gray-500 mb-0.5">
                        On your listing
                      </p>
                      <p className="font-semibold text-gray-900 text-sm">
                        {proposal.trade.title || 'Untitled Listing'}
                      </p>
                      <span className="inline-block mt-1 px-2 py-0.5 bg-white text-gray-700 text-xs font-medium rounded border border-gray-200 capitalize">
                        {proposal.trade.post_type || 'trade'}
                      </span>
                    </div>
                  )}

                  {/* Trade Details: What they're offering vs what they want */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {/* What They're Offering */}
                    <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-6 h-6 rounded bg-green-100 flex items-center justify-center flex-shrink-0">
                          <span className="text-sm">✓</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-gray-900 text-xs">Offering</p>
                          <p className="text-xs text-gray-600">
                            {proposal.offered_items?.length || 0} {(proposal.offered_items?.length || 0) === 1 ? 'card' : 'cards'}
                            {proposal.cash_amount_cents && proposal.cash_amount_cents > 0 && ' + cash'}
                          </p>
                        </div>
                      </div>
                      {proposal.offered_items && proposal.offered_items.length > 0 ? (
                        <div className="flex gap-1.5 overflow-x-auto pb-1">
                          {proposal.offered_items.slice(0, 4).map((item, idx) => (
                            <div key={idx} className="flex-shrink-0 w-16">
                              <div className="aspect-[2.5/3.5] bg-white rounded-md overflow-hidden shadow-sm border border-gray-200">
                                {item.card?.image_url ? (
                                  <Image
                                    src={item.card.image_url}
                                    alt={item.card.name || 'Card'}
                                    width={64}
                                    height={90}
                                    className="w-full h-full object-cover"
                                    unoptimized
                                  />
                                ) : (
                                  <div className="w-full h-full bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
                                    <span className="text-xl">🃏</span>
                                  </div>
                                )}
                              </div>
                              <p className="text-[10px] font-medium text-gray-900 mt-0.5 truncate">{item.card?.name || 'Unknown'}</p>
                              {item.qty > 1 && <p className="text-[10px] text-gray-500">×{item.qty}</p>}
                            </div>
                          ))}
                          {proposal.offered_items.length > 4 && (
                            <div className="flex-shrink-0 w-16 aspect-[2.5/3.5] bg-gray-100 rounded-md flex items-center justify-center border border-gray-200">
                              <p className="text-xs font-semibold text-gray-700">+{proposal.offered_items.length - 4}</p>
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="text-xs text-gray-500 italic">No cards</p>
                      )}
                      {proposal.cash_amount_cents && proposal.cash_amount_cents > 0 && (
                        <div className="mt-2 pt-2 border-t border-gray-200">
                          <span className="px-2 py-0.5 bg-green-100 text-green-800 text-xs font-semibold rounded">
                            + ${(proposal.cash_amount_cents / 100).toFixed(2)}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* What They Want */}
                    <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-6 h-6 rounded bg-blue-100 flex items-center justify-center flex-shrink-0">
                          <span className="text-sm">→</span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-gray-900 text-xs">Wants</p>
                          <p className="text-xs text-gray-600">
                            {proposal.wanted_items?.length || 0} {(proposal.wanted_items?.length || 0) === 1 ? 'card' : 'cards'}
                            {proposal.cash_amount_cents && proposal.cash_amount_cents < 0 && ' + cash'}
                          </p>
                        </div>
                      </div>
                      {proposal.wanted_items && proposal.wanted_items.length > 0 ? (
                        <div className="flex gap-1.5 overflow-x-auto pb-1">
                          {proposal.wanted_items.slice(0, 4).map((item, idx) => (
                            <div key={idx} className="flex-shrink-0 w-16">
                              <div className="aspect-[2.5/3.5] bg-white rounded-md overflow-hidden shadow-sm border border-gray-200">
                                {item.card?.image_url ? (
                                  <Image
                                    src={item.card.image_url}
                                    alt={item.card.name || 'Card'}
                                    width={64}
                                    height={90}
                                    className="w-full h-full object-cover"
                                    unoptimized
                                  />
                                ) : (
                                  <div className="w-full h-full bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
                                    <span className="text-xl">🃏</span>
                                  </div>
                                )}
                              </div>
                              <p className="text-[10px] font-medium text-gray-900 mt-0.5 truncate">{item.card?.name || 'Unknown'}</p>
                              {item.qty > 1 && <p className="text-[10px] text-gray-500">×{item.qty}</p>}
                            </div>
                          ))}
                          {proposal.wanted_items.length > 4 && (
                            <div className="flex-shrink-0 w-16 aspect-[2.5/3.5] bg-gray-100 rounded-md flex items-center justify-center border border-gray-200">
                              <p className="text-xs font-semibold text-gray-700">+{proposal.wanted_items.length - 4}</p>
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="text-xs text-gray-500 italic">Open to offers</p>
                      )}
                      {proposal.cash_amount_cents && proposal.cash_amount_cents < 0 && (
                        <div className="mt-2 pt-2 border-t border-gray-200">
                          <span className="px-2 py-0.5 bg-blue-100 text-blue-800 text-xs font-semibold rounded">
                            + ${(Math.abs(proposal.cash_amount_cents) / 100).toFixed(2)}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

