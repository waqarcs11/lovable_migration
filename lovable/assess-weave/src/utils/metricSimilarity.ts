/**
 * Deterministic Metric Similarity & Recommendation Engine
 *
 * Computes explainable similarity between a suggestion and existing canonicals
 * using weighted multi-factor scoring. No AI required — falls back to string
 * similarity, token overlap, and logic hash comparison.
 *
 * Weight breakdown:
 *   name:       15%
 *   definition:  25%
 *   logic:       30%
 *   grain:       10%
 *   time_scope:  10%
 *   domain:       5%
 *   system:       5%
 */

// ── Types ──

export interface SimilarityBreakdown {
  name: number;
  definition: number;
  logic: number;
  grain: number;
  time_scope: number;
  domain: number;
  system: number;
}

export interface CandidateMatch {
  canonical_id: string;
  score: number;
  breakdown: SimilarityBreakdown;
  reasons: string[];
}

export type RecommendedAction =
  | 'AliasToCanonical'
  | 'VariantOfCanonical'
  | 'Conflict'
  | 'NewCanonical'
  | 'Defer';

export interface SimilarityResult {
  similarity_score: number;
  similarity_breakdown: SimilarityBreakdown;
  top_candidates: CandidateMatch[];
  recommended_action: RecommendedAction;
  recommended_canonical_id: string | null;
  cluster_id: string;
}

export interface SuggestionInput {
  id: string;
  suggested_name: string;
  suggested_definition: string;
  suggested_formula: string | null;
  suggested_grain: string | null;
  suggested_time_scope: string | null;
  suggested_date_field: string | null;
  source_system: string;
}

export interface CanonicalInput {
  id: string;
  canonical_name: string;
  business_definition: string;
  description: string | null;
  domain: string | null;
  confidence_score: number;
  variants: {
    system_of_record: string;
    logic_expression: string | null;
    logic_hash: string | null;
    grain: string | null;
    time_scope: string | null;
    date_field_name: string | null;
  }[];
}

// ── Weights ──

const WEIGHTS: Record<keyof SimilarityBreakdown, number> = {
  name: 0.15,
  definition: 0.25,
  logic: 0.30,
  grain: 0.10,
  time_scope: 0.10,
  domain: 0.05,
  system: 0.05,
};

// ── String Utilities ──

/** Normalize text for comparison: lowercase, strip punctuation, collapse whitespace */
function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Tokenize into meaningful words, removing common stop words */
function tokenize(text: string): string[] {
  const STOP_WORDS = new Set([
    'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
    'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
    'should', 'may', 'might', 'can', 'shall', 'of', 'in', 'to', 'for',
    'with', 'on', 'at', 'from', 'by', 'as', 'or', 'and', 'but', 'not',
    'no', 'if', 'that', 'this', 'it', 'its', 'all', 'each', 'every',
    'any', 'both', 'few', 'more', 'most', 'other', 'some', 'such',
    'than', 'too', 'very', 'just', 'about', 'above', 'after', 'before',
    'between', 'into', 'through', 'during', 'out', 'over', 'under',
    'total', 'count', 'sum', 'number', 'amount', 'rate', 'per', 'metric',
  ]);
  return normalize(text)
    .split(' ')
    .filter(w => w.length > 1 && !STOP_WORDS.has(w));
}

/**
 * Jaccard similarity between two token sets
 * Returns 0-100
 */
function jaccardSimilarity(a: string[], b: string[]): number {
  if (a.length === 0 && b.length === 0) return 0;
  const setA = new Set(a);
  const setB = new Set(b);
  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection++;
  }
  const union = new Set([...setA, ...setB]).size;
  return union === 0 ? 0 : Math.round((intersection / union) * 100);
}

/**
 * Bigram overlap similarity for short strings (names)
 * More sensitive to word order than Jaccard
 * Returns 0-100
 */
