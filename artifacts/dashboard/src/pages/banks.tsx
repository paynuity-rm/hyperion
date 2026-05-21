import { useListBanks, getListBanksQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ErrorState } from "@/components/error-state";
import { formatCurrency, formatCompact } from "@/components/chart-utils";

export default function BanksPage() {
  const qc = useQueryClient();
  const banksQuery = useListBanks();

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Banks</h1>
        <p className="text-muted-foreground">Sponsor banks in your portfolio.</p>
      </div>
      <Card>
        <CardHeader><CardTitle>All Banks</CardTitle></CardHeader>
        <CardContent>
          {banksQuery.isError ? (
            <ErrorState onRetry={() => qc.invalidateQueries({ queryKey: getListBanksQueryKey() })} />
          ) : banksQuery.isLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Bank</TableHead>
                  <TableHead>BIN</TableHead>
                  <TableHead className="text-right">Merchants</TableHead>
                  <TableHead className="text-right">Volume</TableHead>
                  <TableHead className="text-right">Net Residual</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {banksQuery.data?.map((b: any) => (
                  <TableRow key={b.bankName}>
                    <TableCell className="font-medium">{b.bankName}</TableCell>
                    <TableCell className="font-mono text-xs">{b.bin}</TableCell>
                    <TableCell className="text-right">{formatCompact(b.nMerchants ?? b.merchants ?? 0)}</TableCell>
                    <TableCell className="text-right">{formatCurrency(b.volume ?? b.totalVolume ?? 0)}</TableCell>
                    <TableCell className="text-right">{formatCurrency(b.residual ?? b.netResidual ?? 0)}</TableCell>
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
