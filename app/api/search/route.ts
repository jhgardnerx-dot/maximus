import { NextRequest } from 'next/server'

export const runtime = 'edge'

export async function POST(req: NextRequest) {
  try {
    const { query, focus = 'internet' } = await req.json()

    const apiKey = req.headers.get('x-perplexity-key') || process.env.PERPLEXITY_API_KEY

    if (!apiKey) {
      // Return a graceful fallback — no key means show manual search link
      return Response.json({
        noKey: true,
        query,
        searchUrl: `https://www.perplexity.ai/search?q=${encodeURIComponent(query)}`,
      })
    }

    const res = await fetch('https://api.perplexity.ai/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'sonar',
        messages: [
          {
            role: 'system',
            content:
              'You are a research assistant providing concise, cited intelligence for government BD and technical consulting. Always include source citations. Be direct and factual. Structure output with clear sections.',
          },
          { role: 'user', content: query },
        ],
        max_tokens: 1024,
        return_citations: true,
        search_domain_filter: [],
        search_recency_filter: focus === 'news' ? 'week' : 'month',
      }),
    })

    if (!res.ok) {
      const err = await res.text()
      throw new Error(`Perplexity API error: ${err}`)
    }

    const data = await res.json()
    const content = data.choices?.[0]?.message?.content ?? ''
    const citations = data.citations ?? []

    return Response.json({ content, citations, query })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    return Response.json({ error: message }, { status: 500 })
  }
}
