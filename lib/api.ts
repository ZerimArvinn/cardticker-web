/**
 * API client for CardTicker Trades backend
 */

import type {
  Card,
  TradeCreate,
  Trade,
  TradeDetail,
  ProposalCreate,
  ProposalDetail,
} from "./types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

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
  const response = await fetch(`${API_BASE_URL}/api/trades`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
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
  const response = await fetch(`${API_BASE_URL}/api/trades/${slug}/proposals`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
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

