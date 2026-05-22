/**
 * API client for CardTicker Trades backend
 */

import type {
  Card,
  TradeCreate,
  Trade,
  TradeDetail,
  ProposalCreate,
  Proposal,
  ProposalDetail,
  FeedResponse,
} from "./types";
import { fetchAuthSession } from 'aws-amplify/auth';

// Dynamically determine API URL based on current hostname
const getApiBaseUrl = () => {
  if (typeof window !== 'undefined') {
    // Client-side: use the same hostname but port 8000
    const hostname = window.location.hostname;
    return `http://${hostname}:8000`;
  }
  // Server-side: use environment variable or default
  return process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
};

const API_BASE_URL = getApiBaseUrl();

/**
 * Get authorization headers with JWT token if available
 */
async function getAuthHeaders(): Promise<HeadersInit> {
  try {
    const session = await fetchAuthSession();
    const token = session.tokens?.idToken?.toString();

    if (token) {
      return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      };
    }
  } catch (error) {
    // User not authenticated, continue without token
  }

  return {
    'Content-Type': 'application/json',
  };
}

/**
 * Fetch all available cards
 */
export async function getCards(): Promise<Card[]> {
  const response = await fetch(`${API_BASE_URL}/api/cards`);
  if (!response.ok) {
    throw new Error(`Failed to fetch cards: ${response.statusText}`);
  }
  return response.json();
}

/**
 * Create a new trade post
 */
export async function createTrade(trade: TradeCreate): Promise<Trade> {
  const headers = await getAuthHeaders();
  const response = await fetch(`${API_BASE_URL}/api/trades`, {
    method: "POST",
    headers,
    body: JSON.stringify(trade),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || `Failed to create trade: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Get trade details by slug
 */
export async function getTrade(slug: string): Promise<TradeDetail> {
  const response = await fetch(`${API_BASE_URL}/api/trades/${slug}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch trade: ${response.statusText}`);
  }
  return response.json();
}

/**
 * Submit a proposal for a trade
 */
export async function createProposal(
  slug: string,
  proposal: ProposalCreate
): Promise<ProposalDetail> {
  const headers = await getAuthHeaders();
  const response = await fetch(`${API_BASE_URL}/api/trades/${slug}/proposals`, {
    method: "POST",
    headers,
    body: JSON.stringify(proposal),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || `Failed to create proposal: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Get proposal details with AI scores
 */
export async function getProposal(proposalId: string): Promise<ProposalDetail> {
  const response = await fetch(`${API_BASE_URL}/api/proposals/${proposalId}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch proposal: ${response.statusText}`);
  }
  return response.json();
}

/**
 * Get all proposals for a specific trade
 */
export async function getTradeProposals(slug: string): Promise<Proposal[]> {
  const response = await fetch(`${API_BASE_URL}/api/trades/${slug}/proposals`);
  if (!response.ok) {
    throw new Error(`Failed to fetch proposals: ${response.statusText}`);
  }
  return response.json();
}

/**
 * Mark a proposal as viewed
 */
export async function markProposalViewed(proposalId: string): Promise<void> {
  const headers = await getAuthHeaders();
  const response = await fetch(`${API_BASE_URL}/api/proposals/${proposalId}/mark-viewed`, {
    method: "POST",
    headers,
  });

  if (!response.ok) {
    throw new Error(`Failed to mark proposal as viewed: ${response.statusText}`);
  }
}

/**
 * Accept a proposal (seller only)
 */
export async function acceptProposal(proposalId: string): Promise<Proposal> {
  const headers = await getAuthHeaders();
  const response = await fetch(`${API_BASE_URL}/api/proposals/${proposalId}/accept`, {
    method: "PATCH",
    headers,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || `Failed to accept proposal: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Reject a proposal (seller only)
 */
export async function rejectProposal(proposalId: string): Promise<Proposal> {
  const headers = await getAuthHeaders();
  const response = await fetch(`${API_BASE_URL}/api/proposals/${proposalId}/reject`, {
    method: "PATCH",
    headers,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.detail || `Failed to reject proposal: ${response.statusText}`);
  }

  return response.json();
}

/**
 * Format price in cents to dollars
 */
export function formatPrice(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

/**
 * Get score color based on value (0-100)
 */
export function getScoreColor(score: number): string {
  if (score >= 80) return "text-green-600";
  if (score >= 60) return "text-yellow-600";
  if (score >= 40) return "text-orange-600";
  return "text-red-600";
}

/**
 * Get feed posts
 */
export async function getFeed(
  country?: string,
  limit: number = 20,
  offset: number = 0
): Promise<FeedResponse> {
  const params = new URLSearchParams();
  if (country) params.append("country", country);
  params.append("limit", limit.toString());
  params.append("offset", offset.toString());

  const response = await fetch(`${API_BASE_URL}/api/feed?${params.toString()}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch feed: ${response.statusText}`);
  }
  return response.json();
}

/**
 * Get user photos for a specific trade item (lazy loading)
 */
export async function getTradeItemPhotos(itemId: string): Promise<{item_id: string; user_photos: Array<{url: string; label?: string}>}> {
  const response = await fetch(`${API_BASE_URL}/api/trades/items/${itemId}/photos`);
  if (!response.ok) {
    throw new Error(`Failed to fetch item photos: ${response.statusText}`);
  }
  return response.json();
}

