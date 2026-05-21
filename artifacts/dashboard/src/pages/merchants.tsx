import { useState } from "react";
import { Link } from "wouter";
import { useListMerchants, getListMerchantsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ErrorState } from "@/components/error-state";
import { formatCurrency } from "@/components/chart-utils";

export default function MerchantsPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [status, setStatus] = useState<"open" | "closed" | "all">("all");

  const params: any = { page, pageSize: 25 };
  if (search) params.search = search;
  if (status !== "all") params.status = status;
  const q = useListMerchants(params);

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Merchants</h1>
        <p className="text-muted-foreground">Browse and search your merchant portfolio.</p>
      </div>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-4">
            <CardTitle>All Merchants</CardTitle>
            <div className="flex gap-2">
              <Input
                placeholder="Search by DBA or MID…"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") { setSearch(searchInput); setPage(1); } }}
                className="w-64"
              />
              <Select value={status} onValueChange={(v) => { setStatus(v as any); setPage(1); }}>
                <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="open">Open</SelectItem>
                  <SelectItem value="closed">Closed</SelectItem>
                </SelectContent>
              </Select>
              <Button onClick={() => { setSearch(searchInput); setPage(1); }}>Search</Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {q.isError ? (
            <ErrorState onRetry={() => qc.invalidateQueries({ queryKey: getListMerchantsQueryKey(params) })} />
          ) : q.isLoading ? (
            <Skeleton className="h-96 w-full" />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>DBA</TableHead>
                    <TableHead>MID</TableHead>
                    <TableHead>Bank</TableHead>
                    <TableHead>State</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Lifetime Volume</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {q.data?.items.map((m) => (
                    <TableRow key={m.merchantKey}>
                      <TableCell className="font-medium">
                        <Link href={`/merchants/${m.merchantKey}`} className="text-blue-600 hover:underline">{m.dba}</Link>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{m.merchantId}</TableCell>
                      <TableCell>{m.bank}</TableCell>
                      <TableCell>{m.state ?? "—"}</TableCell>
                      <TableCell><Badge variant={m.status === "open" ? "default" : "secondary"}>{m.status}</Badge></TableCell>
                      <TableCell className="text-right">{m.lifetimeVolume != null ? formatCurrency(m.lifetimeVolume) : "—"}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <div className="flex justify-between items-center pt-4">
                <span className="text-sm text-muted-foreground">
                  {q.data ? `Showing ${(q.data.page - 1) * q.data.pageSize + 1}–${Math.min(q.data.page * q.data.pageSize, q.data.total)} of ${q.data.total}` : ""}
                </span>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
                  <Button variant="outline" size="sm" disabled={!q.data || page * q.data.pageSize >= q.data.total} onClick={() => setPage(page + 1)}>Next</Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
