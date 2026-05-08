import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const {
      series_id,
      episode_number,
      series_title,
      synopsis,
      characters = [],
      genre = "drama",
      language = "ar",
      world_setting = "",
    } = body;

    const charList = characters.map((c: { name: string; role: string; description: string }) =>
      `- ${c.name} (${c.role}): ${c.description}`
    ).join("\n");

    const prompt = `You are a professional screenwriter. Write a complete episode script for a ${genre} TV series.

Series: "${series_title}"
Synopsis: ${synopsis}
World/Setting: ${world_setting}
Characters:
${charList || "- Main characters as needed"}

Write Episode ${episode_number} in ${language === "ar" ? "Arabic" : language}.

Respond ONLY with valid JSON (no markdown):
{
  "title": "episode title",
  "script": "full episode script with scenes, dialogue, and action descriptions (min 500 words)"
}`;

    let result;

    if (Deno.env.get("ANTHROPIC_API_KEY")) {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "x-api-key": Deno.env.get("ANTHROPIC_API_KEY")!,
          "anthropic-version": "2023-06-01",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          model: "claude-3-5-haiku-20241022",
          max_tokens: 4000,
          messages: [{ role: "user", content: prompt }],
        }),
      });
      const data = await response.json();
      const text = data.content?.[0]?.text || "{}";
      result = JSON.parse(text);
    } else if (Deno.env.get("OPENAI_API_KEY")) {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${Deno.env.get("OPENAI_API_KEY")}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: "You are a professional screenwriter. Respond with valid JSON only." },
            { role: "user", content: prompt },
          ],
        }),
      });
      const data = await response.json();
      result = JSON.parse(data.choices?.[0]?.message?.content || "{}");
    } else {
      // Fallback demo
      const epTitle = language === "ar"
        ? `الحلقة ${episode_number}: بداية جديدة`
        : `Episode ${episode_number}: A New Beginning`;

      result = {
        title: epTitle,
        script: language === "ar"
          ? `المشهد الأول:\n[داخلي - منزل البطل - صباحاً]\n\nيستيقظ البطل على صوت الهاتف...\n\nالبطل: (يتمتم) من يتصل في هذه الساعة؟\n\n[يرفع الهاتف]\n\nالبطل: ألو؟\n\nصوت مجهول: (على الهاتف) الوقت ينفد... عليك أن تعرف الحقيقة.\n\n[المشهد الثاني]\n[خارجي - شوارع المدينة - نهاراً]\n\nيسير البطل بين الحشود، مراقباً كل شيء من حوله...\n\nحوار داخلي: هذه المدينة تخفي أسراراً كثيرة.\n\n[نهاية الحلقة]`
          : `Scene 1:\n[INT. HERO'S HOME - MORNING]\n\nThe hero wakes up to the sound of the phone...\n\nHERO: (mumbling) Who's calling at this hour?\n\n[Picks up phone]\n\nHERO: Hello?\n\nUNKNOWN VOICE: (on phone) Time is running out... you need to know the truth.\n\n[Scene 2]\n[EXT. CITY STREETS - DAY]\n\nThe hero walks through crowds, observing everything...\n\nINNER VOICE: This city hides many secrets.\n\n[END OF EPISODE]`,
      };
    }

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
