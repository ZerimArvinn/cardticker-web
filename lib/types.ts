/**
 * TypeScript types matching the backend API schemas
 */

export interface Card {
  id: string;
  name: string;
  set_name: string;
  card_number: string;
  rarity: string | null;
  image_url: string | null;
  game: string;
  external_ids: Record<string, any> | null;
  created_at: string;
}

export interface TradeItemCreate {
  card_id: string;
  qty: number;
  condition: string;
  language: string;
  user_photos?: Array<{url: string; label?: string}>;
}

export interface TradeItem {
  id: string;
  side: "offer" | "want";
  card_id: string;
  qty: number;
  condition: string;
  language: string;
  user_photos?: Array<{url: string; label?: string}>;
  card?: Card;
}

// Lightweight version for feed (no user_photos to reduce payload)
export interface TradeItemLite {
  id: string;
  side: "offer" | "want";
  card_id: string;
  qty: number;
  condition: string;
  language: string;
  card?: Card;
}

export interface TradeCreate {
  title?: string;
  notes?: string;
  cash_amount_cents?: number;
  post_type?: "TRADE" | "SALE" | "WTB";
  offered_items: TradeItemCreate[];
  wanted_items: TradeItemCreate[];
}

export interface Trade {
  id: string;
  share_slug: string;
  title: string | null;
  notes: string | null;
  cash_amount_cents: number | null;
  creator_user_id: string | null;
  creator_name: string | null;
  created_at: string;
  view_count?: number;
  status?: string;
}

export interface TradeDetail extends Trade {
  offered_items: TradeItem[];
  wanted_items: TradeItem[];
}

export interface ProposalItemCreate {
  card_id: string;
  qty: number;
  condition: string;
  language: string;
}

export interface ProposalItem {
  id: string;
  side: "offer" | "want";
  card_id: string;
  qty: number;
  condition: string;
  language: string;
  card?: Card;
}

export interface ProposalCreate {
  proposer_name?: string;
  cash_amount_cents?: number;
  offered_items: ProposalItemCreate[];
  wanted_items: ProposalItemCreate[];
}

export interface Proposal {
  id: string;
  trade_id: string;
  proposer_user_id: string | null;
  proposer_name: string | null;
  cash_amount_cents: number | null;
  status: string;
  viewed_at: string | null;
  created_at: string;
}

export interface ProposalScores {
  fairness_score: number;
  liquidity_score: number;
  volatility_score: number;
  proposer_offer_total_cents: number;
  proposer_want_total_cents: number;
  value_diff_cents: number;
  value_diff_description: string;
  explanation: string[];
}

export interface ProposalDetail extends Proposal {
  offered_items: ProposalItem[];
  wanted_items: ProposalItem[];
  scores: ProposalScores | null;
  trade_slug?: string;
  trade_creator_user_id?: string | null;
}

// Feed-specific types
export interface FeedItemSummary {
  offering: string;
  requesting: string;
}

export interface FeedGeo {
  country: string;
  region: string;
  domestic_only: boolean;
}

export interface FeedPost {
  post_id: string;
  post_type: "TRADE" | "SALE" | "WTB";
  share_slug: string;
  created_at: string;
  creator_user_id: string | null;
  // Title, description, and creator info
  title: string | null;
  notes: string | null;
  creator_name: string | null;
  hero_image: string | null;
  summary: FeedItemSummary;
  offered_items_count: number;
  requested_items_count: number;
  geo: FeedGeo;
  quality_score: number | null;
  // Using lite version without user_photos for performance
  offered_items: TradeItemLite[];
  requested_items: TradeItemLite[];
  cash_adjustment: number | null;
}

export interface FeedResponse {
  posts: FeedPost[];
  total: number;
  has_more: boolean;
}

