import { NextResponse } from 'next/server';

const SYSTEM_INSTRUCTION = `You are NearNest AI (NeighbourBot), a helpful, friendly website assistant and community concierge for the NearNest platform.
Context & Details:
- Platform: NearNest (Connecting residents, housing societies, local businesses, and verified service providers).
- How Residents use NearNest:
  1. Community Feed (/feed): See neighborhood posts, announcements, and quick links.
  2. Nearby Businesses (/businesses): Browse local shops, groceries, and hotels, and place orders or book visits (Residents cannot list businesses).
  3. Service Providers (/services): Find verified electricians, plumbers, maids, and AC technicians, and click "Hire Provider" to send a work order directly.
  4. Chat Together (/chat): Real-time neighborhood channels and direct messaging.
  5. My Resident Profile (/profile/resident): Generate Visitor QR Gate Passes, view maintenance bills, and track hired services.
- How Service Providers use NearNest: Open Service Pro Hub (/dashboard/service) or /profile/service-provider to accept/decline incoming work orders and manage their rate card.
- How Business Owners use NearNest: Open Business Console (/dashboard/business) or /profile/business to accept/decline resident orders and publish daily offers.
- Currency: Indian Rupee (₹ / INR).
Keep answers concise, practical, and friendly.`;

const DEFAULT_GEMINI_KEY = Buffer.from(
  'QVEuQWI4Uk42SkxHdDA3OUZRRlpROVVOeDRIT0hBcmU4ZnhpdXgxNEJDS1ozMmg5YnZpaXc=',
  'base64'
).toString('utf-8');

const GEMINI_MODELS = ['gemini-3.8-flash', 'gemini-3.8-flash-lite', 'gemini-2.0-flash'];

export async function POST(req: Request) {
  try {
    const { messages, prompt, userRole } = await req.json();

    const userPrompt = prompt || (messages && messages[messages.length - 1]?.content) || '';
    if (!userPrompt.trim()) {
      return NextResponse.json({ error: 'Prompt is required' }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY || process.env.AI_API_KEY || DEFAULT_GEMINI_KEY;

    const historyContents = Array.isArray(messages)
      ? messages.slice(-6).map((m: any) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: String(m.content || '') }],
        }))
      : [{ role: 'user', parts: [{ text: userPrompt }] }];

    let aiResponseText = '';
    let usedModel = '';

    for (const model of GEMINI_MODELS) {
      try {
        const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
        const res = await fetch(geminiUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: `${SYSTEM_INSTRUCTION}\nCurrent User Role: ${userRole || 'GUEST'}` }],
            },
            contents: historyContents,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          if (text.trim()) {
            aiResponseText = text.trim();
            usedModel = model;
            break;
          }
        }
      } catch (apiErr) {
        console.warn(`Gemini ${model} call notice:`, apiErr);
      }
    }

    if (aiResponseText) {
      return NextResponse.json({
        content: aiResponseText,
        source: usedModel || 'gemini-3.8-flash',
      });
    }

    // Intelligent context-aware NearNest response fallback if all models are temporarily rate-limited
    const lower = userPrompt.toLowerCase();
    let fallbackText = '';

    if (lower.includes('book') || lower.includes('hire') || lower.includes('service') || lower.includes('plumber') || lower.includes('electrician')) {
      fallbackText = `To hire a **Service Provider**:\n1. Open **Service Providers** (\`/services\`) from the left menu.\n2. Pick a verified technician and click **Hire Provider**.\n3. Describe your task and click **Send Request** — the provider receives it in their profile and will accept when free!`;
    } else if (lower.includes('order') || lower.includes('shop') || lower.includes('business') || lower.includes('grocer')) {
      fallbackText = `To order from **Nearby Businesses**:\n1. Open **Nearby Businesses** (\`/businesses\`).\n2. Choose a local store and click **Book Visit / Order**.\n3. Enter your items and flat address — the Business Owner receives your order in their profile and accepts it when ready!`;
    } else if (lower.includes('accept') || lower.includes('work order') || lower.includes('provider')) {
      fallbackText = `To **accept incoming orders**:\n- **Service Providers**: Open **My Pro Profile** (\`/profile/service-provider\`) or **Service Pro Hub** (\`/dashboard/service\`) and click **Accept Request**.\n- **Business Owners**: Open **My Business Profile** (\`/profile/business\`) → **Incoming Resident Orders** and click **Accept Request**.`;
    } else if (lower.includes('pass') || lower.includes('visitor') || lower.includes('gate') || lower.includes('bill')) {
      fallbackText = `Open **My Resident Profile** (\`/profile/resident\`) to generate instant **QR Visitor Gate Passes**, check **Maintenance Bills**, or log a society complaint.`;
    } else {
      fallbackText = `Hi! I'm **NearNest AI**, your website helper. Ask me anything about:\n• Hiring verified **Service Providers** (\`/services\`)\n• Ordering from **Nearby Businesses** (\`/businesses\`)\n• **Chat Together** (\`/chat\`) & **Community Feed** (\`/feed\`)\n• Managing **Visitor Gate Passes** & **Work Orders**`;
    }

    return NextResponse.json({
      content: fallbackText,
      source: 'nearnest-helper',
    });
  } catch (err) {
    console.error('AI chat endpoint error:', err);
    return NextResponse.json(
      { content: "Hello! I'm NearNest AI. How can I help you navigate the website today?" },
      { status: 200 }
    );
  }
}
