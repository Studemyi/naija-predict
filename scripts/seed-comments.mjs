/**
 * Naija Predict – Seed Nigerian-style banter comments with replies and likes
 * 
 * Creates 1-2 comments per prediction, ensuring all predictions have comments from demo users.
 * Comments are market-specific and reference the prediction topic.
 * Ensures at least 40% of comments have likes.
 * Requires: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
 */

import { createClient } from "@supabase/supabase-js";
import { readFileSync, existsSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const envPath = existsSync(join(root, ".env.local"))
  ? join(root, ".env.local")
  : join(process.cwd(), ".env.local");
if (existsSync(envPath)) {
  let content = readFileSync(envPath, "utf8");
  content = content.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  content.split("\n").forEach((line) => {
    const m = line.match(/^([^#=]+)=(.*)$/);
    if (m) process.env[m[1].trim()] = m[2].trim().replace(/^["']|["']$/g, "");
  });
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (e.g. in .env.local)");
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false }
});

// Generate market-specific comment templates
function generateMarketComment(market, outcomeLabel) {
  const titleWords = market.title.toLowerCase().split(/\s+/).filter(w => w.length > 2).slice(0, 3);
  const topic = titleWords.join(" ");
  const category = market.category || "";
  
  const templates = [
    `This ${topic} matter don dey drag. Make we see wetin go happen with ${outcomeLabel}.`,
    `Na wa o! This ${topic} one go hard. I dey believe say ${outcomeLabel} go happen.`,
    `I dey follow this ${topic} one closely. ${outcomeLabel} na the way forward, no cap!`,
    `This ${topic} matter don dey long overdue. Make dem just conclude am for ${outcomeLabel}.`,
    `Na important thing this ${topic} one. I dey hope say ${outcomeLabel} go work out well.`,
    `This ${topic} go shake things up. ${outcomeLabel} na sure bet if dem do am well.`,
    `E go hard small for ${topic}, but ${outcomeLabel} fit happen. We go see.`,
    `Dem don dey prepare this ${topic} matter well well. ${outcomeLabel} go make sense.`,
    `This ${topic} one go affect many people. Make dem do am for ${outcomeLabel} side.`,
    `Na true talk. This ${topic} matter don dey long, but ${outcomeLabel} go happen.`,
  ];
  
  // Category-specific templates
  if (category === "sports") {
    return [
      `This ${topic} match go interesting o! ${outcomeLabel} na the way.`,
      `Na wa! This ${topic} game go tough. I dey believe say ${outcomeLabel} go win.`,
      `This ${topic} one go shake the league. ${outcomeLabel} go carry am.`,
    ][Math.floor(Math.random() * 3)];
  } else if (category === "politics") {
    return [
      `This ${topic} matter don dey drag for politics. ${outcomeLabel} go happen.`,
      `Na important thing this ${topic} one. ${outcomeLabel} na the way forward.`,
      `This ${topic} go affect many people. Make dem do am for ${outcomeLabel} side.`,
    ][Math.floor(Math.random() * 3)];
  } else if (category === "finance") {
    return [
      `This ${topic} matter go affect the economy. ${outcomeLabel} go make sense.`,
      `Na important thing this ${topic} one for economy. ${outcomeLabel} go happen.`,
      `This ${topic} go shake the market. ${outcomeLabel} na sure bet.`,
    ][Math.floor(Math.random() * 3)];
  }
  
  return templates[Math.floor(Math.random() * templates.length)];
}

function generateReply(originalComment, outcomeLabel) {
  const replies = [
    "Na true o! You dey talk sense.",
    "I dey with you on this one.",
    "Make we just dey watch and see.",
    "This one go interesting, no doubt.",
    `You dey right. ${outcomeLabel} go happen.`,
    "Na true talk. Dem don dey prepare am.",
    "I dey hope say e go work out.",
    "This one go make sense if e happen.",
    "Make we dey follow am closely.",
    "E go hard, but e fit happen."
  ];
  return replies[Math.floor(Math.random() * replies.length)];
}

function hoursAgo(hours) {
  const d = new Date();
  d.setHours(d.getHours() - hours);
  return d.toISOString();
}

async function main() {
  console.log("Fetching demo users...");
  const { data: users, error: usersError } = await supabase
    .from("users")
    .select("id, email, display_name")
    .like("email", "%@demo.naijapredict.com")
    .order("created_at", { ascending: true });

  if (usersError || !users || users.length === 0) {
    console.error("Failed to fetch demo users:", usersError);
    process.exit(1);
  }

  if (users.length < 10) {
    console.warn(`Found only ${users.length} demo users. Expected 10.`);
  }

  console.log(`Found ${users.length} demo users`);

  // Fetch all predictions with their market and outcome details
  console.log("Fetching all predictions...");
  const { data: predictions, error: predError } = await supabase
    .from("predictions")
    .select("id, market_id, market_outcome_id, user_id, created_at")
    .limit(10000);

  if (predError) {
    console.error("Failed to fetch predictions:", predError);
    process.exit(1);
  }

  if (!predictions || predictions.length === 0) {
    console.log("No predictions found. Exiting.");
    process.exit(0);
  }

  console.log(`Found ${predictions.length} predictions`);

  // Get unique market IDs and outcome IDs
  const marketIds = [...new Set(predictions.map((p) => p.market_id))];
  const outcomeIds = [...new Set(predictions.map((p) => p.market_outcome_id))];

  // Fetch market details
  const { data: markets, error: marketsError } = await supabase
    .from("markets")
    .select("id, slug, title, category")
    .in("id", marketIds);

  if (marketsError || !markets) {
    console.error("Failed to fetch markets:", marketsError);
    process.exit(1);
  }

  // Fetch outcome details
  const { data: outcomes, error: outcomesError } = await supabase
    .from("market_outcomes")
    .select("id, label")
    .in("id", outcomeIds);

  if (outcomesError || !outcomes) {
    console.error("Failed to fetch outcomes:", outcomesError);
    process.exit(1);
  }

  // Create maps for quick lookup
  const marketMap = new Map(markets.map((m) => [m.id, m]));
  const outcomeMap = new Map(outcomes.map((o) => [o.id, o]));

  console.log(`Found ${markets.length} markets and ${outcomes.length} outcomes`);

  // Clear existing comments from demo users
  console.log("Clearing existing demo user comments...");
  const userIds = users.map((u) => u.id);
  await supabase.from("comments").delete().in("user_id", userIds);

  const allCommentIds = [];
  const allUserIds = users.map((u) => u.id);
  const commentsByMarket = new Map(); // Track comments per market for like distribution

  // Create 1-2 comments per prediction
  console.log("Creating comments for predictions...");
  let commentCounter = 0;
  let predictionsProcessed = 0;

  for (const prediction of predictions) {
    const market = marketMap.get(prediction.market_id);
    const outcome = outcomeMap.get(prediction.market_outcome_id);

    if (!market || !outcome) {
      console.warn(`Skipping prediction ${prediction.id}: market or outcome not found`);
      continue;
    }

    const outcomeLabel = outcome.label;
    const commentsToCreate = Math.random() > 0.3 ? 2 : 1; // 70% get 2 comments, 30% get 1
    const marketComments = commentsByMarket.get(market.id) || [];

    for (let i = 0; i < commentsToCreate; i++) {
      // Distribute users evenly across comments, ensuring all demo users participate
      const userIndex = (commentCounter + i) % users.length;
      const user = users[userIndex];
      const hoursBack = commentCounter * 2 + i; // Stagger timestamps
      const createdAt = hoursAgo(hoursBack);

      const commentBody = generateMarketComment(market, outcomeLabel);

      const { data: comment, error: commentError } = await supabase
        .from("comments")
        .insert({
          market_id: market.id,
          user_id: user.id,
          body: commentBody,
          created_at: createdAt
        })
        .select("id")
        .single();

      if (commentError) {
        console.error(`Failed to create comment for prediction ${prediction.id}:`, commentError);
        continue;
      }

      marketComments.push(comment.id);
      allCommentIds.push(comment.id);
      commentCounter++;

      // Add 1 reply randomly (30% chance)
      if (Math.random() > 0.7) {
        const replyUserIndex = (userIndex + 1) % users.length;
        const replyUser = users[replyUserIndex];
        const replyCreatedAt = new Date(createdAt);
        replyCreatedAt.setHours(replyCreatedAt.getHours() + 1);

        const { error: replyError } = await supabase.from("comments").insert({
          market_id: market.id,
          user_id: replyUser.id,
          body: generateReply(null, outcomeLabel),
          parent_comment_id: comment.id,
          created_at: replyCreatedAt.toISOString()
        });

        if (replyError) {
          console.error(`Failed to create reply:`, replyError);
        }
      }
    }

    commentsByMarket.set(market.id, marketComments);
    predictionsProcessed++;

    if (predictionsProcessed % 50 === 0) {
      console.log(`Processed ${predictionsProcessed}/${predictions.length} predictions...`);
    }
  }

  console.log(`Created comments for ${predictionsProcessed} predictions`);

  // Calculate likes: at least 40% of comments should have likes
  const totalComments = allCommentIds.length;
  const minLikedComments = Math.ceil(totalComments * 0.4);
  const commentsToLike = new Set();

  // Ensure at least 1 liked comment per market
  for (const [marketId, commentIds] of commentsByMarket) {
    if (commentIds.length > 0) {
      // Randomly select at least 1 comment per market to have likes
      const randomComment = commentIds[Math.floor(Math.random() * commentIds.length)];
      commentsToLike.add(randomComment);
    }
  }

  // Add more comments to reach 40% threshold
  const remainingNeeded = minLikedComments - commentsToLike.size;
  if (remainingNeeded > 0) {
    const availableComments = allCommentIds.filter((id) => !commentsToLike.has(id));
    const shuffled = [...availableComments].sort(() => Math.random() - 0.5);
    for (let i = 0; i < Math.min(remainingNeeded, shuffled.length); i++) {
      commentsToLike.add(shuffled[i]);
    }
  }

  // Add likes to selected comments
  console.log("Adding likes...");
  let totalLikes = 0;
  for (const commentId of commentsToLike) {
    // Each liked comment gets 1-5 likes from different users
    const numLikes = Math.floor(Math.random() * 5) + 1;
    const shuffledUsers = [...allUserIds].sort(() => Math.random() - 0.5);
    const usersToLike = shuffledUsers.slice(0, Math.min(numLikes, allUserIds.length));

    for (const userId of usersToLike) {
      const { error: likeError } = await supabase.from("comment_likes").insert({
        comment_id: commentId,
        user_id: userId
      });

      if (!likeError) {
        totalLikes++;
      }
    }
  }

  const likedPercentage = ((commentsToLike.size / totalComments) * 100).toFixed(1);
  console.log(`\n✅ Done! Created ${totalComments} comments for ${predictionsProcessed} predictions.`);
  console.log(`   Added ${totalLikes} likes to ${commentsToLike.size} comments (${likedPercentage}% of comments).`);
  console.log(`   Comments distributed across ${markets.length} markets.`);
}

main().catch((err) => {
  console.error("Error:", err);
  process.exit(1);
});
