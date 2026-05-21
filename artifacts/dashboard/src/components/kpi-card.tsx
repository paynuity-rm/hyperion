import { Card, CardContent } from "@/components/ui/card";
import { ArrowUpIcon, ArrowDownIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency, formatCompact, formatPercent } from "@/components/chart-utils";

interface KPICardProps {
  title: string;
  value?: number | null;
  delta?: number | null;
  format?: "currency" | "compact" | "percent" | "number";
  loading?: boolean;
}

function formatValue(value: number | null | undefined, format: KPICardProps["format"]) {
  if (value === undefined || value === null) return "—";
  switch (format) {
    case "currency":
      return formatCurrency(value);
    case "compact":
      return formatCompact(value);
    case "percent":
      return formatPercent(value);
    default:
      return value.toLocaleString();
  }
}

export function KPICard({ title, value, delta, format = "number", loading }: KPICardProps) {
  const hasDelta = delta !== undefined && delta !== null;
  const isPositive = hasDelta && delta! > 0;
  const isNegative = hasDelta && delta! < 0;

  return (
    <Card>
      <CardContent className="p-6">
        {loading ? (
          <>
            <Skeleton className="h-4 w-24 mb-2" />
            <Skeleton className="h-8 w-32" />
          </>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="text-2xl font-bold mt-1" style={{ color: "#0079F2" }}>
              {formatValue(value, format)}
            </p>
            {hasDelta && (
              <div className="flex items-center gap-1 mt-1">
                {isPositive && <ArrowUpIcon className="w-4 h-4 text-green-600 dark:text-green-400" />}
                {isNegative && <ArrowDownIcon className="w-4 h-4 text-red-600 dark:text-red-400" />}
                <span
                  className={`text-sm ${
                    isPositive
                      ? "text-green-600 dark:text-green-400"
                      : isNegative
                      ? "text-red-600 dark:text-red-400"
                      : "text-muted-foreground"
                  }`}
                >
                  {Math.abs(delta!).toFixed(1)}%
                </span>
                <span className="text-sm text-muted-foreground">vs prior</span>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
