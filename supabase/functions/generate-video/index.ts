import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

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
    const { episode_id, series_id } = await req.json();

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: episode } = await supabase
      .from("episodes")
      .select("*, series!inner(title, style, genre)")
      .eq("id", episode_id)
      .maybeSingle();

    if (!episode) {
      return new Response(JSON.stringify({ error: "Episode not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const runwayKey = Deno.env.get("RUNWAY_API_KEY");
    const klingKey = Deno.env.get("KLING_API_KEY");

    let videoUrl = "";
    let thumbnailUrl = "";

    if (runwayKey) {
      // Runway ML Gen-3 Alpha
      const prompt = `${episode.series?.style || "cinematic"} style, ${episode.series?.genre || "drama"} TV series episode, professional production quality`;

      const response = await fetch("https://api.runwayml.com/v1/image_to_video", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${runwayKey}`,
          "Content-Type": "application/json",
          "X-Runway-Version": "2024-11-06",
        },
        body: JSON.stringify({
          model: "gen3a_turbo",
          promptText: prompt,
          duration: 10,
          ratio: "1280:768",
        }),
      });

      if (response.ok) {
        const data = await response.json();
        videoUrl = data.output?.[0] || "";
      }
    } else if (klingKey) {
      // Kling AI
      const response = await fetch("https://api.klingai.com/v1/videos/text2video", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${klingKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model_name: "kling-v1",
          prompt: `${episode.series?.style} style ${episode.series?.genre} series: ${episode.title}`,
          duration: "5",
          aspect_ratio: "16:9",
        }),
      });

      if (response.ok) {
        const data = await response.json();
        videoUrl = data.data?.works?.[0]?.video?.url || "";
      }
    } else {
      // Demo: use a sample video placeholder
      videoUrl = "";
      thumbnailUrl = `https://images.pexels.com/photos/7991579/pexels-photo-7991579.jpeg?w=640`;
    }

    // Update episode with video URL
    await supabase.from("episodes").update({
      video_url: videoUrl,
      thumbnail_url: thumbnailUrl,
      status: videoUrl ? "done" : "failed",
    }).eq("id", episode_id);

    return new Response(
      JSON.stringify({ video_url: videoUrl, thumbnail_url: thumbnailUrl }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
