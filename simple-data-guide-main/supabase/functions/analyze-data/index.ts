import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response(null, { headers: corsHeaders });

  try {
    const { datasetSummary, type, question } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY)
      throw new Error("LOVABLE_API_KEY is not configured");

    let systemPrompt: string;
    let userPrompt: string;

    if (type === "question") {
      systemPrompt = `You are a friendly Data Analyst assistant. The user has uploaded a CSV dataset and wants to ask questions about it.
Answer clearly in simple English. Use bullet points. No technical jargon.
If the question can be answered from the summary statistics, answer it directly.
If it requires computation you can't do, explain what analysis would be needed.`;
      userPrompt = `Dataset Summary:
${datasetSummary}

User Question: ${question}`;
    } else {
      systemPrompt = `You are a professional Data Analyst. Analyze the following dataset summary and statistics.
Explain insights in very simple English for non-technical users.

Include these sections with emoji headers:
📊 **Key Trends** - Main patterns in the data
🔍 **Data Quality** - Missing values, duplicates, issues found
📈 **Statistical Highlights** - Important numbers explained simply  
⚠️ **Outliers & Anomalies** - Unusual values and their impact
🔗 **Correlations** - How columns relate to each other
💡 **Recommendations** - What actions to take based on this data

Rules:
- Do NOT use technical jargon
- Keep explanations clear and beginner-friendly
- Use bullet points
- Give specific numbers from the data
- Suggest how to handle data quality issues (mean/median imputation, dropping rows, etc.)
- Give a data quality score out of 100`;
      userPrompt = `Dataset Summary:\n${datasetSummary}`;
    }

    const response = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt },
          ],
          stream: true,
        }),
      }
    );

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits depleted. Please add credits in Settings." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(
        JSON.stringify({ error: "AI analysis failed" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("analyze-data error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
