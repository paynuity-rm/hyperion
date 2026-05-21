import { useState, useEffect } from "react";
import {
  useGetSupabaseSettings,
  useUpdateSupabaseSettings,
  useTestSupabaseConnection,
  getGetSupabaseSettingsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/error-state";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle2, XCircle } from "lucide-react";

export default function SettingsPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const settingsQuery = useGetSupabaseSettings();
  const updateMutation = useUpdateSupabaseSettings();
  const testMutation = useTestSupabaseConnection();

  const [url, setUrl] = useState("");
  const [anonKey, setAnonKey] = useState("");
  const [serviceKey, setServiceKey] = useState("");
  const [schema, setSchema] = useState("");

  useEffect(() => {
    if (settingsQuery.data) {
      setUrl(settingsQuery.data.url ?? "");
      setAnonKey(settingsQuery.data.anonKey ?? "");
      setSchema(settingsQuery.data.schema ?? "");
    }
  }, [settingsQuery.data]);

  if (settingsQuery.isError) {
    return (
      <div className="p-6">
        <ErrorState onRetry={() => qc.invalidateQueries({ queryKey: getGetSupabaseSettingsQueryKey() })} />
      </div>
    );
  }

  const handleSave = () => {
    const data: any = {};
    if (url) data.url = url;
    if (anonKey) data.anonKey = anonKey;
    if (serviceKey) data.serviceKey = serviceKey;
    if (schema) data.schema = schema;
    updateMutation.mutate(
      { data },
      {
        onSuccess: () => {
          toast({ title: "Settings saved" });
          setServiceKey("");
          qc.invalidateQueries({ queryKey: getGetSupabaseSettingsQueryKey() });
        },
        onError: () => toast({ title: "Failed to save settings", variant: "destructive" }),
      },
    );
  };

  const handleTest = () => {
    testMutation.mutate(undefined as any, {
      onSuccess: (r) => {
        toast({
          title: r.ok ? "Connection OK" : "Connection failed",
          description: r.message,
          variant: r.ok ? "default" : "destructive",
        });
      },
      onError: () => toast({ title: "Connection test failed", variant: "destructive" }),
    });
  };

  return (
    <div className="p-6 max-w-3xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">Configure your Supabase data source.</p>
      </div>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Supabase Connection</CardTitle>
            <CardDescription>Connect to your Supabase project to load merchant data.</CardDescription>
          </div>
          {settingsQuery.isLoading ? (
            <Skeleton className="h-6 w-20" />
          ) : settingsQuery.data?.connected ? (
            <Badge variant="default" className="gap-1">
              <CheckCircle2 className="w-3 h-3" /> Connected
            </Badge>
          ) : (
            <Badge variant="secondary" className="gap-1">
              <XCircle className="w-3 h-3" /> Not connected
            </Badge>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="url">Project URL</Label>
            <Input id="url" placeholder="https://xxxxx.supabase.co" value={url} onChange={(e) => setUrl(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="anonKey">Anon (public) Key</Label>
            <Input id="anonKey" type="password" value={anonKey} onChange={(e) => setAnonKey(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="serviceKey">
              Service Role Key {settingsQuery.data?.hasServiceKey && <span className="text-xs text-muted-foreground">(set — leave blank to keep)</span>}
            </Label>
            <Input id="serviceKey" type="password" value={serviceKey} onChange={(e) => setServiceKey(e.target.value)} placeholder={settingsQuery.data?.hasServiceKey ? "•••••••••••" : ""} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="schema">Schema (optional)</Label>
            <Input id="schema" placeholder="public" value={schema} onChange={(e) => setSchema(e.target.value)} />
          </div>
          <div className="flex gap-2 pt-2">
            <Button onClick={handleSave} disabled={updateMutation.isPending}>
              {updateMutation.isPending ? "Saving…" : "Save"}
            </Button>
            <Button variant="outline" onClick={handleTest} disabled={testMutation.isPending}>
              {testMutation.isPending ? "Testing…" : "Test connection"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