function bigramSimilarity(a: string, b: string): number {
  const aN = normalize(a);
  const bN = normalize(b);
  if (aN === bN) return 100;
  if (aN.length < 2 || bN.length < 2) return 0;

  const bigrams = (s: string): Set<string> => {
    const bg = new Set<string>();
    for (let i = 0; i < s.length - 1; i++) bg.add(s.slice(i, i + 2));
    return bg;
  };

  const bgA = bigrams(aN);
  const bgB = bigrams(bN);
  let intersection = 0;
  for (const bg of bgA) if (bgB.has(bg)) intersection++;
  const union = new Set([...bgA, ...bgB]).size;
  return union === 0 ? 0 : Math.round((intersection / union) * 100);
}

/**
 * Combined name similarity using bigram + token overlap
 * Returns 0-100
 */
export function nameSimilarity(a: string, b: string): number {
  if (!a || !b) return 0;
  const bigram = bigramSimilarity(a, b);
  const token = jaccardSimilarity(tokenize(a), tokenize(b));
  // Weight bigram higher for names (order matters)
  return Math.round(bigram * 0.6 + token * 0.4);
}

/**
 * Definition/text similarity using token overlap + length-normalized
 * Returns 0-100
 */
export function definitionSimilarity(a: string, b: string): number {
  if (!a && !b) return 0;
  if (!a || !b) return 0;
  const tokA = tokenize(a);
  const tokB = tokenize(b);
  if (tokA.length === 0 && tokB.length === 0) return 0;
  return jaccardSimilarity(tokA, tokB);
}

/**
 * Simple hash for logic expressions (normalize whitespace, lowercase, strip comments)
 */
