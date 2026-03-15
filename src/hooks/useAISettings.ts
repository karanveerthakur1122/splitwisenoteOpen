import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

export interface AIProvider {
  id: string;
  name: string;
  provider_key: string;
  base_url: string;
  is_default: boolean;
}

export interface AIUserKey {
  id: string;
  user_id: string;
  provider_id: string;
  api_key_encrypted: string;
  is_active: boolean;
  created_at: string;
}

export interface AIUserModel {
  id: string;
  user_id: string;
  provider_id: string;
  model_name: string;
  is_default: boolean;
}

export interface AIUsageLog {
  id: string;
  user_id: string;
  provider_id: string;
  model: string;
  tokens_used: number;
  request_type: string;
  created_at: string;
}

const GEMINI_MODELS = [
  "gemini-2.0-flash",
  "gemini-1.5-flash",
  "gemini-1.5-pro",
];

const OPENAI_MODELS = [
  "gpt-4o-mini",
  "gpt-4o",
  "gpt-3.5-turbo",
];

export function useAISettings() {
  const { user } = useAuth();
  const [providers, setProviders] = useState<AIProvider[]>([]);
  const [userKeys, setUserKeys] = useState<AIUserKey[]>([]);
  const [userModels, setUserModels] = useState<AIUserModel[]>([]);
  const [usageLogs, setUsageLogs] = useState<AIUsageLog[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    const [provRes, keyRes, modelRes, logRes] = await Promise.all([
      supabase.from("ai_providers").select("*").order("is_default", { ascending: false }),
      supabase.from("ai_user_keys").select("*").eq("user_id", user.id),
      supabase.from("ai_user_models").select("*").eq("user_id", user.id),
      supabase.from("ai_usage_logs").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(50),
    ]);

    if (provRes.data) setProviders(provRes.data as AIProvider[]);
    if (keyRes.data) setUserKeys(keyRes.data as AIUserKey[]);
    if (modelRes.data) setUserModels(modelRes.data as AIUserModel[]);
    if (logRes.data) setUsageLogs(logRes.data as AIUsageLog[]);
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const saveApiKey = async (providerId: string, apiKey: string) => {
    if (!user) throw new Error("Not authenticated");

    // Validate key by testing it
    const provider = providers.find(p => p.id === providerId);
    if (!provider) throw new Error("Provider not found");

    const valid = await validateApiKey(provider.provider_key, apiKey);
    if (!valid) throw new Error("Invalid API key. Please check and try again.");

    const { error } = await supabase.from("ai_user_keys").upsert({
      user_id: user.id,
      provider_id: providerId,
      api_key_encrypted: apiKey, // In production, encrypt server-side
      is_active: true,
    }, { onConflict: "user_id,provider_id" });

    if (error) throw error;
    await fetchAll();
  };

  const removeApiKey = async (providerId: string) => {
    if (!user) return;
    await supabase.from("ai_user_keys").delete().eq("user_id", user.id).eq("provider_id", providerId);
    await fetchAll();
  };

  const saveModel = async (providerId: string, modelName: string) => {
    if (!user) throw new Error("Not authenticated");

    const { error } = await supabase.from("ai_user_models").upsert({
      user_id: user.id,
      provider_id: providerId,
      model_name: modelName,
      is_default: true,
    }, { onConflict: "user_id,provider_id" });

    if (error) throw error;
    await fetchAll();
  };

  const getModelsForProvider = (providerKey: string): string[] => {
    if (providerKey === "gemini") return GEMINI_MODELS;
    if (providerKey === "openai") return OPENAI_MODELS;
    return [];
  };

  const getActiveProvider = (): AIProvider | undefined => {
    // Find provider where user has an active key, else default
    const keyedProviderIds = userKeys.filter(k => k.is_active).map(k => k.provider_id);
    const activeProvider = providers.find(p => keyedProviderIds.includes(p.id));
    return activeProvider || providers.find(p => p.is_default);
  };

  const getActiveModel = (providerId: string): string | undefined => {
    const userModel = userModels.find(m => m.provider_id === providerId);
    if (userModel) return userModel.model_name;
    const provider = providers.find(p => p.id === providerId);
    if (provider?.provider_key === "gemini") return "gemini-2.0-flash";
    if (provider?.provider_key === "openai") return "gpt-4o-mini";
    return undefined;
  };

  const getTotalTokensUsed = (): number => {
    return usageLogs.reduce((sum, log) => sum + log.tokens_used, 0);
  };

  return {
    providers,
    userKeys,
    userModels,
    usageLogs,
    loading,
    saveApiKey,
    removeApiKey,
    saveModel,
    getModelsForProvider,
    getActiveProvider,
    getActiveModel,
    getTotalTokensUsed,
    refetch: fetchAll,
  };
}

async function validateApiKey(providerKey: string, apiKey: string): Promise<boolean> {
  try {
    if (providerKey === "gemini") {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`
      );
      return res.ok;
    }
    if (providerKey === "openai") {
      const res = await fetch("https://api.openai.com/v1/models", {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      return res.ok;
    }
    return false;
  } catch {
    return false;
  }
}
