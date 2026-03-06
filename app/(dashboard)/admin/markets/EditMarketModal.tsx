"use client";

import { useState, useEffect, FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Market, MarketOutcome } from "@/types/db";
import { SettleMarketButton } from "./SettleMarketButton";
import { VoidPredictionButton } from "../predictions/VoidPredictionButton";

export type PredictionRow = {
  id: string;
  user_id: string;
  userLabel: string;
  market_id: string;
  marketTitle: string;
  outcomeLabel: string;
  stake_amount: number;
  potential_payout: number;
  status: string;
  created_at: string;
};

type Tab = "details" | "outcomes" | "predictions" | "news";

interface EditMarketModalProps {
  market: Market;
  outcomes: MarketOutcome[];
  predictionRows: PredictionRow[];
  onClose: () => void;
}

const CATEGORIES = ["sports", "politics", "entertainment", "finance", "other"];
const STATUSES = ["draft", "open", "closed", "settled", "voided"];

export function EditMarketModal({
  market,
  outcomes,
  predictionRows,
  onClose
}: EditMarketModalProps) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("details");

  const [title, setTitle] = useState(market.title);
  const [slug, setSlug] = useState(market.slug ?? "");
  const [description, setDescription] = useState(market.description ?? "");
  const [imageUrl, setImageUrl] = useState(market.image_url ?? "");
  const [resolutionSource, setResolutionSource] = useState(
    (market as Market & { resolution_source?: string | null }).resolution_source ?? ""
  );
  const [category, setCategory] = useState(market.category);
  const [tagsInput, setTagsInput] = useState(
    (market.tags && market.tags.length > 0 ? market.tags.join(", ") : "")
  );
  const [status, setStatus] = useState(market.status);
  const [closesAt, setClosesAt] = useState(
    market.closes_at ? new Date(market.closes_at).toISOString().slice(0, 16) : ""
  );
  const [minStake, setMinStake] = useState(Math.round(Number(market.min_stake) / 100));
  const [maxStake, setMaxStake] = useState<number | "">(
    market.max_stake != null ? Math.round(Number(market.max_stake) / 100) : ""
  );

  const [savingDetails, setSavingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);

  const [newOutcomeLabel, setNewOutcomeLabel] = useState("");
  const [newOutcomeOdds, setNewOutcomeOdds] = useState("2.00");
  const [addingOutcome, setAddingOutcome] = useState(false);
  const [outcomeError, setOutcomeError] = useState<string | null>(null);

  const [editingOutcomeId, setEditingOutcomeId] = useState<string | null>(null);
  const [outcomeEditLabel, setOutcomeEditLabel] = useState("");
  const [outcomeEditOdds, setOutcomeEditOdds] = useState("");

  const [newsLoading, setNewsLoading] = useState(false);
  const [newsError, setNewsError] = useState<string | null>(null);
  const [newsStatus, setNewsStatus] = useState<{
    articles: unknown[];
    cached: boolean;
    fetched_at?: string;
    error?: string;
  } | null>(null);

  const handleRefreshNews = async () => {
    setNewsLoading(true);
    setNewsError(null);
    try {
      const res = await fetch(`/api/markets/${market.id}/news?force_refresh=true`);
      if (!res.ok) {
        throw new Error("Failed to refresh news");
      }
      const data = await res.json();
      setNewsStatus(data);
    } catch (err) {
      setNewsError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setNewsLoading(false);
    }
  };

  const loadNewsStatus = async () => {
    try {
      const res = await fetch(`/api/markets/${market.id}/news`);
      if (res.ok) {
        const data = await res.json();
        setNewsStatus(data);
      }
    } catch (err) {
      // Silent fail
    }
  };

  // Load news status when news tab is opened
  useEffect(() => {
    if (tab === "news" && !newsStatus) {
      loadNewsStatus();
    }
  }, [tab, newsStatus]);

  const handleSaveDetails = async (e: FormEvent) => {
    e.preventDefault();
    setSavingDetails(true);
    setDetailsError(null);
    try {
      const res = await fetch(`/api/admin/markets/${market.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          slug: slug.trim() || null,
          description: description.trim() || null,
          image_url: imageUrl.trim() || null,
          resolution_source: resolutionSource.trim() || null,
          category,
          tags: tagsInput.trim() ? tagsInput.split(",").map((t) => t.trim()).filter(Boolean) : [],
          status,
          closes_at: closesAt ? new Date(closesAt).toISOString() : null,
          min_stake: minStake,
          max_stake: maxStake === "" ? null : maxStake
        })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to update market.");
      }
      router.refresh();
    } catch (err: unknown) {
      setDetailsError(err instanceof Error ? err.message : "Failed to save.");
    } finally {
      setSavingDetails(false);
    }
  };

  const handleAddOutcome = async () => {
    if (!newOutcomeLabel.trim()) return;
    const odds = Number(newOutcomeOdds);
    if (Number.isNaN(odds) || odds < 1) {
      setOutcomeError("Odds must be >= 1.");
      return;
    }
    setAddingOutcome(true);
    setOutcomeError(null);
    try {
      const res = await fetch(`/api/admin/markets/${market.id}/outcomes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: newOutcomeLabel.trim(), odds })
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to add outcome.");
      }
      setNewOutcomeLabel("");
      setNewOutcomeOdds("2.00");
      router.refresh();
    } catch (err: unknown) {
      setOutcomeError(err instanceof Error ? err.message : "Failed to add outcome.");
    } finally {
      setAddingOutcome(false);
    }
  };

  const startEditOutcome = (o: MarketOutcome) => {
    setEditingOutcomeId(o.id);
    setOutcomeEditLabel(o.label);
    setOutcomeEditOdds(String(o.odds));
  };

  const saveOutcomeEdit = async () => {
    if (!editingOutcomeId) return;
    const odds = Number(outcomeEditOdds);
    if (Number.isNaN(odds) || odds < 1) return;
    try {
      const res = await fetch(
        `/api/admin/markets/${market.id}/outcomes/${editingOutcomeId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            label: outcomeEditLabel.trim(),
            odds
          })
        }
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to update outcome.");
      }
      setEditingOutcomeId(null);
      router.refresh();
    } catch {
      // could set error state
    }
  };

  const removeOutcome = async (outcomeId: string) => {
    if (!confirm("Remove this outcome? (Only allowed when no predictions reference it.)")) return;
    try {
      const res = await fetch(
        `/api/admin/markets/${market.id}/outcomes/${outcomeId}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to delete outcome.");
      }
      router.refresh();
    } catch {
      // could set error state
    }
  };

  const outcomeHasPredictions = (outcomeId: string) => {
    const outcome = outcomes.find((o) => o.id === outcomeId);
    return outcome ? predictionRows.some((p) => p.outcomeLabel === outcome.label) : false;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-market-title"
    >
      <div className="card flex max-h-[90vh] w-full max-w-2xl flex-col rounded-xl shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-700">
          <h2 id="edit-market-title" className="heading-subsection">
            Edit market
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-gray-200"
            aria-label="Close"
          >
            <span className="text-xl leading-none">&times;</span>
          </button>
        </div>

        <div className="flex border-b border-gray-100 dark:border-gray-700">
          {(["details", "outcomes", "predictions", "news"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-4 py-2 text-sm font-medium capitalize ${
                tab === t
                  ? "border-b-2 border-primary text-primary"
                  : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {tab === "details" && (
            <form onSubmit={handleSaveDetails} className="space-y-3">
              {detailsError && (
                <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{detailsError}</p>
              )}
              <label className="block text-xs font-medium text-gray-700">
                Title
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="block text-xs font-medium text-gray-700">
                Slug (URL)
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  placeholder="auto from title if empty"
                />
              </label>
              <label className="block text-xs font-medium text-gray-700">
                Description
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={3}
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="block text-xs font-medium text-gray-700">
                Image URL
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="block text-xs font-medium text-gray-700">
                Settlement / resolution source
                <input
                  type="text"
                  value={resolutionSource}
                  onChange={(e) => setResolutionSource(e.target.value)}
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  placeholder="e.g. INEC, official league site URL"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Source of truth for settling this market (shown on market page).
                </p>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-medium text-gray-700">
                  Category
                  <div className="mt-1 flex gap-2">
                    <select
                      value={CATEGORIES.includes(category) ? category : "custom"}
                      onChange={(e) => {
                        if (e.target.value === "custom") {
                          // Keep current value if it's already custom
                          if (!CATEGORIES.includes(category)) return;
                          // Otherwise, don't change - let user type in input
                        } else {
                          setCategory(e.target.value);
                        }
                      }}
                      className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm capitalize"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                      <option value="custom">Custom...</option>
                    </select>
                    {!CATEGORIES.includes(category) && (
                      <input
                        type="text"
                        value={category}
                        onChange={(e) => setCategory(e.target.value.toLowerCase().replace(/\s+/g, "-"))}
                        placeholder="Enter category"
                        className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm"
                      />
                    )}
                  </div>
                </label>
                <label className="block text-xs font-medium text-gray-700">
                  Status
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as Market["status"])}
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm capitalize"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="block text-xs font-medium text-gray-700">
                Tags (comma-separated)
                <input
                  type="text"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                />
              </label>
              <label className="block text-xs font-medium text-gray-700">
                Closes at
                <input
                  type="datetime-local"
                  value={closesAt}
                  onChange={(e) => setClosesAt(e.target.value)}
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-medium text-gray-700">
                  Min stake (₦)
                  <input
                    type="number"
                    min={0}
                    value={minStake}
                    onChange={(e) => setMinStake(Number(e.target.value) || 0)}
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-gray-700">
                  Max stake (₦, optional)
                  <input
                    type="number"
                    min={0}
                    value={maxStake === "" ? "" : maxStake}
                    onChange={(e) =>
                      setMaxStake(e.target.value === "" ? "" : Number(e.target.value) || 0)
                    }
                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={savingDetails}
                className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
              >
                {savingDetails ? "Saving..." : "Save details"}
              </button>
            </form>
          )}

          {tab === "outcomes" && (
            <div className="space-y-4">
              <p className="text-[11px] text-gray-500">
                Edit outcome labels and odds. Add outcome only for markets with no bets. Remove only when no predictions reference that outcome.
              </p>
              <div className="space-y-2">
                {outcomes.map((o) => (
                  <div
                    key={o.id}
                    className="flex flex-wrap items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 p-3"
                  >
                    {editingOutcomeId === o.id ? (
                      <>
                        <input
                          type="text"
                          value={outcomeEditLabel}
                          onChange={(e) => setOutcomeEditLabel(e.target.value)}
                          className="rounded-md border border-gray-300 px-2 py-1 text-sm"
                        />
                        <input
                          type="number"
                          step="0.01"
                          min={1}
                          value={outcomeEditOdds}
                          onChange={(e) => setOutcomeEditOdds(e.target.value)}
                          className="w-20 rounded-md border border-gray-300 px-2 py-1 text-sm"
                        />
                        <button
                          type="button"
                          onClick={saveOutcomeEdit}
                          className="rounded-md bg-primary px-2 py-1 text-xs text-white"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingOutcomeId(null)}
                          className="rounded-md border border-gray-300 px-2 py-1 text-xs"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <span className="font-medium text-gray-900">{o.label}</span>
                        <span className="text-xs text-gray-600">Odds: {o.odds}</span>
                        {o.is_winning_outcome && (
                          <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                            Winning
                          </span>
                        )}
                        {market.status !== "settled" && market.status !== "voided" && (
                          <>
                            <button
                              type="button"
                              onClick={() => startEditOutcome(o)}
                              className="rounded-md border border-gray-300 px-2 py-1 text-[11px]"
                            >
                              Edit
                            </button>
                            <SettleMarketButton
                              marketId={market.id}
                              winningOutcomeId={o.id}
                              disabled={market.status === "draft"}
                            />
                            {!outcomeHasPredictions(o.id) && (
                              <button
                                type="button"
                                onClick={() => removeOutcome(o.id)}
                                className="rounded-md border border-red-200 bg-red-50 px-2 py-1 text-[11px] text-red-700"
                              >
                                Remove
                              </button>
                            )}
                          </>
                        )}
                      </>
                    )}
                  </div>
                ))}
              </div>
              {market.status !== "settled" && market.status !== "voided" && (
                <div className="flex flex-wrap items-center gap-2 border-t border-gray-200 pt-3">
                  <input
                    type="text"
                    value={newOutcomeLabel}
                    onChange={(e) => setNewOutcomeLabel(e.target.value)}
                    placeholder="New outcome label"
                    className="rounded-md border border-gray-300 px-2 py-1 text-sm"
                  />
                  <input
                    type="number"
                    step="0.01"
                    min={1}
                    value={newOutcomeOdds}
                    onChange={(e) => setNewOutcomeOdds(e.target.value)}
                    className="w-20 rounded-md border border-gray-300 px-2 py-1 text-sm"
                  />
                  <button
                    type="button"
                    onClick={handleAddOutcome}
                    disabled={addingOutcome || !newOutcomeLabel.trim()}
                    className="rounded-md bg-primary px-3 py-1 text-xs text-white disabled:opacity-60"
                  >
                    {addingOutcome ? "Adding..." : "Add outcome"}
                  </button>
                  {outcomeError && (
                    <p className="text-[11px] text-red-600">{outcomeError}</p>
                  )}
                </div>
              )}
              <div className="border-t border-gray-200 pt-3">
                {market.status !== "settled" && market.status !== "voided" && (
                  <SettleMarketButton
                    marketId={market.id}
                    winningOutcomeId={null}
                    label="Void market"
                    variant="secondary"
                    disabled={false}
                  />
                )}
              </div>
            </div>
          )}

          {tab === "predictions" && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-[11px]">
                <thead className="border-b text-gray-500">
                  <tr>
                    <th className="py-2">User</th>
                    <th className="py-2">Outcome</th>
                    <th className="py-2 text-right">Stake</th>
                    <th className="py-2 text-right">Payout</th>
                    <th className="py-2">Status</th>
                    <th className="py-2">Created</th>
                    <th className="py-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {predictionRows.length > 0 ? (
                    predictionRows.map((r) => (
                      <tr key={r.id} className="border-b last:border-0">
                        <td className="py-2 text-gray-900">{r.userLabel}</td>
                        <td className="py-2">{r.outcomeLabel}</td>
                        <td className="py-2 text-right font-medium">
                          ₦{(r.stake_amount / 100).toLocaleString("en-NG")}
                        </td>
                        <td className="py-2 text-right">
                          ₦{(r.potential_payout / 100).toLocaleString("en-NG")}
                        </td>
                        <td className="py-2 capitalize">{r.status}</td>
                        <td className="py-2 text-gray-500">
                          {new Date(r.created_at).toLocaleString("en-NG", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit"
                          })}
                        </td>
                        <td className="py-2">
                          {r.status === "pending" && <VoidPredictionButton predictionId={r.id} />}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={7} className="py-4 text-center text-gray-500">
                        No predictions on this market.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {tab === "news" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-[11px] text-gray-500">
                  Manage news articles for this market. News is automatically fetched and cached.
                </p>
                <button
                  type="button"
                  onClick={handleRefreshNews}
                  disabled={newsLoading}
                  className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {newsLoading ? "Refreshing..." : "Refresh news"}
                </button>
              </div>

              {newsError && (
                <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-700">{newsError}</p>
              )}

              {newsStatus && (
                <div className="space-y-2 rounded-lg border border-gray-200 bg-gray-50 p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-gray-700">Status</span>
                    <span className={`font-medium ${newsStatus.cached ? "text-gray-600" : "text-emerald-600"}`}>
                      {newsStatus.cached ? "Cached" : "Fresh"}
                    </span>
                  </div>
                  {newsStatus.fetched_at && (
                    <p className="text-[11px] text-gray-500">
                      Last fetched: {new Date(newsStatus.fetched_at).toLocaleString()}
                    </p>
                  )}
                  {newsStatus.error && (
                    <p className="text-[11px] font-medium text-red-600">
                      Error: {newsStatus.error}
                    </p>
                  )}
                  <div className="mt-2">
                    <p className="text-[11px] font-medium text-gray-700">
                      Articles found: {Array.isArray(newsStatus.articles) ? newsStatus.articles.length : 0}
                    </p>
                    {Array.isArray(newsStatus.articles) && newsStatus.articles.length > 0 && (
                      <ul className="mt-2 space-y-1">
                        {newsStatus.articles.slice(0, 3).map((article: any, idx: number) => (
                          <li key={idx} className="text-[11px] text-gray-600">
                            • {article.title || article.source || `Article ${idx + 1}`}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}

              {!newsStatus && !newsLoading && (
                <p className="text-xs text-gray-500">Click "Refresh news" to fetch articles for this market.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