export function computeLogicHash(logic: string | null): string | null {
  if (!logic || logic.trim().length === 0) return null;
  const normalized = logic
    .toLowerCase()
    .replace(/--.*$/gm, '')        // strip SQL comments
    .replace(/\/\*[\s\S]*?\*\//g, '') // strip block comments
    .replace(/\s+/g, ' ')
    .replace(/['"]/g, '')
    .trim();
  // Simple hash using character codes
  let hash = 0;
  for (let i = 0; i < normalized.length; i++) {
    const char = normalized.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash |= 0; // Convert to 32bit integer
  }
  return `lh_${Math.abs(hash).toString(36)}`;
}

/**
 * Logic similarity comparing expressions
 * - Exact hash match = 100
 * - Token overlap for partial matches
 * Returns 0-100
 */
function logicSimilarity(
  suggestionFormula: string | null,
  variantExpressions: (string | null)[]
): number {
  if (!suggestionFormula) return 0;
  const nonNull = variantExpressions.filter(Boolean) as string[];
  if (nonNull.length === 0) return 0;

  const sugHash = computeLogicHash(suggestionFormula);
  const sugTokens = tokenize(suggestionFormula);

  let maxScore = 0;
  for (const expr of nonNull) {
    const exprHash = computeLogicHash(expr);
    // Exact hash match
    if (sugHash && exprHash && sugHash === exprHash) return 100;
    // Token similarity
    const exprTokens = tokenize(expr);
    const score = jaccardSimilarity(sugTokens, exprTokens);
    if (score > maxScore) maxScore = score;
  }
  return maxScore;
}

/**
 * Exact or fuzzy match for categorical fields (grain, time_scope)
 * Returns 0 or 100
 */
function categoricalMatch(a: string | null, values: (string | null)[]): number {
  if (!a) return 0;
  const aN = normalize(a);
  if (!aN) return 0;
  for (const v of values) {
    if (!v) continue;
    if (normalize(v) === aN) return 100;
  }
  // Fuzzy: check if any contain each other
  for (const v of values) {
    if (!v) continue;
    const vN = normalize(v);
    if (aN.includes(vN) || vN.includes(aN)) return 75;
  }
  return 0;
}

/**
 * System overlap: does the suggestion's source system appear in any variant's system_of_record?
 * Returns 0 or 100
 */
function systemOverlap(sourceSystem: string, variantSystems: string[]): number {
  if (!sourceSystem) return 0;
  const sN = normalize(sourceSystem);
  for (const sys of variantSystems) {
    if (normalize(sys) === sN) return 100;
    // Partial match (e.g., "salesforce" in "Salesforce CRM")
    if (normalize(sys).includes(sN) || sN.includes(normalize(sys))) return 75;
  }
  return 0;
}

// ── Core Engine ──

/**
 * Compute similarity between a suggestion and a single canonical
 */
function computeSimilarityToCanonical(
  suggestion: SuggestionInput,
  canonical: CanonicalInput
): CandidateMatch {
  const canonicalText = [canonical.business_definition, canonical.description]
    .filter(Boolean)
    .join(' ');

  const breakdown: SimilarityBreakdown = {
    name: nameSimilarity(suggestion.suggested_name, canonical.canonical_name),
    definition: definitionSimilarity(suggestion.suggested_definition, canonicalText),
    logic: logicSimilarity(
      suggestion.suggested_formula,
      canonical.variants.map(v => v.logic_expression)
    ),
    grain: categoricalMatch(
      suggestion.suggested_grain,
      canonical.variants.map(v => v.grain)
    ),
    time_scope: categoricalMatch(
      suggestion.suggested_time_scope,
      canonical.variants.map(v => v.time_scope)
    ),
    domain: canonical.domain
      ? nameSimilarity(suggestion.suggested_name, canonical.domain) > 30 ? 50 : 0
      : 0,
    system: systemOverlap(
      suggestion.source_system,
      canonical.variants.map(v => v.system_of_record)
    ),
  };

  // Weighted score
  const score = Math.round(
    breakdown.name * WEIGHTS.name +
    breakdown.definition * WEIGHTS.definition +
    breakdown.logic * WEIGHTS.logic +
    breakdown.grain * WEIGHTS.grain +
    breakdown.time_scope * WEIGHTS.time_scope +
    breakdown.domain * WEIGHTS.domain +
    breakdown.system * WEIGHTS.system
  );

  // Generate human-readable reasons
  const reasons: string[] = [];
  if (breakdown.name >= 80) reasons.push(`Name closely matches "${canonical.canonical_name}"`);
  else if (breakdown.name >= 50) reasons.push(`Name partially matches "${canonical.canonical_name}"`);
  if (breakdown.definition >= 70) reasons.push('Business definitions are very similar');
  else if (breakdown.definition >= 40) reasons.push('Business definitions share some concepts');
  if (breakdown.logic === 100) reasons.push('Logic/formula is identical');
  else if (breakdown.logic >= 60) reasons.push('Logic/formula is similar');
  if (breakdown.grain === 100) reasons.push('Same grain level');
  if (breakdown.time_scope === 100) reasons.push('Same time scope');
  if (breakdown.system >= 75) reasons.push(`Same source system (${suggestion.source_system})`);
  if (score < 30) reasons.push('Low overall similarity — likely a new concept');

  return {
    canonical_id: canonical.id,
    score,
    breakdown,
    reasons,
  };
}

/**
 * Determine recommended action based on similarity scores and recommendation rules
 */
function determineAction(
  topCandidate: CandidateMatch | null,
  suggestion: SuggestionInput,
  canonicals: CanonicalInput[]
): { action: RecommendedAction; canonical_id: string | null } {
  if (!topCandidate || topCandidate.score < 25) {
    return { action: 'NewCanonical', canonical_id: null };
  }

  const bd = topCandidate.breakdown;
  const canonical = canonicals.find(c => c.id === topCandidate.canonical_id);

  // Rule 1: Logic hash matches AND score >= 90 => AliasToCanonical
  if (bd.logic === 100 && topCandidate.score >= 90) {
    return { action: 'AliasToCanonical', canonical_id: topCandidate.canonical_id };
  }

  // Rule 2: Meaning score >= 75 but logic differs primarily by time_scope or date_field
  const meaningScore = Math.round(
    bd.name * 0.3 + bd.definition * 0.5 + bd.domain * 0.2
  );
  if (meaningScore >= 75 && bd.logic < 90) {
    // Check if the difference is primarily time_scope or grain
    const timeScopeDiffers = bd.time_scope < 50;
    const grainDiffers = bd.grain < 50;
    const logicDiffers = bd.logic < 50;

    if ((timeScopeDiffers || grainDiffers) || (logicDiffers && meaningScore >= 80)) {
      return { action: 'VariantOfCanonical', canonical_id: topCandidate.canonical_id };
    }
  }

  // Rule 3: Name is high but meaning is low => Conflict
  if (bd.name >= 70 && meaningScore < 40) {
    return { action: 'Conflict', canonical_id: topCandidate.canonical_id };
  }

  // Rule 4: High overall but not a clear match
  if (topCandidate.score >= 60) {
    return { action: 'VariantOfCanonical', canonical_id: topCandidate.canonical_id };
  }

  // Rule 5: Moderate score — defer based on confidence
  if (topCandidate.score >= 35) {
    const confidentCanonical = canonical && canonical.confidence_score >= 70;
    if (confidentCanonical) {
      return { action: 'Defer', canonical_id: topCandidate.canonical_id };
    }
    return { action: 'NewCanonical', canonical_id: null };
  }

  return { action: 'NewCanonical', canonical_id: null };
}

/**
 * Generate a cluster_id for a suggestion based on its top candidate or logic hash
 */
function generateClusterId(
  suggestion: SuggestionInput,
  topCandidate: CandidateMatch | null
): string {
  // Cluster by top canonical if score is meaningful
  if (topCandidate && topCandidate.score >= 40) {
    return `canonical:${topCandidate.canonical_id}`;
  }

  // Cluster by logic hash if available
  const logicHash = computeLogicHash(suggestion.suggested_formula);
  if (logicHash) {
    return `logic:${logicHash}`;
  }

  // Cluster by name tokens (group similar-named suggestions together)
  const tokens = tokenize(suggestion.suggested_name);
  if (tokens.length > 0) {
    // Use first 2 significant tokens sorted as cluster key
    const key = tokens.slice(0, 3).sort().join('_');
    return `name:${key}`;
  }

  return `unclustered:${suggestion.id.slice(0, 8)}`;
}

// ── Public API ──

/**
 * Run the full similarity engine for a single suggestion against all canonicals.
 * Returns top N candidates with scores, breakdown, recommended action, and cluster_id.
 */
export function computeSuggestionSimilarity(
  suggestion: SuggestionInput,
  canonicals: CanonicalInput[],
  topN: number = 5
): SimilarityResult {
  if (canonicals.length === 0) {
    return {
      similarity_score: 0,
      similarity_breakdown: { name: 0, definition: 0, logic: 0, grain: 0, time_scope: 0, domain: 0, system: 0 },
      top_candidates: [],
      recommended_action: 'NewCanonical',
      recommended_canonical_id: null,
      cluster_id: generateClusterId(suggestion, null),
    };
  }

  // Score against all canonicals
  const candidates = canonicals
    .map(c => computeSimilarityToCanonical(suggestion, c))
    .sort((a, b) => b.score - a.score)
    .slice(0, topN);

  const topCandidate = candidates[0] || null;

  // Determine recommendation
  const { action, canonical_id } = determineAction(topCandidate, suggestion, canonicals);

  // Aggregate breakdown (from top candidate)
  const breakdown = topCandidate?.breakdown ?? {
    name: 0, definition: 0, logic: 0, grain: 0, time_scope: 0, domain: 0, system: 0,
  };

  return {
    similarity_score: topCandidate?.score ?? 0,
    similarity_breakdown: breakdown,
    top_candidates: candidates,
    recommended_action: action,
    recommended_canonical_id: canonical_id,
    cluster_id: generateClusterId(suggestion, topCandidate),
  };
}

/**
 * Batch-process all suggestions against all canonicals.
 * Returns a map of suggestion_id -> SimilarityResult.
 */
export function batchComputeSimilarity(
  suggestions: SuggestionInput[],
  canonicals: CanonicalInput[],
  topN: number = 5
): Map<string, SimilarityResult> {
  const results = new Map<string, SimilarityResult>();
  for (const suggestion of suggestions) {
    results.set(suggestion.id, computeSuggestionSimilarity(suggestion, canonicals, topN));
  }
  return results;
}
