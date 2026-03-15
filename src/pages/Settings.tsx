import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useAISettings } from "@/hooks/useAISettings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Key, Cpu, BarChart3, Check, X, Loader2, Trash2, Download, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface SettingsProps {
  onBack: () => void;
}

const Settings = ({ onBack }: SettingsProps) => {
  const { user } = useAuth();
  const {
    providers, userKeys, userModels, usageLogs, loading,
    saveApiKey, removeApiKey, saveModel, getModelsForProvider,
    getActiveProvider, getActiveModel, getTotalTokensUsed,
  } = useAISettings();

  const [selectedProviderId, setSelectedProviderId] = useState<string>("");
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [validating, setValidating] = useState(false);

  const activeProvider = getActiveProvider();

  const handleSaveKey = async () => {
    if (!selectedProviderId || !apiKeyInput.trim()) {
      toast.error("Please select a provider and enter an API key");
      return;
    }
    setSaving(true);
    setValidating(true);
    try {
      await saveApiKey(selectedProviderId, apiKeyInput.trim());
      toast.success("API key validated and saved!");
      setApiKeyInput("");
    } catch (err: any) {
      toast.error(err.message || "Failed to save API key");
    } finally {
      setSaving(false);
      setValidating(false);
    }
  };

  const handleRemoveKey = async (providerId: string) => {
    try {
      await removeApiKey(providerId);
      toast.success("API key removed");
    } catch {
      toast.error("Failed to remove key");
    }
  };

  const handleModelChange = async (providerId: string, model: string) => {
    try {
      await saveModel(providerId, model);
      toast.success("Default model updated");
    } catch {
      toast.error("Failed to update model");
    }
  };

  const handleExport = () => {
    const exportData = {
      provider: activeProvider?.name,
      model: activeProvider ? getActiveModel(activeProvider.id) : null,
      total_tokens_used: getTotalTokensUsed(),
      recent_usage: usageLogs.slice(0, 20).map(l => ({
        model: l.model,
        tokens: l.tokens_used,
        type: l.request_type,
        date: l.created_at,
      })),
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ai-settings-export.json";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Settings exported (API keys excluded)");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b bg-card/80 backdrop-blur-md">
        <div className="flex h-16 items-center gap-4 px-4 md:px-6">
          <Button variant="ghost" size="icon" onClick={onBack}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-lg font-semibold font-display">AI Settings</h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-4 md:p-6 space-y-6">
        <Tabs defaultValue="provider" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="provider" className="gap-1.5">
              <Key className="h-3.5 w-3.5" />
              Provider & Keys
            </TabsTrigger>
            <TabsTrigger value="model" className="gap-1.5">
              <Cpu className="h-3.5 w-3.5" />
              Models
            </TabsTrigger>
            <TabsTrigger value="usage" className="gap-1.5">
              <BarChart3 className="h-3.5 w-3.5" />
              Usage
            </TabsTrigger>
          </TabsList>

          {/* PROVIDER & KEYS TAB */}
          <TabsContent value="provider" className="space-y-4 mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Active Provider</CardTitle>
                <CardDescription>
                  {activeProvider ? (
                    <span className="flex items-center gap-2">
                      <Check className="h-4 w-4 text-green-500" />
                      {activeProvider.name}
                      {userKeys.find(k => k.provider_id === activeProvider.id && k.is_active)
                        ? " (your key)"
                        : " (system default)"}
                    </span>
                  ) : "No provider configured"}
                </CardDescription>
              </CardHeader>
            </Card>

            {/* Saved Keys */}
            {userKeys.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Saved API Keys</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {userKeys.map(key => {
                    const prov = providers.find(p => p.id === key.provider_id);
                    return (
                      <div key={key.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary">
                        <div>
                          <p className="text-sm font-medium">{prov?.name}</p>
                          <p className="text-xs text-muted-foreground font-mono">
                            ••••••••{key.api_key_encrypted.slice(-4)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={key.is_active ? "default" : "secondary"}>
                            {key.is_active ? "Active" : "Inactive"}
                          </Badge>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => handleRemoveKey(key.provider_id)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            )}

            {/* Add New Key */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Add API Key</CardTitle>
                <CardDescription>
                  Your key is validated before saving. It's stored securely and never exposed to the frontend.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>AI Provider</Label>
                  <Select value={selectedProviderId} onValueChange={setSelectedProviderId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select provider" />
                    </SelectTrigger>
                    <SelectContent>
                      {providers.map(p => (
                        <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>API Key</Label>
                  <div className="relative">
                    <Input
                      type={showKey ? "text" : "password"}
                      value={apiKeyInput}
                      onChange={e => setApiKeyInput(e.target.value)}
                      placeholder="Enter your API key"
                      className="pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="absolute right-0 top-0 h-full w-10"
                      onClick={() => setShowKey(!showKey)}
                    >
                      {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>

                <Button onClick={handleSaveKey} disabled={saving || !selectedProviderId || !apiKeyInput.trim()} className="w-full">
                  {validating ? (
                    <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Validating & Saving...</>
                  ) : (
                    "Save API Key"
                  )}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* MODELS TAB */}
          <TabsContent value="model" className="space-y-4 mt-4">
            {providers.map(provider => {
              const models = getModelsForProvider(provider.provider_key);
              const currentModel = getActiveModel(provider.id);
              const hasKey = userKeys.some(k => k.provider_id === provider.id && k.is_active);

              return (
                <Card key={provider.id} className={cn(!hasKey && "opacity-60")}>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      {provider.name}
                      {hasKey && <Badge variant="outline" className="text-xs">Key Added</Badge>}
                    </CardTitle>
                    <CardDescription>
                      {hasKey ? "Select your preferred model" : "Add an API key first to configure models"}
                    </CardDescription>
                  </CardHeader>
                  {hasKey && (
                    <CardContent>
                      <Select value={currentModel} onValueChange={(v) => handleModelChange(provider.id, v)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {models.map(m => (
                            <SelectItem key={m} value={m}>{m}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </CardContent>
                  )}
                </Card>
              );
            })}
          </TabsContent>

          {/* USAGE TAB */}
          <TabsContent value="usage" className="space-y-4 mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Token Usage Summary</CardTitle>
                <CardDescription>
                  Total tokens used: <span className="font-semibold text-foreground">{getTotalTokensUsed().toLocaleString()}</span>
                </CardDescription>
              </CardHeader>
              <CardContent>
                {usageLogs.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">No usage recorded yet</p>
                ) : (
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {usageLogs.map(log => (
                      <div key={log.id} className="flex items-center justify-between text-sm p-2 rounded bg-secondary">
                        <div>
                          <span className="font-mono text-xs">{log.model}</span>
                          <span className="text-muted-foreground ml-2">• {log.request_type}</span>
                        </div>
                        <div className="text-right">
                          <span className="font-medium">{log.tokens_used.toLocaleString()} tokens</span>
                          <p className="text-xs text-muted-foreground">
                            {new Date(log.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Button variant="outline" className="w-full gap-2" onClick={handleExport}>
              <Download className="h-4 w-4" />
              Export Settings (excludes API keys)
            </Button>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Settings;
