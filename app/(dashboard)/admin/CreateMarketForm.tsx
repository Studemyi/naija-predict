"use client";

import { useState, FormEvent, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";

type OutcomeInput = {
  label: string;
  odds: string;
};

const DEFAULT_TEMPLATE: OutcomeInput[] = [
  { label: "Yes", odds: "2.00" },
  { label: "No", odds: "2.00" }
];

const TEMPLATE_PRESETS: Record<string, OutcomeInput[]> = {
  binary: DEFAULT_TEMPLATE,
  "3-way": [
    { label: "Option A", odds: "3.00" },
    { label: "Option B", odds: "3.00" },
    { label: "Option C", odds: "3.00" }
  ],
  "5-way": [
    { label: "", odds: "5.00" },
    { label: "", odds: "5.00" },
    { label: "", odds: "5.00" },
    { label: "", odds: "5.00" },
    { label: "", odds: "5.00" }
  ]
};

export function CreateMarketForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("sports");
  const [customCategory, setCustomCategory] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [tagsInput, setTagsInput] = useState("");
  const [slug, setSlug] = useState("");
  const [closesAt, setClosesAt] = useState("");
  const [minStake, setMinStake] = useState(100);
  const [maxStake, setMaxStake] = useState<number | "">("");
  const [outcomes, setOutcomes] = useState<OutcomeInput[]>(() => [...DEFAULT_TEMPLATE]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [tagSuggestions, setTagSuggestions] = useState<string[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [templateKey, setTemplateKey] = useState<"binary" | "3-way" | "5-way">("binary");
  const suggestDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const effectiveCategory =
    category === "custom"
      ? customCategory.trim().toLowerCase().replace(/\s+/g, "-") || ""
      : category;

  const fetchTagSuggestions = useCallback(
    async (t: string, d: string, c: string) => {
      if (!t.trim() && !d.trim() && !c) {
        setTagSuggestions([]);
        return;
      }
      setSuggestionsLoading(true);
      try {
        const params = new URLSearchParams();
        if (t.trim()) params.set("title", t.trim());
        if (d.trim()) params.set("description", d.trim());
        if (c) params.set("category", c);
        const res = await fetch(`/api/admin/markets/suggest-tags?${params}`);
        if (res.ok) {
          const data = await res.json();
          setTagSuggestions(Array.isArray(data.suggestions) ? data.suggestions : []);
        } else {
          setTagSuggestions([]);
        }
      } catch {
        setTagSuggestions([]);
      } finally {
        setSuggestionsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    if (suggestDebounceRef.current) clearTimeout(suggestDebounceRef.current);
    suggestDebounceRef.current = setTimeout(() => {
      fetchTagSuggestions(title, description, effectiveCategory);
    }, 400);
    return () => {
      if (suggestDebounceRef.current) clearTimeout(suggestDebounceRef.current);
    };
  }, [title, description, effectiveCategory, fetchTagSuggestions]);

  const addSuggestedTag = (tag: string) => {
    const current = tagsInput.trim().split(",").map((t) => t.trim()).filter(Boolean);
    const normalized = tag.trim().toLowerCase();
    if (normalized && !current.map((t) => t.toLowerCase()).includes(normalized)) {
      setTagsInput(current.length ? `${current.join(", ")}, ${tag.trim()}` : tag.trim());
    }
  };

  const addOutcome = () => {
    setOutcomes((prev) => [...prev, { label: "", odds: "2.00" }]);
  };

  const updateOutcome = (index: number, field: keyof OutcomeInput, value: string) => {
    setOutcomes((prev) =>
      prev.map((o, i) => (i === index ? { ...o, [field]: value } : o))
    );
  };

  const removeOutcome = (index: number) => {
    setOutcomes((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!title.trim()) {
      setError("Title is required.");
      return;
    }

    const cleanedOutcomes = outcomes.filter(
      (o) => o.label.trim() && o.odds && !Number.isNaN(Number(o.odds))
    );

    if (cleanedOutcomes.length < 2) {
      setError("Please define at least two valid outcomes.");
      return;
    }

    setSubmitting(true);

    try {
      // Use custom category if selected, otherwise use the selected category
      const finalCategory = category === "custom" 
        ? customCategory.trim().toLowerCase().replace(/\s+/g, "-") || "other"
        : category;
      
      if (category === "custom" && !customCategory.trim()) {
        setError("Please enter a custom category name.");
        setSubmitting(false);
        return;
      }

      const res = await fetch("/api/admin/markets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          category: finalCategory,
          closesAt: closesAt || null,
          minStake,
          maxStake: maxStake === "" ? null : maxStake,
          outcomes: cleanedOutcomes,
          imageUrl: imageUrl.trim() || null,
          tags: tagsInput.trim() ? tagsInput.split(",").map((t) => t.trim()).filter(Boolean) : undefined,
          slug: slug.trim() || null
        })
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to create market.");
      }

      setSuccess("Market created successfully.");
      setTitle("");
      setDescription("");
      setCategory("sports");
      setCustomCategory("");
      setImageUrl("");
      setTagsInput("");
      setSlug("");
      setClosesAt("");
      setMinStake(100);
      setMaxStake("");
      setTemplateKey("binary");
      setOutcomes([...DEFAULT_TEMPLATE]);
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unexpected error.");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    "w-full min-h-[44px] rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:placeholder-gray-400";
  const labelClass = "block text-xs font-medium text-gray-700 dark:text-gray-300";
  const outcomeInputClass =
    "rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100 dark:placeholder-gray-400";

  return (
    <form onSubmit={handleSubmit} className="create-market-form space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="heading-subsection">Create new market</h2>
        <p className="text-[11px] text-gray-500 dark:text-gray-400">
          Draft a question and outcomes users can predict on.
        </p>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">
          {error}
        </p>
      )}
      {success && (
        <p className="rounded-lg bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
          {success}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <label className="block space-y-1.5">
          <span className={labelClass}>Title</span>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={inputClass}
            placeholder="Will CBN devalue the naira before Q3?"
          />
        </label>
        <div className="block space-y-1.5">
          <span className={labelClass}>Category</span>
          <div className="flex gap-2">
            <select
              value={category === "custom" ? "custom" : category}
              onChange={(e) => {
                if (e.target.value === "custom") {
                  setCategory("custom");
                } else {
                  setCategory(e.target.value);
                  setCustomCategory("");
                }
              }}
              className={`${inputClass} flex-1`}
            >
              <option value="sports">Sports</option>
              <option value="politics">Politics</option>
              <option value="entertainment">Entertainment</option>
              <option value="finance">Finance</option>
              <option value="other">Other</option>
              <option value="custom">Custom...</option>
            </select>
            {category === "custom" && (
              <input
                type="text"
                value={customCategory}
                onChange={(e) => setCustomCategory(e.target.value)}
                placeholder="Enter category name"
                className={`${inputClass} flex-1`}
              />
            )}
          </div>
        </div>
      </div>

      <label className="block space-y-1.5">
        <span className={labelClass}>Image URL (optional)</span>
        <input
          type="url"
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
          className={inputClass}
          placeholder="https://example.com/image.jpg"
        />
      </label>

      <div className="block space-y-1.5">
        <span className={labelClass}>Tags (optional, comma-separated)</span>
        <input
          type="text"
          value={tagsInput}
          onChange={(e) => setTagsInput(e.target.value)}
          className={inputClass}
          placeholder="naira, CBN, economy"
        />
        {(tagSuggestions.length > 0 || suggestionsLoading) && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[11px] text-gray-500 dark:text-gray-400">
              Suggestions:
            </span>
            {suggestionsLoading ? (
              <span className="text-xs text-gray-500 dark:text-gray-400">Loading…</span>
            ) : (
              tagSuggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => addSuggestedTag(s)}
                  className="rounded-full border border-gray-300 bg-gray-50 px-2.5 py-1 text-xs font-medium text-gray-700 transition-colors hover:border-primary hover:bg-primary/10 hover:text-primary dark:border-gray-600 dark:bg-gray-800 dark:text-gray-300 dark:hover:border-primary dark:hover:bg-primary/20 dark:hover:text-primary"
                >
                  + {s}
                </button>
              ))
            )}
          </div>
        )}
      </div>

      <label className="block space-y-1.5">
        <span className={labelClass}>Slug (optional, for URL; auto-generated from title if empty)</span>
        <input
          type="text"
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          className={inputClass}
          placeholder="cbn-naira-q3"
        />
      </label>

      <label className="block space-y-1.5">
        <span className={labelClass}>Description</span>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className={`${inputClass} min-h-[100px] resize-y`}
          rows={3}
          placeholder="Context, settlement source, and any edge cases."
        />
      </label>

      <div className="grid gap-4 md:grid-cols-3">
        <label className="block space-y-1.5">
          <span className={labelClass}>Closes at</span>
          <input
            type="datetime-local"
            value={closesAt}
            onChange={(e) => setClosesAt(e.target.value)}
            className={inputClass}
          />
        </label>
        <label className="block space-y-1.5">
          <span className={labelClass}>Min stake (₦)</span>
          <input
            type="text"
            inputMode="numeric"
            value={minStake}
            onChange={(e) => setMinStake(Number(e.target.value) || 0)}
            className={inputClass}
          />
        </label>
        <label className="block space-y-1.5">
          <span className={labelClass}>Max stake (₦, optional)</span>
          <input
            type="text"
            inputMode="numeric"
            value={maxStake === "" ? "" : maxStake}
            onChange={(e) =>
              setMaxStake(e.target.value === "" ? "" : Number(e.target.value) || 0)
            }
            className={inputClass}
          />
        </label>
      </div>

      <div className="space-y-3 rounded-lg border-2 border-dashed border-gray-200 p-4 dark:border-gray-700">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className={labelClass}>Outcomes & odds</span>
            <p className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400">
              Prediction option names and decimal odds (e.g. 2.50). Users see these when placing bets.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-gray-500 dark:text-gray-400">Template:</span>
            <select
              value={templateKey}
              onChange={(e) => {
                const key = e.target.value as "binary" | "3-way" | "5-way";
                if (key && TEMPLATE_PRESETS[key]) {
                  setTemplateKey(key);
                  setOutcomes(TEMPLATE_PRESETS[key].map((o) => ({ ...o })));
                }
              }}
              className="rounded-md border border-gray-300 px-2 py-1.5 text-xs dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
              aria-label="Outcome template"
            >
              <option value="binary">Binary (Yes/No)</option>
              <option value="3-way">3-way (e.g. who will win)</option>
              <option value="5-way">5-way (blank slots)</option>
            </select>
            <button
              type="button"
              onClick={addOutcome}
              className="btn btn-secondary px-3 py-1.5 text-xs"
            >
              + Add outcome
            </button>
          </div>
        </div>
        <div role="group" aria-label="Outcome rows" className="mt-3">
          <div
            className="grid gap-x-3 gap-y-2"
            style={{
              gridTemplateColumns: outcomes.length > 2 ? "1fr 10rem auto" : "1fr 10rem"
            }}
          >
            <span className="py-1.5 text-[11px] font-medium text-gray-500 dark:text-gray-400">
              Option name
            </span>
            <span className="py-1.5 text-right text-[11px] font-medium text-gray-500 dark:text-gray-400">
              Odds
            </span>
            {outcomes.length > 2 && <span className="py-1.5" aria-hidden />}
            {outcomes.map((o, index) => (
              <div key={index} className="contents">
                <label htmlFor={`outcome-label-${index}`} className="sr-only">
                  Option {index + 1} name
                </label>
                <input
                  id={`outcome-label-${index}`}
                  name={`outcome-label-${index}`}
                  type="text"
                  value={o.label}
                  onChange={(e) => updateOutcome(index, "label", e.target.value)}
                  placeholder="e.g. Yes, No"
                  className={`min-h-[42px] w-full ${outcomeInputClass}`}
                  autoComplete="off"
                  aria-label={`Option ${index + 1} name`}
                />
                <label htmlFor={`outcome-odds-${index}`} className="sr-only">
                  Option {index + 1} odds
                </label>
                <input
                  id={`outcome-odds-${index}`}
                  name={`outcome-odds-${index}`}
                  type="text"
                  inputMode="decimal"
                  value={o.odds}
                  onChange={(e) => updateOutcome(index, "odds", e.target.value)}
                  placeholder="2.00"
                  className={`min-h-[42px] min-w-[10rem] w-full text-right ${outcomeInputClass}`}
                  autoComplete="off"
                  aria-label={`Option ${index + 1} odds`}
                />
                {outcomes.length > 2 ? (
                  <button
                    type="button"
                    onClick={() => removeOutcome(index)}
                    className="self-center text-xs text-red-600 hover:underline dark:text-red-400"
                    aria-label={`Remove option ${index + 1}`}
                  >
                    Remove
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="btn btn-primary min-h-[44px] px-6 py-2.5 text-sm shadow-sm"
      >
        {submitting ? "Creating..." : "Create market"}
      </button>
    </form>
  );
}

