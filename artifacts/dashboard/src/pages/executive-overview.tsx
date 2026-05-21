import { useState } from "react";
import {
  useGetPortfolioOverview,
  useGetPortfolioTrends,
  useGetCostBreakdown,
  useGetCardBrandSplit,
  useGetTopMerchants,
  useGetVolumeByProcessor,
  useGetVolumeBySic,
  getGetPortfolioOverviewQueryKey,
  getGetPortfolioTrendsQueryKey,
  getGetCostBreakdownQueryKey,
  getGetCardBrandSplitQueryKey,
  getGetTopMerchantsQueryKey,
  getGetVolumeByProcessorQueryKey,
  getGetVolumeBySicQueryKey,
} from "@workspace/api-client-react";
import { useGlobalFilters } from "@/components/global-filters";
import { KPICard } from "@/components/kpi-card";
import { ErrorState } from "@/components/error-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { SplitRefresh } from "@/components/split-refresh";
import { CustomTooltip, CustomLegend, CHART_COLORS, formatCurrency, formatCompact } from "@/components/chart-utils";
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ComposedChart
} from "recharts";
import { CSVLink } from "react-csv";
import { Download } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Link } from "wouter";

export default function ExecutiveOverview() {
  const { filters } = useGlobalFilters();
  const queryClient = useQueryClient();
  const [topMerchantsBy, setTopMerchantsBy] = useState<"volume" | "residual">("volume");

  const overviewQuery = useGetPortfolioOverview(filters);
  const trendsQuery = useGetPortfolioTrends(filters);
  const costQuery = useGetCostBreakdown(filters);
  const cardBrandQuery = useGetCardBrandSplit(filters);
  const topMerchantsQuery = useGetTopMerchants({ by: topMerchantsBy, limit: 10, ...filters });
  const processorQuery = useGetVolumeByProcessor(filters);
  const sicQuery = useGetVolumeBySic(filters);

  const loading = overviewQuery.isLoading || trendsQuery.isLoading || costQuery.isLoading || cardBrandQuery.isLoading || topMerchantsQuery.isLoading || processorQuery.isLoading || sicQuery.isLoading;

  const handleRetry = (queryKey: any) => {
    queryClient.invalidateQueries({ queryKey });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Executive Overview</h1>
          <p className="text-muted-foreground">High-level portfolio performance and trends.</p>
        </div>
      </div>

      {overviewQuery.isError ? (
        <ErrorState onRetry={() => handleRetry(getGetPortfolioOverviewQueryKey(filters))} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <KPICard
            title="Total Volume"
            value={overviewQuery.data?.totalVolume.value}
            delta={overviewQuery.data?.totalVolume.deltaPct ?? undefined}
            format="currency"
            loading={overviewQuery.isLoading}
          />
          <KPICard
            title="Total Transactions"
            value={overviewQuery.data?.totalTransactions.value}
            delta={overviewQuery.data?.totalTransactions.deltaPct ?? undefined}
            format="compact"
            loading={overviewQuery.isLoading}
          />
          <KPICard
            title="Net Residual"
            value={overviewQuery.data?.netResidual.value}
            delta={overviewQuery.data?.netResidual.deltaPct ?? undefined}
            format="currency"
            loading={overviewQuery.isLoading}
          />
          <KPICard
            title="Active Merchants"
            value={overviewQuery.data?.activeMerchants.value}
            delta={overviewQuery.data?.activeMerchants.deltaPct ?? undefined}
            format="compact"
            loading={overviewQuery.isLoading}
          />
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="col-span-1 lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Portfolio Trends</CardTitle>
            {!trendsQuery.isLoading && trendsQuery.data && trendsQuery.data.length > 0 && (
              <CSVLink data={trendsQuery.data} filename="portfolio-trends.csv">
                <Download className="h-4 w-4 text-muted-foreground hover:text-foreground" />
              </CSVLink>
            )}
          </CardHeader>
          <CardContent>
            {trendsQuery.isError ? (
              <ErrorState onRetry={() => handleRetry(getGetPortfolioTrendsQueryKey(filters))} />
            ) : trendsQuery.isLoading ? (
              <Skeleton className="w-full h-[300px]" />
            ) : (
              <ResponsiveContainer width="100%" height={300} debounce={0}>
                <ComposedChart data={trendsQuery.data}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="period" tickLine={false} axisLine={false} />
                  <YAxis yAxisId="left" tickFormatter={formatCompact} tickLine={false} axisLine={false} />
                  <YAxis yAxisId="right" orientation="right" tickFormatter={formatCurrency} tickLine={false} axisLine={false} />
                  <Tooltip content={<CustomTooltip />} isAnimationActive={false} cursor={{ fill: 'rgba(0,0,0,0.05)' }} />
                  <Legend content={<CustomLegend />} />
                  <Bar yAxisId="left" dataKey="volume" name="Volume" fill={CHART_COLORS.blue} fillOpacity={0.8} isAnimationActive={false} radius={[2, 2, 0, 0]} />
                  <Line yAxisId="right" type="monotone" dataKey="netResidual" name="Net Residual" stroke={CHART_COLORS.purple} strokeWidth={2} dot={false} isAnimationActive={false} />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Top Merchants</CardTitle>
            <Tabs value={topMerchantsBy} onValueChange={(v: any) => setTopMerchantsBy(v)} className="w-[200px]">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="volume">Volume</TabsTrigger>
                <TabsTrigger value="residual">Residual</TabsTrigger>
              </TabsList>
            </Tabs>
          </CardHeader>
          <CardContent>
            {topMerchantsQuery.isError ? (
              <ErrorState onRetry={() => handleRetry(getGetTopMerchantsQueryKey({ by: topMerchantsBy, limit: 10, ...filters }))} />
            ) : topMerchantsQuery.isLoading ? (
              <Skeleton className="w-full h-[300px]" />
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Merchant</TableHead>
                      <TableHead>Bank</TableHead>
                      <TableHead className="text-right">Value</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {topMerchantsQuery.data?.map((merchant) => (
                      <TableRow key={merchant.merchantKey}>
                        <TableCell className="font-medium">
                          <Link href={`/merchants/${merchant.merchantKey}`} className="text-blue-600 hover:underline">
                            {merchant.dba}
                          </Link>
                        </TableCell>
                        <TableCell>{merchant.bank}</TableCell>
                        <TableCell className="text-right">
                          {formatCurrency(merchant.value)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="flex items-center gap-2">
              <CardTitle>Card Brand Split</CardTitle>
              <Badge variant="secondary" className="text-xs">est.</Badge>
            </div>
            {!cardBrandQuery.isLoading && cardBrandQuery.data && cardBrandQuery.data.length > 0 && (
              <CSVLink data={cardBrandQuery.data} filename="card-brand-split.csv">
                <Download className="h-4 w-4 text-muted-foreground hover:text-foreground" />
              </CSVLink>
            )}
          </CardHeader>
          <CardContent>
             {cardBrandQuery.isError ? (
              <ErrorState onRetry={() => handleRetry(getGetCardBrandSplitQueryKey(filters))} />
            ) : cardBrandQuery.isLoading ? (
              <Skeleton className="w-full h-[300px]" />
            ) : (
              <ResponsiveContainer width="100%" height={300} debounce={0}>
                <BarChart data={cardBrandQuery.data} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" tickFormatter={formatCompact} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="brand" tickLine={false} axisLine={false} width={80} />
                  <Tooltip content={<CustomTooltip />} isAnimationActive={false} cursor={{ fill: 'rgba(0,0,0,0.05)' }} />
                  <Bar dataKey="estAmount" name="Estimated Amount" fill={CHART_COLORS.purple} fillOpacity={0.8} isAnimationActive={false} radius={[0, 2, 2, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
