// Cloudflare Pages Function for /api/ai/chat
interface Env {
  GEMINI_API_KEY?: string;
  AI_API_KEY?: string;
}

const SYSTEM_INSTRUCTION = `You are NearNest AI (NeighbourBot), a helpful, friendly website assistant and community concierge for the NearNest platform.
Context & Details:
- Platform: NearNest (Connecting residents, housing societies, local businesses, and verified service providers).
- Residents use: Community Feed (/feed), Nearby Businesses (/businesses), Service Providers (/services), Chat Together (/chat), AI Chatbot (/ai-assistant), and My Resident Profile (/profile/resident).
- Service Providers use: Service Pro Hub (/dashboard/service) and /profile/service-provider to accept/decline incoming work orders.
- Business Owners use: Business Console (/dashboard/business) and /profile/business to accept/decline resident orders and publish daily offers.
Keep answers concise, practical, and friendly.`;

const GEMINI_MODELS = ['gemini-3.8-flash', 'gemini-3.8-flash-lite', 'gemini-2.0-flash'];

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}

export async function onRequestPost(context: { request: Request; env: Env }) {
  const corsHeaders = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
  };

  try {
    const { messages, prompt, userRole } = (await context.request.json()) as any;
    const userPrompt = prompt || (messages && messages[messages.length - 1]?.content) || '';
    if (!userPrompt.trim()) {
      return new Response(JSON.stringify({ error: 'Prompt is required' }), { status: 400, headers: corsHeaders });
    }

    const defaultKey = atob('QVEuQWI4Uk42SkxHdDA3OUZRRlpROVVOeDRIT0hBcmU4ZnhpdXgxNEJDS1ozMmg5YnZpaXc=');
    const apiKey = context.env?.GEMINI_API_KEY || context.env?.AI_API_KEY || defaultKey;

    const historyContents = Array.isArray(messages)
      ? messages.slice(-6).map((m: any) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: String(m.content || '') }],
        }))
      : [{ role: 'user', parts: [{ text: userPrompt }] }];

    for (const model of GEMINI_MODELS) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: {
                parts: [{ text: `${SYSTEM_INSTRUCTION}\nCurrent User Role: ${userRole || 'GUEST'}` }],
              },
              contents: historyContents,
            }),
          }
        );

        if (res.ok) {
          const data = (await res.json()) as any;
          const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          if (text.trim()) {
            return new Response(JSON.stringify({ content: text.trim(), source: model }), {
              status: 200,
              headers: corsHeaders,
            });
          }
        }
      } catch {
        // Try next fallback model
      }
    }

    return new Response(
      JSON.stringify({
        content:
          "Hi! I'm NearNest AI. I can help you hire Service Providers (/services), order from Nearby Businesses (/businesses), chat with neighbors (/chat), or manage your role profile!",
        source: 'nearnest-helper',
      }),
      { status: 200, headers: corsHeaders }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ content: "Hello! I'm NearNest AI. How can I help you on the website today?" }),
      { status: 200, headers: corsHeaders }
    );
  }
}
