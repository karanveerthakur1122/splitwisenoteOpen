import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPT = `You are an expense parser. Analyze the given text and extract all financial transactions.

Rules:
- Look for patterns like "Person A to Person B: amount item + amount item"
- Also handle "Person A: amount item + amount item" (person paid for group)
- Also handle "Person A paid X for Person B", "Person A owes Person B X", etc.
- Extract payer, receiver, individual items with amounts, and total
- If only one person is mentioned per line (e.g. "Karan: 15 peanut + 50 chai"), treat them as the payer with receiver as "Group"
- Be flexible with formatting - users write casually
- Currency is assumed to be ₹ (INR) unless specified

Return ONLY valid JSON in this exact format, no markdown or extra text:
{"transactions": [{"payer": "string", "receiver": "string", "items": [{"name": "string", "amount": number}], "total": number}]}`;

interface ResolvedConfig {
  providerKey: string;
  apiKey: string;
  model: string;
  providerId: string;
  source: "user" | "system";
}

async function resolveAIConfig(userId: string, supabaseAdmin: any): Promise<ResolvedConfig> {
  // 1. Try user's active key - use separate queries to avoid join issues
  const { data: userKeys, error: keyErr } = await supabaseAdmin
    .from("ai_user_keys")
    .select("id, user_id, provider_id, api_key_encrypted, is_active")
    .eq("user_id", userId)
    .eq("is_active", true);

  console.log("User keys found:", userKeys?.length, "error:", keyErr?.message);

  if (userKeys && userKeys.length > 0) {
    const key = userKeys[0];

    // Fetch provider separately
    const { data: provider } = await supabaseAdmin
      .from("ai_providers")
      .select("id, name, provider_key, base_url")
      .eq("id", key.provider_id)
      .single();

    console.log("Provider resolved:", provider?.provider_key, "key ends with:", key.api_key_encrypted?.slice(-4));

    if (provider) {
      // Get user's preferred model
      const { data: userModel } = await supabaseAdmin
        .from("ai_user_models")
        .select("model_name")
        .eq("user_id", userId)
        .eq("provider_id", provider.id)
        .maybeSingle();

      const defaultModel = provider.provider_key === "gemini" ? "gemini-2.0-flash" : "gpt-4o-mini";

      return {
        providerKey: provider.provider_key,
        apiKey: key.api_key_encrypted,
        model: userModel?.model_name || defaultModel,
        providerId: provider.id,
        source: "user",
      };
    }
  }

  // 2. Fall back to system default
  const systemKey = Deno.env.get("GEMINI_API_KEY");
  if (systemKey) {
    const { data: defaultProvider } = await supabaseAdmin
      .from("ai_providers")
      .select("id")
      .eq("provider_key", "gemini")
      .single();

    return {
      providerKey: "gemini",
      apiKey: systemKey,
      model: "gemini-2.0-flash",
      providerId: defaultProvider?.id || "",
      source: "system",
    };
  }

  throw new Error("AI_INVALID_KEY");
}

async function callGemini(apiKey: string, model: string, noteContent: string): Promise<Response> {
  return await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          { role: "user", parts: [{ text: `${SYSTEM_PROMPT}\n\nParse this note for expense transactions:\n\n${noteContent}` }] },
        ],
        generationConfig: { responseMimeType: "application/json" },
      }),
    }
  );
}

async function callOpenAI(apiKey: string, model: string, noteContent: string): Promise<Response> {
  return await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: `Parse this note for expense transactions:\n\n${noteContent}` },
      ],
      response_format: { type: "json_object" },
    }),
  });
}

async function callWithRetry(
  fn: () => Promise<Response>,
  maxRetries: number = 3,
  initialDelay: number = 2000
): Promise<Response> {
  let lastResponse: Response | null = null;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const response = await fn();

    if (response.ok) return response;

    // Only retry on 429 (rate limit)
    if (response.status !== 429) return response;

    lastResponse = response;

    // Check if Gemini tells us how long to wait
    const body = await response.text();
    let retryDelay = initialDelay * Math.pow(2, attempt);
    
    try {
      const errData = JSON.parse(body);
      const retryInfo = errData?.error?.details?.find((d: any) => d["@type"]?.includes("RetryInfo"));
      if (retryInfo?.retryDelay) {
        const seconds = parseInt(retryInfo.retryDelay);
        if (!isNaN(seconds) && seconds > 0 && seconds <= 30) {
          retryDelay = (seconds + 1) * 1000;
        }
      }
    } catch {}

    console.log(`Rate limited (attempt ${attempt + 1}/${maxRetries}), retrying in ${retryDelay}ms`);
    
    if (attempt < maxRetries - 1) {
      await new Promise(resolve => setTimeout(resolve, retryDelay));
    }
  }

  // Return a synthetic 429 response if all retries failed
  return new Response(
    JSON.stringify({ error: "Rate limit exceeded after retries" }),
    { status: 429, headers: { "Content-Type": "application/json" } }
  );
}

