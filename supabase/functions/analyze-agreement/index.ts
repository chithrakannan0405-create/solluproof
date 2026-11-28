const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

interface AnalyzeBody {
  transcript?: string;
  language?: 'en' | 'ta';
}

const SYSTEM_PROMPT = `You extract structured details from a spoken agreement transcript (English or Tamil, India).
Return STRICT JSON only, no markdown, matching:
{"firstParty":string,"secondParty":string,"service":string,"totalAmount":string,"advance":string,"remaining":string,"startDate":string,"deadline":string,"firstPartyResponsibilities":string,"secondPartyResponsibilities":string,"conditions":string}
Rules:
- Dates as YYYY-MM-DD. Amounts as plain digits only (no currency symbols, no commas, no words).
- firstParty = person who needs the work; secondParty = person providing the service.
- NEVER invent or guess values that are not stated. If a field is not clearly stated in the transcript, output "".
- Responsibilities/conditions: only if stated, else "".`;

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }
  try {
    if (req.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    const body = (await req.json().catch(() => null)) as AnalyzeBody | null;
    const transcript = body?.transcript?.trim();
    if (!transcript || transcript.length < 5) {
      return new Response(JSON.stringify({ error: 'Transcript is required' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    const language = body?.language === 'ta' ? 'ta' : 'en';

    const geminiKey = Deno.env.get('GEMINI_API_KEY');
    if (!geminiKey) {
      return new Response(JSON.stringify({ ok: false, reason: 'AI not configured' }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const prompt = `Transcript (${language === 'ta' ? 'Tamil' : 'English'}):\n"""\n${transcript.slice(0, 6000)}\n"""`;

    const aiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
          generationConfig: { temperature: 0.1, maxOutputTokens: 1024, responseMimeType: 'application/json' },
        }),
      },
    );

    if (!aiRes.ok) {
      return new Response(JSON.stringify({ ok: false, reason: 'AI request failed' }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    const aiData = await aiRes.json();
    const text: string | undefined = aiData?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      return new Response(JSON.stringify({ ok: false, reason: 'Empty AI response' }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }

    let details: Record<string, unknown>;
    try {
      details = JSON.parse(text);
    } catch {
      const match = text.match(/\{[\s\S]*\}/);
      if (!match) {
        return new Response(JSON.stringify({ ok: false, reason: 'Unparseable AI response' }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }
      details = JSON.parse(match[0]);
    }

    return new Response(JSON.stringify({ ok: true, details }), { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : 'Unexpected error' }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});
