import { useParams, Link } from "wouter";
import {
  useGetMerchant,
  useGetMerchantTransactions,
  getGetMerchantQueryKey,
  getGetMerchantTransactionsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ErrorState } from "@/components/error-state";
import { KPICard } from "@/components/kpi-card";
import { formatCurrency } from "@/components/chart-utils";
import { ArrowLeft } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ResponsiveContainer, ComposedChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, Bar, Line } from "recharts";
import { CustomTooltip, CustomLegend, CHART_COLORS, formatCompact } from "@/components/chart-utils";

export default function MerchantDetailPage() {
  const params = useParams<{ merchantKey: string }>();
  const merchantKey = params.merchantKey;
  const qc = useQueryClient();
  const detailQuery = useGetMerchant(merchantKey);
  const txQuery = useGetMerchantTransactions(merchantKey);

  if (detailQuery.isError) {
    return <div className="p-6"><ErrorState onRetry={() => qc.invalidateQueries({ queryKey: getGetMerchantQueryKey(merchantKey) })} /></div>;
  }

  const merchant = detailQuery.data?.merchant;
  const monthly = detailQuery.data?.monthly ?? [];

  return (
    <div className="p-6 space-y-6">
      <Link href="/merchants" className="text-sm text-muted-foreground hover:underline inline-flex items-center gap-1">
        <ArrowLeft className="w-4 h-4" /> Back to merchants
      </Link>
      {detailQuery.isLoading || !merchant ? (
        <Skeleton className="h-12 w-96" />
      ) : (
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{merchant.dba}</h1>
          <div className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 mt-1 text-sm">
            <span>MID: <span className="font-mono">{merchant.merchantId}</span></span>
            <span>Bank: {merchant.bank}</span>
            <span>Processor: {merchant.processor}</span>
            <span>{merchant.city ?? ""}{merchant.state ? `, ${merchant.state}` : ""}</span>
            <Badge variant={merchant.status === "open" ? "default" : "secondary"}>{merchant.status}</Badge>
          </div>
        </div>
      )}

      {merchant && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard title="Lifetime Volume" value={merchant.lifetimeVolume ?? undefined} format="currency" />
          <KPICard title="Lifetime Residual" value={merchant.lifetimeResidual ?? undefined} format="currency" />
          <KPICard title="First Period" value={undefined} format="number" />
          <KPICard title="Last Period" value={undefined} format="number" />
        </div>
      )}

      <Tabs defaultValue="trends">
        <TabsList>
          <TabsTrigger value="trends">Monthly Trends</TabsTrigger>
          <TabsTrigger value="rows">Monthly Detail</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
        </TabsList>

        <TabsContent value="trends">
          <Card>
            <CardHeader><CardTitle>Volume & Residual</CardTitle></CardHeader>
            <CardContent>
              {detailQuery.isLoading ? (
                <Skeleton className="h-64 w-full" />
              ) : (
                <ResponsiveContainer width="100%" height={320} debounce={0}>
                  <ComposedChart data={monthly}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="period" tickLine={false} axisLine={false} />
                    <YAxis yAxisId="left" tickFormatter={formatCompact} tickLine={false} axisLine={false} />
                    <YAxis yAxisId="right" orientation="right" tickFormatter={formatCompact} tickLine={false} axisLine={false} />
                    <Tooltip content={<CustomTooltip />} isAnimationActive={false} cursor={{ fill: "rgba(0,0,0,0.05)" }} />
                    <Legend content={<CustomLegend />} />
                    <Bar yAxisId="left" dataKey="volume" name="Volume" fill={CHART_COLORS.blue} fillOpacity={0.8} isAnimationActive={false} radius={[2, 2, 0, 0]} />
                    <Line yAxisId="right" type="monotone" dataKey="netResidual" name="Net Residual" stroke={CHART_COLORS.purple} strokeWidth={2} dot={false} isAnimationActive={false} />
                  </ComposedChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="rows">
          <Card>
            <CardHeader><CardTitle>Monthly Performance</CardTitle></CardHeader>
            <CardContent>
              {detailQuery.isLoading ? (
                <Skeleton className="h-64 w-full" />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Period</TableHead>
                      <TableHead className="text-right">Volume</TableHead>
                      <TableHead className="text-right">Trans</TableHead>
                      <TableHead className="text-right">Income</TableHead>
                      <TableHead className="text-right">Net Residual</TableHead>
                      <TableHead>Projected</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {monthly.map((row) => (
                      <TableRow key={row.period}>
                        <TableCell className="font-medium">{row.period}</TableCell>
                        <TableCell className="text-right">{row.volume != null ? formatCurrency(row.volume) : "—"}</TableCell>
                        <TableCell className="text-right">{row.transactions ?? "—"}</TableCell>
                        <TableCell className="text-right">{row.income != null ? formatCurrency(row.income) : "—"}</TableCell>
                        <TableCell className="text-right">{row.netResidual != null ? formatCurrency(row.netResidual) : "—"}</TableCell>
                        <TableCell>{row.isProjected ? <Badge variant="outline">est.</Badge> : null}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="transactions">
          <Card>
            <CardContent className="pt-6">
              {txQuery.isError ? (
                <ErrorState onRetry={() => qc.invalidateQueries({ queryKey: getGetMerchantTransactionsQueryKey(merchantKey) })} />
              ) : txQuery.isLoading ? (
                <Skeleton className="h-32 w-full" />
              ) : (
                <p className="text-center text-muted-foreground py-12">No transaction-level data available.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
