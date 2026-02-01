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
}

export interface TradeItem {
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
  offered_items: TradeItemCreate[];
  wanted_items: TradeItemCreate[];
}

export interface Trade {
  id: string;
  share_slug: string;
  title: string | null;
  notes: string | null;
  created_at: string;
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
  offered_items: ProposalItemCreate[];
  wanted_items: ProposalItemCreate[];
}

export interface Proposal {
  id: string;
  trade_id: string;
  proposer_name: string | null;
  status: string;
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
}

