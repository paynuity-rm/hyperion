import { useListRoles, useListPermissions, getListRolesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/error-state";

export default function RolesPage() {
  const qc = useQueryClient();
  const rolesQuery = useListRoles();
  const permsQuery = useListPermissions();

  if (rolesQuery.isError) {
    return <div className="p-6"><ErrorState onRetry={() => qc.invalidateQueries({ queryKey: getListRolesQueryKey() })} /></div>;
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Roles & Permissions</h1>
        <p className="text-muted-foreground">Defined roles and what each can access.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {rolesQuery.isLoading
          ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-48 w-full" />)
          : rolesQuery.data?.map((r) => (
              <Card key={r.id}>
                <CardHeader>
                  <CardTitle>{r.name}</CardTitle>
                  <p className="text-sm text-muted-foreground">{r.description}</p>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-1">
                    {r.permissions.map((p) => (
                      <Badge key={p} variant="secondary" className="text-xs font-mono">{p}</Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
      </div>

      {permsQuery.data && (
        <Card>
          <CardHeader><CardTitle>All Permissions</CardTitle></CardHeader>
          <CardContent>
            <div className="grid gap-2 md:grid-cols-2">
              {permsQuery.data.map((p) => (
                <div key={p.key} className="flex items-start gap-2 text-sm">
                  <Badge variant="outline" className="font-mono text-xs shrink-0">{p.key}</Badge>
                  <span className="text-muted-foreground">{p.description}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
