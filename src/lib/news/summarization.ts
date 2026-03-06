/**
 * AI Summarization Service
 * Supports OpenAI and Anthropic APIs for generating article summaries
 */

export interface SummarizationOptions {
  provider?: "openai" | "anthropic";
  maxLength?: number; // Maximum summary length in characters
}

export interface SummarizationResult {
  summary: string;
  provider: string;
  error?: string;
}

/**
 * Free extractive summarization - extracts first 2-3 sentences without AI
 */
export function extractSummary(text: string, maxLength: number = 200): string {
  if (!text || text.length === 0) return "";
  
  // Split by sentence endings (. ! ?)
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
  
  // Take first 2-3 sentences
  const selectedSentences = sentences.slice(0, 3);
  let summary = selectedSentences.join(" ").trim();
  
  // Clean up extra spaces
  summary = summary.replace(/\s+/g, " ");
  
  // Truncate to maxLength if needed
  if (summary.length > maxLength) {
    summary = summary.substring(0, maxLength);
    // Try to end at a sentence boundary
    const lastPeriod = summary.lastIndexOf(".");
    const lastExclamation = summary.lastIndexOf("!");
    const lastQuestion = summary.lastIndexOf("?");
    const lastBoundary = Math.max(lastPeriod, lastExclamation, lastQuestion);
    
    if (lastBoundary > maxLength * 0.7) {
      summary = summary.substring(0, lastBoundary + 1);
    } else {
      summary = summary.trim() + "...";
    }
  }
  
  return summary;
}

/**
 * Summarizes a news article using AI or free extractive method
 */
export async function summarizeArticle(
  article: { title: string; snippet: string; url?: string },
  options: SummarizationOptions = {}
): Promise<SummarizationResult> {
  const provider = options.provider || detectProvider();
  const maxLength = options.maxLength || 200;

  // If no AI provider available, use free extractive summarization
  if (!provider) {
    const summary = extractSummary(article.snippet, maxLength);
    return {
      summary: summary || article.snippet.substring(0, maxLength),
      provider: "extractive"
    };
  }

  try {
    if (provider === "openai") {
      return await summarizeWithOpenAI(article, maxLength);
    } else if (provider === "anthropic") {
      return await summarizeWithAnthropic(article, maxLength);
    }
  } catch (error) {
    console.error(`Error summarizing article with ${provider}:`, error);
    // Fallback to extractive summarization
    const summary = extractSummary(article.snippet, maxLength);
    return {
      summary: summary || article.snippet.substring(0, maxLength),
      provider: "extractive",
      error: error instanceof Error ? error.message : "Unknown error"
    };
  }

  // Fallback to extractive
  const summary = extractSummary(article.snippet, maxLength);
  return {
    summary: summary || article.snippet.substring(0, maxLength),
    provider: "extractive"
  };
}

/**
 * Summarizes multiple articles in batch
 */
export async function summarizeArticles(
  articles: Array<{ title: string; snippet: string; url?: string }>,
  options: SummarizationOptions = {}
): Promise<SummarizationResult[]> {
  // Summarize articles sequentially to respect rate limits
  const results: SummarizationResult[] = [];
  for (const article of articles) {
    const result = await summarizeArticle(article, options);
    results.push(result);
    // Small delay to avoid rate limits
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return results;
}

/**
 * Detects which AI provider is available based on environment variables
 */
function detectProvider(): "openai" | "anthropic" | null {
  if (process.env.OPENAI_API_KEY) {
    return "openai";
  }
  if (process.env.ANTHROPIC_API_KEY) {
    return "anthropic";
  }
  return null;
}

/**
 * Summarizes using OpenAI API
 */
async function summarizeWithOpenAI(
  article: { title: string; snippet: string; url?: string },
  maxLength: number
): Promise<SummarizationResult> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY not configured");
  }

  const content = `Title: ${article.title}\n\nContent: ${article.snippet}`;
  
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: "gpt-3.5-turbo",
      messages: [
        {
          role: "system",
          content: `You are a news summarizer. Create a concise summary of the article in ${maxLength} characters or less. Focus on key facts and main points.`
        },
        {
          role: "user",
          content: content
        }
      ],
      max_tokens: Math.ceil(maxLength / 3), // Rough estimate: 1 token ≈ 3 chars
      temperature: 0.3
    })
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`OpenAI API error: ${response.status} - ${error}`);
  }

  const data = await response.json();
  const summary = data.choices?.[0]?.message?.content?.trim() || article.snippet.substring(0, maxLength);

  return {
    summary: summary.substring(0, maxLength),
    provider: "openai"
  };
}

/**
 * Summarizes using Anthropic API
 */
async function summarizeWithAnthropic(
  article: { title: string; snippet: string; url?: string },
  maxLength: number
): Promise<SummarizationResult> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY not configured");
  }

  const content = `Title: ${article.title}\n\nContent: ${article.snippet}`;

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01"
    },
    body: JSON.stringify({
      model: "claude-3-haiku-20240307",
      max_tokens: Math.ceil(maxLength / 3),
      messages: [
        {
          role: "user",
          content: `Summarize this news article in ${maxLength} characters or less. Focus on key facts and main points.\n\n${content}`
        }
      ]
    })
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Anthropic API error: ${response.status} - ${error}`);
  }

  const data = await response.json();
  const summary = data.content?.[0]?.text?.trim() || article.snippet.substring(0, maxLength);

  return {
    summary: summary.substring(0, maxLength),
    provider: "anthropic"
  };
}
