import { useListAssociations, getListAssociationsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ErrorState } from "@/components/error-state";
import { formatCurrency, formatCompact } from "@/components/chart-utils";

export default function AssociationsPage() {
  const qc = useQueryClient();
  const q = useListAssociations();

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Associations</h1>
        <p className="text-muted-foreground">Merchant associations grouped under banks.</p>
      </div>
      <Card>
        <CardHeader><CardTitle>All Associations</CardTitle></CardHeader>
        <CardContent>
          {q.isError ? (
            <ErrorState onRetry={() => qc.invalidateQueries({ queryKey: getListAssociationsQueryKey() })} />
          ) : q.isLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Association</TableHead>
                  <TableHead>Bank</TableHead>
                  <TableHead>BIN</TableHead>
                  <TableHead className="text-right">Merchants</TableHead>
                  <TableHead className="text-right">Volume</TableHead>
                  <TableHead className="text-right">Net Residual</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {q.data?.map((a: any) => (
                  <TableRow key={a.associationId}>
                    <TableCell className="font-mono text-xs">{a.associationId}</TableCell>
                    <TableCell>{a.bank}</TableCell>
                    <TableCell className="font-mono text-xs">{a.bin}</TableCell>
                    <TableCell className="text-right">{formatCompact(a.merchantCount ?? 0)}</TableCell>
                    <TableCell className="text-right">{(a.volume ?? a.totalVolume) != null ? formatCurrency(a.volume ?? a.totalVolume) : "—"}</TableCell>
                    <TableCell className="text-right">{(a.residual ?? a.netResidual) != null ? formatCurrency(a.residual ?? a.netResidual) : "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
