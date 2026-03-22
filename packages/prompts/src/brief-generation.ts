export interface BriefInput {
  clusterName: string;
  primaryKeyword: string;
  keywords: string[];
  projectDomain: string;
  existingPagePaths: string[];
}

export interface BriefOutput {
  title: string;
  h1: string;
  targetKeyword: string;
  searchIntent: string;
  summary: string;
  outline: Array<{ heading: string; notes?: string }>;
  faqItems: Array<{ question: string; answer: string }>;
  internalLinks: string[];
  notes: string;
}

export function buildBriefGenerationPrompt(input: BriefInput): string {
  const keywordList = input.keywords.map((kw) => `- ${kw}`).join('\n');

  const pagesSection = input.existingPagePaths.length > 0
    ? `\nExisting pages on the site (use these for internal link suggestions):\n${input.existingPagePaths.slice(0, 30).map((p) => `- ${input.projectDomain}${p}`).join('\n')}`
    : '';

  return `You are an expert SEO content strategist. Generate a structured content brief for the following topic cluster.

Domain: ${input.projectDomain}
Cluster: ${input.clusterName}
Primary keyword: ${input.primaryKeyword}

Keywords in this cluster:
${keywordList}
${pagesSection}

Create a comprehensive, publication-ready content brief. Requirements:
- Title: SEO-optimized page title (50-60 characters). Include the primary keyword.
- H1: Main heading for the page. Can differ slightly from the title.
- Target keyword: The primary keyword to optimize for.
- Search intent: One of "informational", "navigational", "commercial", or "transactional".
- Summary: 2-3 sentence description of what this content should cover and why.
- Outline: 4-8 sections with H2/H3 headings. Each can have brief notes on what to cover. Naturally incorporate cluster keywords.
- FAQ items: 3-5 question/answer pairs relevant to the topic. Answers should be 1-2 sentences.
- Internal links: Suggest 2-5 pages from the existing site pages list that should link to or from this content. If no existing pages are relevant, suggest logical page paths.
- Notes: 1-3 practical optimization tips specific to this content.

Do NOT invent fake statistics, search volumes, or competitor data.
Respond with ONLY valid JSON. No markdown fences, no explanation. Schema:

{
  "title": "string",
  "h1": "string",
  "targetKeyword": "string",
  "searchIntent": "informational|navigational|commercial|transactional",
  "summary": "string",
  "outline": [{"heading": "string", "notes": "string"}],
  "faqItems": [{"question": "string", "answer": "string"}],
  "internalLinks": ["string"],
  "notes": "string"
}`;
}
