import { useParams, Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useGetChargebackReport,
  useGetAttritionReport,
  useGetResidualPLReport,
  useGetInterchangeReport,
  useGetFeeIncomeReport,
  useGetDisputesReport,
  useGetRefundsReport,
  useGetPinDebitReport,
  useGetProcessingVolumeReport,
  useGetProfitabilityReport,
  useGetTopConcentrationReport,
  useGetIndustryReport,
  useGetGeographyReport,
  useGetHighRiskReport,
  useGetCohortReport,
  useGetAuthorizationReport,
  useGetSettlementReport,
  useGetReserveReport,
  useGetPayoutsReport,
  useGetTransactionsReport,
} from "@workspace/api-client-react";
import { useGlobalFilters } from "@/components/global-filters";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ErrorState } from "@/components/error-state";
import { ArrowLeft } from "lucide-react";
import { formatCurrency, formatCompact, CHART_COLORS, CustomTooltip, CustomLegend } from "@/components/chart-utils";
import {
  ResponsiveContainer, ComposedChart, LineChart, BarChart, CartesianGrid,
  XAxis, YAxis, Tooltip, Legend, Bar, Line,
} from "recharts";

const TITLES: Record<string, string> = {
  chargebacks: "Chargebacks",
  attrition: "Merchant Attrition",
  "residual-pl": "Residual P&L",
  interchange: "Interchange",
  "fee-income": "Fee Income",
  disputes: "Disputes & Retrievals",
  refunds: "Refunds & Returns",
  "pin-debit": "PIN Debit",
  "processing-volume": "Processing Volume",
  profitability: "Profitability",
  "top-concentration": "Top Concentration",
  industry: "Industry Mix",
  geography: "Geography",
  "high-risk": "High-Risk Exposure",
  cohort: "Cohort Analysis",
  authorization: "Authorization",
  settlement: "Settlement",
  reserves: "Reserves",
  payouts: "Payouts",
  transactions: "Transactions",
};

function StatCard({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <Card><CardContent className="p-4">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-2xl font-bold mt-1">{value}</div>
    </CardContent></Card>
  );
}

function ReportShell({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <div className="p-6 space-y-6">
      <Link href="/reports" className="text-sm text-muted-foreground hover:underline inline-flex items-center gap-1">
        <ArrowLeft className="w-4 h-4" /> Back to reports
      </Link>
      <div><h1 className="text-3xl font-bold tracking-tight">{TITLES[id] ?? id}</h1></div>
      {children}
    </div>
  );
}

function Wrap({ query, render }: { query: any; render: (d: any) => React.ReactNode }) {
  const qc = useQueryClient();
  if (query.isError) return <ErrorState onRetry={() => qc.invalidateQueries()} />;
  if (query.isLoading) return <Skeleton className="h-64 w-full" />;
  if (!query.data) return null;
  return <>{render(query.data)}</>;
}

function ChargebacksReport() {
  const { filters } = useGlobalFilters();
  const q = useGetChargebackReport(filters as any);
  return <Wrap query={q} render={(d) => (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="CB Trans" value={formatCompact(d.totals.cbTrans)} />
        <StatCard label="CB Sales" value={formatCurrency(d.totals.cbSales)} />
        <StatCard label="Amount Ratio" value={`${(d.totals.amountRatio * 100).toFixed(2)}%`} />
        <StatCard label="Count Ratio" value={`${(d.totals.countRatio * 100).toFixed(2)}%`} />
      </div>
      <Card><CardHeader><CardTitle>Monthly Chargeback Trend</CardTitle></CardHeader><CardContent>
        <ResponsiveContainer width="100%" height={300} debounce={0}>
          <LineChart data={d.trend}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="period" /><YAxis tickFormatter={formatCompact} />
            <Tooltip content={<CustomTooltip />} /><Legend content={<CustomLegend />} />
            <Line type="monotone" dataKey="cbSales" name="CB Sales" stroke={CHART_COLORS.red} strokeWidth={2} dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </CardContent></Card>
      <Card><CardHeader><CardTitle>Top Offenders</CardTitle></CardHeader><CardContent>
        <Table>
          <TableHeader><TableRow><TableHead>Merchant</TableHead><TableHead>Bank</TableHead><TableHead className="text-right">CB Trans</TableHead><TableHead className="text-right">CB Sales</TableHead><TableHead>Flagged</TableHead></TableRow></TableHeader>
          <TableBody>{d.topOffenders.map((r: any) => (
            <TableRow key={r.merchantKey}>
              <TableCell><Link href={`/merchants/${r.merchantKey}`} className="text-blue-600 hover:underline">{r.merchantDba}</Link></TableCell>
              <TableCell>{r.bank}</TableCell>
              <TableCell className="text-right">{r.cbTrans}</TableCell>
              <TableCell className="text-right">{formatCurrency(r.cbSales)}</TableCell>
              <TableCell>{r.flagged && <Badge variant="destructive">flagged</Badge>}</TableCell>
            </TableRow>))}</TableBody>
        </Table>
      </CardContent></Card>
    </div>
  )} />;
}

