export interface AiProvider {
  complete(prompt: string): Promise<string>;
}

// ─── Gemini Provider ─────────────────────────────────

function createGeminiProvider(apiKey: string): AiProvider {
  return {
    async complete(prompt: string): Promise<string> {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.2,
              responseMimeType: 'application/json',
            },
          }),
          signal: AbortSignal.timeout(60_000),
        },
      );

      if (!res.ok) {
        const body = await res.text();
        throw new Error(`Gemini API error ${res.status}: ${body}`);
      }

      const data = await res.json() as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };

      const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
      return text;
    },
  };
}

// ─── OpenAI Provider ─────────────────────────────────

function createOpenAiProvider(apiKey: string): AiProvider {
  return {
    async complete(prompt: string): Promise<string> {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.2,
          response_format: { type: 'json_object' },
        }),
        signal: AbortSignal.timeout(60_000),
      });

      if (!res.ok) {
        const body = await res.text();
        throw new Error(`OpenAI API error ${res.status}: ${body}`);
      }

      const data = await res.json() as { choices: Array<{ message: { content: string } }> };
      return data.choices[0]?.message?.content ?? '';
    },
  };
}

// ─── Dev Fallback Provider ───────────────────────────

function createDevFallbackProvider(): AiProvider {
  return {
    async complete(prompt: string): Promise<string> {
      console.log('[DEV FALLBACK] No AI provider configured. Generating deterministic response.');

      const kwLines = prompt.match(/^\d+\.\s+(.+)$/gm);
      if (kwLines) {
        const allKeywords = kwLines.map((line) => line.replace(/^\d+\.\s+/, '').trim());
        const groups = new Map<string, string[]>();
        for (const kw of allKeywords) {
          const firstWord = kw.split(/\s+/)[0]?.toLowerCase() ?? 'other';
          const group = groups.get(firstWord) ?? [];
          group.push(kw);
          groups.set(firstWord, group);
        }
        const clusters = [...groups.entries()].map(([word, kws]) => ({
          name: `${word.charAt(0).toUpperCase()}${word.slice(1)} Topics`,
          primaryKeyword: kws[0]!,
          keywords: kws,
        }));
        return JSON.stringify({ clusters });
      }

      const pkMatch = prompt.match(/Primary keyword:\s*(.+)/i);
      const clusterMatch = prompt.match(/Cluster:\s*(.+)/i);
      const kwBullets = prompt.match(/^- (.+)$/gm)?.map((l) => l.replace(/^- /, '').trim()) ?? [];
      const primaryKw = pkMatch?.[1]?.trim() ?? 'target keyword';
      const clusterName = clusterMatch?.[1]?.trim() ?? 'Topic';

      return JSON.stringify({
        title: `${primaryKw.charAt(0).toUpperCase()}${primaryKw.slice(1)}: A Complete Guide`,
        h1: `Everything You Need to Know About ${primaryKw.charAt(0).toUpperCase()}${primaryKw.slice(1)}`,
        targetKeyword: primaryKw,
        searchIntent: 'informational',
        summary: `A comprehensive guide covering ${clusterName.toLowerCase()}, including ${kwBullets.slice(0, 3).join(', ')}.`,
        outline: [
          { heading: `What is ${primaryKw}?`, notes: `Define ${primaryKw} and explain its importance.` },
          { heading: `Key Benefits`, notes: `Cover the main advantages and use cases.` },
          { heading: `How to Get Started`, notes: `Step-by-step guide for beginners.` },
          { heading: `Best Practices`, notes: `Expert tips and common mistakes to avoid.` },
        ],
        faqItems: [
          { question: `What is ${primaryKw}?`, answer: `${primaryKw.charAt(0).toUpperCase()}${primaryKw.slice(1)} refers to the practices and strategies involved in ${clusterName.toLowerCase()}.` },
          { question: `Why is ${primaryKw} important?`, answer: `It helps improve search visibility and drive targeted organic traffic to your website.` },
          { question: `How do I start with ${primaryKw}?`, answer: `Begin by understanding your target audience and conducting thorough keyword research.` },
        ],
        internalLinks: kwBullets.slice(0, 3).map((kw) => `/${kw.replace(/\s+/g, '-').toLowerCase()}`),
        notes: `Focus on E-E-A-T signals. Include real examples. Target featured snippet for "${primaryKw}" with a concise definition in the intro.`,
      });
    },
  };
}

// ─── Factory ─────────────────────────────────────────

let _provider: AiProvider | null = null;

export function getAiProvider(): AiProvider {
  if (!_provider) {
    const geminiKey = process.env['GEMINI_API_KEY'];
    const openaiKey = process.env['OPENAI_API_KEY'];

    if (geminiKey) {
      console.log('Using Gemini provider (gemini-2.0-flash)');
      _provider = createGeminiProvider(geminiKey);
    } else if (openaiKey) {
      console.log('Using OpenAI provider (gpt-4o-mini)');
      _provider = createOpenAiProvider(openaiKey);
    } else {
      console.log('No AI key set — using dev fallback');
      _provider = createDevFallbackProvider();
    }
  }
  return _provider;
}