function mapErrorCode(status: number): string {
  if (status === 429) return "AI_RATE_LIMIT";
  if (status === 402 || status === 403) return "AI_QUOTA_EXCEEDED";
  if (status === 400 || status === 401) return "AI_INVALID_KEY";
  return "AI_PROVIDER_DOWN";
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { noteContent } = await req.json();

    const authHeader = req.headers.get("Authorization");
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAnon = Deno.env.get("SUPABASE_ANON_KEY")!;

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Verify user
    let userId: string | null = null;
    if (authHeader) {
      const userClient = createClient(supabaseUrl, supabaseAnon, {
        global: { headers: { Authorization: authHeader } },
      });
      const { data } = await userClient.auth.getUser();
      userId = data.user?.id || null;
    }

    if (!userId) {
      return new Response(JSON.stringify({ error: "Unauthorized", errorCode: "AI_INVALID_KEY" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Resolve AI config
    let config: ResolvedConfig;
    try {
      config = await resolveAIConfig(userId, supabaseAdmin);
    } catch {
      return new Response(JSON.stringify({
        error: "No AI API key configured. Please add one in Settings → AI Settings.",
        errorCode: "AI_INVALID_KEY",
      }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    console.log(`Using ${config.source} key for provider ${config.providerKey}, model ${config.model}`);

    // Call with retry
    const callFn = config.providerKey === "openai"
      ? () => callOpenAI(config.apiKey, config.model, noteContent)
      : () => callGemini(config.apiKey, config.model, noteContent);

    let response = await callWithRetry(callFn, 3, 3000);

    // If user key failed after retries, try system fallback with DIFFERENT key
    if (!response.ok && config.source === "user") {
      const systemKey = Deno.env.get("GEMINI_API_KEY");
      if (systemKey && systemKey !== config.apiKey) {
        console.log("User key failed, trying system fallback (different key)");
        response = await callWithRetry(() => callGemini(systemKey, "gemini-2.0-flash", noteContent), 2, 3000);
      }
    }

    if (!response.ok) {
      const errorCode = mapErrorCode(response.status);
      const errorText = await response.text();
      console.error(`AI error (${config.providerKey}):`, response.status, errorText);

      return new Response(JSON.stringify({
        error: errorCode === "AI_QUOTA_EXCEEDED"
          ? "AI quota exhausted. Add a new key in Settings → AI Settings."
          : errorCode === "AI_RATE_LIMIT"
          ? "Rate limit exceeded. Please wait a minute and try again."
          : errorCode === "AI_INVALID_KEY"
          ? "Invalid API key. Update it in Settings → AI Settings."
          : "AI provider is currently unavailable.",
        errorCode,
      }), {
        status: response.status, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Parse response
    const data = await response.json();
    let parsed: any;
    let tokensUsed = 0;

    if (config.providerKey === "gemini") {
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) {
        return new Response(JSON.stringify({ error: "No transactions found", transactions: [] }), {
          status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      parsed = JSON.parse(text);
      tokensUsed = data.usageMetadata?.totalTokenCount || 0;
    } else {
      const content = data.choices?.[0]?.message?.content;
      if (!content) {
        return new Response(JSON.stringify({ error: "No transactions found", transactions: [] }), {
          status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      parsed = JSON.parse(content);
      tokensUsed = data.usage?.total_tokens || 0;
    }

    // Log usage
    if (config.providerId) {
      await supabaseAdmin.from("ai_usage_logs").insert({
        user_id: userId,
        provider_id: config.providerId,
        model: config.model,
        tokens_used: tokensUsed,
        request_type: "expense_parse",
      });
    }

    return new Response(JSON.stringify(parsed), {
      status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("parse-expenses error:", e);
    return new Response(JSON.stringify({
      error: e instanceof Error ? e.message : "Unknown error",
      errorCode: "AI_PROVIDER_DOWN",
    }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