function AttritionReport() {
  const { filters } = useGlobalFilters();
  const q = useGetAttritionReport(filters as any);
  return <Wrap query={q} render={(d) => (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-4">
        <StatCard label="Total Merchants" value={formatCompact(d.totals.totalMerchants)} />
        <StatCard label="Active" value={formatCompact(d.totals.active)} />
        <StatCard label="Closed" value={formatCompact(d.totals.closed)} />
      </div>
      <Card><CardHeader><CardTitle>Boarded vs. Closed</CardTitle></CardHeader><CardContent>
        <ResponsiveContainer width="100%" height={300} debounce={0}>
          <ComposedChart data={d.series}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="period" /><YAxis tickFormatter={formatCompact} />
            <Tooltip content={<CustomTooltip />} /><Legend content={<CustomLegend />} />
            <Bar dataKey="boarded" name="Boarded" fill={CHART_COLORS.green} isAnimationActive={false} />
            <Bar dataKey="closed" name="Closed" fill={CHART_COLORS.red} isAnimationActive={false} />
            <Line type="monotone" dataKey="active" name="Active" stroke={CHART_COLORS.blue} dot={false} isAnimationActive={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </CardContent></Card>
    </div>
  )} />;
}

function ResidualPLReport() {
  const { filters } = useGlobalFilters();
  const q = useGetResidualPLReport(filters as any);
  return <Wrap query={q} render={(d) => (
    <div className="space-y-6">
      <Card><CardHeader><CardTitle>Revenue by Line</CardTitle></CardHeader><CardContent>
        <Table>
          <TableHeader><TableRow><TableHead>Line</TableHead><TableHead className="text-right">Amount</TableHead></TableRow></TableHeader>
          <TableBody>{d.revenueByLine.map((r: any) => (<TableRow key={r.line}><TableCell>{r.line}</TableCell><TableCell className="text-right">{formatCurrency(r.amount)}</TableCell></TableRow>))}</TableBody>
        </Table>
      </CardContent></Card>
      <Card><CardHeader><CardTitle>Monthly Residual P&amp;L</CardTitle></CardHeader><CardContent>
        <Table>
          <TableHeader><TableRow><TableHead>Period</TableHead><TableHead className="text-right">Revenue</TableHead><TableHead className="text-right">Expenses</TableHead><TableHead className="text-right">Net Revenue</TableHead><TableHead className="text-right">Net Residual</TableHead></TableRow></TableHeader>
          <TableBody>{d.monthly.map((r: any) => (
            <TableRow key={r.period}>
              <TableCell>{r.period}{r.isProjected && <Badge variant="outline" className="ml-1">est.</Badge>}</TableCell>
              <TableCell className="text-right">{formatCurrency(r.revTotal)}</TableCell>
              <TableCell className="text-right">{formatCurrency(r.expTotal)}</TableCell>
              <TableCell className="text-right">{formatCurrency(r.netRevenue)}</TableCell>
              <TableCell className="text-right font-semibold">{formatCurrency(r.netResidual)}</TableCell>
            </TableRow>))}</TableBody>
        </Table>
      </CardContent></Card>
    </div>
  )} />;
}

function InterchangeReport() {
  const { filters } = useGlobalFilters();
  const q = useGetInterchangeReport(filters as any);
  return <Wrap query={q} render={(d) => (
    <Card><CardHeader><CardTitle>Monthly Interchange & Card Brand</CardTitle></CardHeader><CardContent>
      <ResponsiveContainer width="100%" height={300} debounce={0}>
        <LineChart data={d.monthly}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="period" /><YAxis tickFormatter={formatCompact} />
          <Tooltip content={<CustomTooltip />} /><Legend content={<CustomLegend />} />
          <Line type="monotone" dataKey="interchange" name="Interchange" stroke={CHART_COLORS.purple} strokeWidth={2} dot={false} isAnimationActive={false} />
          <Line type="monotone" dataKey="cardBrand" name="Card Brand" stroke={CHART_COLORS.blue} strokeWidth={2} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </CardContent></Card>
  )} />;
}

function FeeIncomeReport() {
  const { filters } = useGlobalFilters();
  const q = useGetFeeIncomeReport(filters as any);
  return <Wrap query={q} render={(d) => (
    <Card><CardHeader><CardTitle>Fee Income by Type</CardTitle></CardHeader><CardContent>
      <Table>
        <TableHeader><TableRow><TableHead>Fee Type</TableHead><TableHead className="text-right">Amount</TableHead><TableHead className="text-right">% of Total</TableHead></TableRow></TableHeader>
        <TableBody>{d.items.map((r: any) => (<TableRow key={r.feeType}><TableCell>{r.feeType}</TableCell><TableCell className="text-right">{formatCurrency(r.amount)}</TableCell><TableCell className="text-right">{(r.pct * 100).toFixed(1)}%</TableCell></TableRow>))}</TableBody>
      </Table>
    </CardContent></Card>
  )} />;
}

function DisputesReport() {
  const { filters } = useGlobalFilters();
  const q = useGetDisputesReport(filters as any);
  return <Wrap query={q} render={(d) => (
    <Card><CardHeader><CardTitle>Disputes & Retrievals</CardTitle></CardHeader><CardContent>
      <ResponsiveContainer width="100%" height={300} debounce={0}>
        <BarChart data={d.monthly}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="period" /><YAxis tickFormatter={formatCompact} />
          <Tooltip content={<CustomTooltip />} /><Legend content={<CustomLegend />} />
          <Bar dataKey="amexDispute" name="Amex Disputes" fill={CHART_COLORS.blue} isAnimationActive={false} />
          <Bar dataKey="discoverDispute" name="Discover Disputes" fill={CHART_COLORS.purple} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </CardContent></Card>
  )} />;
}

function RefundsReport() {
  const { filters } = useGlobalFilters();
  const q = useGetRefundsReport(filters as any);
  return <Wrap query={q} render={(d) => (
    <Card><CardHeader><CardTitle>Returns & Refunds</CardTitle></CardHeader><CardContent>
      <ResponsiveContainer width="100%" height={300} debounce={0}>
        <LineChart data={d.monthly}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="period" /><YAxis tickFormatter={formatCompact} />
          <Tooltip content={<CustomTooltip />} /><Legend content={<CustomLegend />} />
          <Line type="monotone" dataKey="returnSales" name="Return Sales" stroke={CHART_COLORS.red} strokeWidth={2} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </CardContent></Card>
  )} />;
}

function PinDebitReport() {
  const { filters } = useGlobalFilters();
  const q = useGetPinDebitReport(filters as any);
  return <Wrap query={q} render={(d) => (
    <Card><CardHeader><CardTitle>PIN Debit Volume</CardTitle></CardHeader><CardContent>
      <ResponsiveContainer width="100%" height={300} debounce={0}>
        <LineChart data={d.monthly}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="period" /><YAxis tickFormatter={formatCompact} />
          <Tooltip content={<CustomTooltip />} /><Legend content={<CustomLegend />} />
          <Line type="monotone" dataKey="pinSales" name="PIN Sales" stroke={CHART_COLORS.blue} strokeWidth={2} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </CardContent></Card>
  )} />;
}

function ProcessingVolumeReport() {
  const { filters } = useGlobalFilters();
  const q = useGetProcessingVolumeReport(filters as any);
  return <Wrap query={q} render={(d) => (
    <Card><CardHeader><CardTitle>Processing Volume</CardTitle></CardHeader><CardContent>
      <ResponsiveContainer width="100%" height={300} debounce={0}>
        <LineChart data={d.monthly}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="period" /><YAxis tickFormatter={formatCompact} />
          <Tooltip content={<CustomTooltip />} /><Legend content={<CustomLegend />} />
          <Line type="monotone" dataKey="totalSales" name="Volume" stroke={CHART_COLORS.blue} strokeWidth={2} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </CardContent></Card>
  )} />;
}

function ProfitabilityReport() {
  const { filters } = useGlobalFilters();
  const q = useGetProfitabilityReport(filters as any);
  return <Wrap query={q} render={(d) => (
    <div className="space-y-6">
      <Card><CardHeader><CardTitle>By Bank</CardTitle></CardHeader><CardContent>
        <Table>
          <TableHeader><TableRow><TableHead>Bank</TableHead><TableHead className="text-right">Revenue</TableHead><TableHead className="text-right">Net Residual</TableHead><TableHead className="text-right">Margin</TableHead></TableRow></TableHeader>
          <TableBody>{d.byBank.map((r: any) => (
            <TableRow key={r.bank}><TableCell>{r.bank}</TableCell><TableCell className="text-right">{formatCurrency(r.revTotal)}</TableCell><TableCell className="text-right">{formatCurrency(r.netResidual)}</TableCell><TableCell className="text-right">{(r.margin * 100).toFixed(1)}%</TableCell></TableRow>))}</TableBody>
        </Table>
      </CardContent></Card>
      <Card><CardHeader><CardTitle>Top Merchants</CardTitle></CardHeader><CardContent>
        <Table>
          <TableHeader><TableRow><TableHead>Merchant</TableHead><TableHead>Bank</TableHead><TableHead className="text-right">Volume</TableHead><TableHead className="text-right">Residual</TableHead><TableHead className="text-right">Margin</TableHead></TableRow></TableHeader>
          <TableBody>{d.topMerchants.map((r: any) => (
            <TableRow key={r.merchantKey}><TableCell><Link href={`/merchants/${r.merchantKey}`} className="text-blue-600 hover:underline">{r.merchantDba}</Link></TableCell><TableCell>{r.bank}</TableCell><TableCell className="text-right">{formatCurrency(r.volume)}</TableCell><TableCell className="text-right">{formatCurrency(r.residual)}</TableCell><TableCell className="text-right">{(r.margin * 100).toFixed(1)}%</TableCell></TableRow>))}</TableBody>
        </Table>
      </CardContent></Card>
    </div>
  )} />;
}

function TopConcentrationReport() {
  const { filters } = useGlobalFilters();
  const q = useGetTopConcentrationReport(filters as any);
  return <Wrap query={q} render={(d) => (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="HHI" value={d.hhi.toFixed(0)} />
        <StatCard label="Concentration" value={`${(d.concentrationPct * 100).toFixed(1)}%`} />
        <StatCard label={`Top ${d.n} Volume`} value={formatCurrency(d.topVolume)} />
        <StatCard label="Total Merchants" value={formatCompact(d.totalMerchants)} />
      </div>
      <Card><CardHeader><CardTitle>Top {d.n} Merchants by Volume</CardTitle></CardHeader><CardContent>
        <Table>
          <TableHeader><TableRow><TableHead>Merchant</TableHead><TableHead className="text-right">Volume</TableHead><TableHead className="text-right">Share</TableHead></TableRow></TableHeader>
          <TableBody>{d.items.map((r: any) => (
            <TableRow key={r.merchantKey}><TableCell><Link href={`/merchants/${r.merchantKey}`} className="text-blue-600 hover:underline">{r.merchantDba}</Link></TableCell><TableCell className="text-right">{formatCurrency(r.volume)}</TableCell><TableCell className="text-right">{(r.share * 100).toFixed(2)}%</TableCell></TableRow>))}</TableBody>
        </Table>
      </CardContent></Card>
    </div>
  )} />;
}

function IndustryReport() {
  const { filters } = useGlobalFilters();
  const q = useGetIndustryReport(filters as any);
  return <Wrap query={q} render={(d) => {
    const rows = Array.isArray(d) ? d : (d.items ?? []);
    return (
      <Card><CardHeader><CardTitle>Volume by Industry (SIC)</CardTitle></CardHeader><CardContent>
        <Table>
          <TableHeader><TableRow><TableHead>SIC</TableHead><TableHead>Industry</TableHead><TableHead className="text-right">Merchants</TableHead><TableHead className="text-right">Volume</TableHead><TableHead className="text-right">Residual</TableHead></TableRow></TableHeader>
          <TableBody>{rows.map((r: any) => (<TableRow key={r.sicCode}><TableCell className="font-mono">{r.sicCode}</TableCell><TableCell>{r.sicLabel}</TableCell><TableCell className="text-right">{r.merchants}</TableCell><TableCell className="text-right">{formatCurrency(r.volume)}</TableCell><TableCell className="text-right">{formatCurrency(r.residual)}</TableCell></TableRow>))}</TableBody>
        </Table>
      </CardContent></Card>
    );
  }} />;
}

function GeographyReport() {
  const { filters } = useGlobalFilters();
  const q = useGetGeographyReport(filters as any);
  return <Wrap query={q} render={(d) => {
    const rows = Array.isArray(d) ? d : (d.items ?? []);
    return (
      <Card><CardHeader><CardTitle>Volume by State</CardTitle></CardHeader><CardContent>
        <Table>
          <TableHeader><TableRow><TableHead>State</TableHead><TableHead className="text-right">Merchants</TableHead><TableHead className="text-right">Volume</TableHead><TableHead className="text-right">Residual</TableHead></TableRow></TableHeader>
          <TableBody>{rows.map((r: any) => (<TableRow key={r.state}><TableCell>{r.state}</TableCell><TableCell className="text-right">{r.merchants}</TableCell><TableCell className="text-right">{formatCurrency(r.volume)}</TableCell><TableCell className="text-right">{formatCurrency(r.residual)}</TableCell></TableRow>))}</TableBody>
        </Table>
      </CardContent></Card>
    );
  }} />;
}

function HighRiskReport() {
  const { filters } = useGlobalFilters();
  const q = useGetHighRiskReport(filters as any);
  return <Wrap query={q} render={(d) => (
    <Card><CardHeader><CardTitle>High-Risk Exposure by Category</CardTitle></CardHeader><CardContent>
      <Table>
        <TableHeader><TableRow><TableHead>Category</TableHead><TableHead className="text-right">Merchants</TableHead><TableHead className="text-right">Volume</TableHead><TableHead className="text-right">Residual</TableHead><TableHead className="text-right">CB Amount</TableHead></TableRow></TableHeader>
        <TableBody>{d.categories.map((r: any) => (<TableRow key={r.category}><TableCell>{r.category}</TableCell><TableCell className="text-right">{r.merchants}</TableCell><TableCell className="text-right">{formatCurrency(r.volume)}</TableCell><TableCell className="text-right">{formatCurrency(r.residual)}</TableCell><TableCell className="text-right">{formatCurrency(r.chargebackAmount)}</TableCell></TableRow>))}</TableBody>
      </Table>
    </CardContent></Card>
  )} />;
}

function CohortReport() {
  const { filters } = useGlobalFilters();
  const q = useGetCohortReport(filters as any);
  return <Wrap query={q} render={(d) => (
    <Card><CardHeader><CardTitle>Cohort Retention</CardTitle></CardHeader><CardContent>
      <Table>
        <TableHeader><TableRow><TableHead>Cohort</TableHead><TableHead className="text-right">Size</TableHead><TableHead className="text-right">Latest Retention</TableHead></TableRow></TableHeader>
        <TableBody>{d.cohorts.map((c: any) => {
          const last = c.retention[c.retention.length - 1];
          return (<TableRow key={c.cohort}><TableCell>{c.cohort}</TableCell><TableCell className="text-right">{c.size}</TableCell><TableCell className="text-right">{last ? `${(last.pct * 100).toFixed(1)}%` : "—"}</TableCell></TableRow>);
        })}</TableBody>
      </Table>
    </CardContent></Card>
  )} />;
}

function AuthorizationReport() {
  const { filters } = useGlobalFilters();
  const q = useGetAuthorizationReport(filters as any);
  return <Wrap query={q} render={(d) => (
    <div className="space-y-6">
      {!d.approvalDeclineAvailable && <ErrorState />}
      <Card><CardHeader><CardTitle>Authorization Cost by Channel</CardTitle></CardHeader><CardContent>
        <ResponsiveContainer width="100%" height={300} debounce={0}>
          <BarChart data={d.monthly}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="period" /><YAxis tickFormatter={formatCompact} />
            <Tooltip content={<CustomTooltip />} /><Legend content={<CustomLegend />} />
            <Bar dataKey="dial" name="Dial" stackId="a" fill={CHART_COLORS.blue} isAnimationActive={false} />
            <Bar dataKey="ip" name="IP" stackId="a" fill={CHART_COLORS.green} isAnimationActive={false} />
            <Bar dataKey="ssl" name="SSL" stackId="a" fill={CHART_COLORS.purple} isAnimationActive={false} />
            <Bar dataKey="voice" name="Voice" stackId="a" fill={CHART_COLORS.pink} isAnimationActive={false} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent></Card>
    </div>
  )} />;
}

function SettlementReport() {
  const { filters } = useGlobalFilters();
  const q = useGetSettlementReport(filters as any);
  return <Wrap query={q} render={(d) => (
    <div className="space-y-6">
      {!d.dailyFundingAvailable && <ErrorState />}
      <Card><CardHeader><CardTitle>Settlement & Batch Activity</CardTitle></CardHeader><CardContent>
        <Table>
          <TableHeader><TableRow><TableHead>Period</TableHead><TableHead className="text-right">Batches</TableHead><TableHead className="text-right">Settlement</TableHead><TableHead className="text-right">Transactions</TableHead></TableRow></TableHeader>
          <TableBody>{d.monthly.map((r: any) => (
            <TableRow key={r.period}><TableCell>{r.period}{r.isProjected && <Badge variant="outline" className="ml-1">est.</Badge>}</TableCell><TableCell className="text-right">{formatCurrency(r.batches)}</TableCell><TableCell className="text-right">{formatCurrency(r.settlement)}</TableCell><TableCell className="text-right">{formatCompact(r.trans)}</TableCell></TableRow>))}</TableBody>
        </Table>
      </CardContent></Card>
    </div>
  )} />;
}

function ExternalDataReport({ useHook }: { useHook: () => any }) {
  const q = useHook();
  void q;
  return <Card><CardContent className="p-0"><ErrorState inline /></CardContent></Card>;
}

export default function ReportDetail() {
  const params = useParams<{ reportId: string }>();
  const id = params.reportId;
  return (
    <ReportShell id={id}>
      {(() => {
        switch (id) {
          case "chargebacks": return <ChargebacksReport />;
          case "attrition": return <AttritionReport />;
          case "residual-pl": return <ResidualPLReport />;
          case "interchange": return <InterchangeReport />;
          case "fee-income": return <FeeIncomeReport />;
          case "disputes": return <DisputesReport />;
          case "refunds": return <RefundsReport />;
          case "pin-debit": return <PinDebitReport />;
          case "processing-volume": return <ProcessingVolumeReport />;
          case "profitability": return <ProfitabilityReport />;
          case "top-concentration": return <TopConcentrationReport />;
          case "industry": return <IndustryReport />;
          case "geography": return <GeographyReport />;
          case "high-risk": return <HighRiskReport />;
          case "cohort": return <CohortReport />;
          case "authorization": return <AuthorizationReport />;
          case "settlement": return <SettlementReport />;
          case "reserves": return <ExternalDataReport useHook={useGetReserveReport as any} />;
          case "payouts": return <ExternalDataReport useHook={useGetPayoutsReport as any} />;
          case "transactions": return <ExternalDataReport useHook={useGetTransactionsReport as any} />;
          default: return <Card><CardContent className="p-6">Unknown report.</CardContent></Card>;
        }
      })()}
    </ReportShell>
  );
}
