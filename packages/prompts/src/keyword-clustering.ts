export interface ClusteringInput {
  keywords: string[];
  projectDomain?: string;
}

export interface ClusteringOutputCluster {
  name: string;
  primaryKeyword: string;
  keywords: string[];
}

export function buildKeywordClusteringPrompt(input: ClusteringInput): string {
  const keywordList = input.keywords.map((kw, i) => `${i + 1}. ${kw}`).join('\n');

  return `You are an SEO keyword clustering expert. Group the following keywords into semantic topic clusters.

Rules:
- Every keyword from the list below MUST appear in exactly one cluster.
- Do NOT invent, modify, or omit any keyword. Use them exactly as written.
- Each cluster must have a short descriptive name (2-5 words).
- Each cluster must have a primaryKeyword — the most representative keyword in that cluster.
- Group by search intent and topical similarity, not just word overlap.
- Aim for 3-10 clusters depending on keyword diversity. Avoid single-keyword clusters unless truly unique.
${input.projectDomain ? `- Context: these keywords relate to the domain "${input.projectDomain}".` : ''}

Keywords:
${keywordList}

Respond with ONLY a JSON array. No markdown, no explanation. Schema:
[
  {
    "name": "Cluster Name",
    "primaryKeyword": "most representative keyword",
    "keywords": ["keyword1", "keyword2", ...]
  }
]`;
}
