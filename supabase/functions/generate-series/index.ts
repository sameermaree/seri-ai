import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface RequestBody {
  prompt: string;
  language?: string;
  genre?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { prompt, language = "ar", genre = "drama" }: RequestBody = await req.json();

    if (!prompt) {
      return new Response(JSON.stringify({ error: "Prompt is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const apiKey = Deno.env.get("ANTHROPIC_API_KEY") || Deno.env.get("OPENAI_API_KEY");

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
          max_tokens: 2000,
          messages: [
            {
              role: "user",
              content: `You are a professional TV series creator. Based on the following story idea, create a complete series outline.

Story idea: ${prompt}
Language: ${language}
Genre: ${genre}

Respond ONLY with a valid JSON object (no markdown, no extra text) with this exact structure:
{
  "title": "series title",
  "synopsis": "2-3 sentence synopsis",
  "world_setting": "setting description",
  "genre": "${genre}",
  "characters": [
    {"name": "character name", "role": "protagonist|antagonist|supporting", "description": "brief description", "personality": "key traits"}
  ]
}`,
            },
          ],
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
            {
              role: "system",
              content: "You are a professional TV series creator. Always respond with valid JSON only.",
            },
            {
              role: "user",
              content: `Based on this idea, create a series outline in JSON format with fields: title, synopsis, world_setting, genre, characters (array with name/role/description/personality).

Story idea: ${prompt}
Language: ${language}
Genre: ${genre}`,
            },
          ],
        }),
      });
      const data = await response.json();
      result = JSON.parse(data.choices?.[0]?.message?.content || "{}");
    } else {
      // Fallback demo response
      result = {
        title: language === "ar" ? "مسلسل جديد" : "New Series",
        synopsis: prompt.substring(0, 200),
        world_setting: language === "ar" ? "عالم معاصر" : "Contemporary world",
        genre,
        characters: [
          { name: language === "ar" ? "البطل" : "Hero", role: "protagonist", description: language === "ar" ? "الشخصية الرئيسية" : "Main character", personality: language === "ar" ? "شجاع وذكي" : "Brave and smart" },
        ],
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
