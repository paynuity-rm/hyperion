import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const REPORTS = [
  { id: "chargebacks", title: "Chargebacks", description: "CB ratios, top offenders, flagged accounts." },
  { id: "attrition", title: "Merchant Attrition", description: "Boarded vs. closed merchants and residual churn." },
  { id: "residual-pl", title: "Residual P&L", description: "Income, expenses, and net residual by period." },
  { id: "interchange", title: "Interchange", description: "Interchange expense, effective bps, by brand." },
  { id: "fee-income", title: "Fee Income", description: "Income breakdown by fee type." },
  { id: "disputes", title: "Disputes & Retrievals", description: "Amex and Discover dispute / retrieval volume." },
  { id: "refunds", title: "Refunds & Returns", description: "Return sales, counts, and ratios." },
  { id: "pin-debit", title: "PIN Debit", description: "PIN sales, transactions, and interchange." },
  { id: "processing-volume", title: "Processing Volume", description: "Volume, transactions, average ticket." },
  { id: "profitability", title: "Profitability", description: "Margins by bank, association, and top merchants." },
  { id: "top-concentration", title: "Top Concentration", description: "Top-10 volume and residual concentration / HHI." },
  { id: "industry", title: "Industry Mix", description: "Volume and merchants by SIC industry." },
  { id: "geography", title: "Geography", description: "Volume and merchants by state." },
  { id: "high-risk", title: "High-Risk Exposure", description: "High-risk category exposure and chargebacks." },
  { id: "cohort", title: "Cohort Analysis", description: "Retention by board cohort." },
  { id: "authorization", title: "Authorization", description: "Approval rates and channel mix." },
  { id: "settlement", title: "Settlement", description: "Batch counts and settlement totals." },
  { id: "reserves", title: "Reserves", description: "Reserve balances (data source required)." },
  { id: "payouts", title: "Payouts", description: "Payout records (data source required)." },
  { id: "transactions", title: "Transactions", description: "Transaction-level detail (data source required)." },
];

const UNAVAILABLE = new Set(["reserves", "payouts", "transactions"]);

export default function ReportsIndex() {
  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Reports</h1>
        <p className="text-muted-foreground">Detailed portfolio reports.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {REPORTS.map((r) => (
          <Link key={r.id} href={`/reports/${r.id}`}>
            <Card className="hover-elevate cursor-pointer h-full">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg">{r.title}</CardTitle>
                  {UNAVAILABLE.has(r.id) && <Badge variant="outline" className="text-xs">External data</Badge>}
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{r.description}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
