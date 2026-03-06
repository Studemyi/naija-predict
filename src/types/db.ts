export interface User {
  id: string;
  auth_user_id: string;
  email: string;
  display_name: string | null;
  phone: string | null;
  country: string;
  date_of_birth: string | null;
  terms_accepted_at: string | null;
  is_admin: boolean;
  profile_picture_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserKyc {
  user_id: string;
  bvn: string | null;
  nin: string | null;
  id_document_url: string | null;
  status: "pending" | "verified" | "rejected";
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Market {
  id: string;
  slug: string | null;
  title: string;
  description: string | null;
  category: string;
  tags: string[] | null;
  status: "draft" | "open" | "closed" | "settled" | "voided";
  starts_at: string | null;
  closes_at: string | null;
  min_stake: number;
  max_stake: number | null;
  max_total_exposure: number | null;
  currency: string;
  image_url: string | null;
  resolution_source: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface MarketOutcome {
  id: string;
  market_id: string;
  label: string;
  odds: string;
  is_winning_outcome: boolean | null;
  created_at: string;
}

export interface Prediction {
  id: string;
  user_id: string;
  market_id: string;
  market_outcome_id: string;
  stake_amount: number;
  potential_payout: number;
  status: "pending" | "won" | "lost" | "voided";
  created_at: string;
  updated_at: string;
}

export interface SiteSetting {
  key: string;
  // Config values are stored as JSON; shape depends on the key
  // e.g. { value: boolean } for flags, { value: string } for text.
  value: Record<string, unknown> | null;
  updated_at: string;
}