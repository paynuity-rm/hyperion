import { useState } from "react";
import {
  useListUsers,
  useListRoles,
  useCreateUser,
  useUpdateUser,
  useDeleteUser,
  getListUsersQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ErrorState } from "@/components/error-state";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2 } from "lucide-react";

export default function UsersPage() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const usersQuery = useListUsers();
  const rolesQuery = useListRoles();
  const createMutation = useCreateUser();
  const updateMutation = useUpdateUser();
  const deleteMutation = useDeleteUser();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [roleId, setRoleId] = useState<string>("");

  if (usersQuery.isError) {
    return <div className="p-6"><ErrorState onRetry={() => qc.invalidateQueries({ queryKey: getListUsersQueryKey() })} /></div>;
  }

  const handleCreate = () => {
    if (!email || !name || !roleId) {
      toast({ title: "Missing fields", variant: "destructive" });
      return;
    }
    createMutation.mutate(
      { data: { email, name, roleId: Number(roleId), password: password || undefined } },
      {
        onSuccess: () => {
          toast({ title: "User created" });
          setOpen(false);
          setEmail(""); setName(""); setPassword(""); setRoleId("");
          qc.invalidateQueries({ queryKey: getListUsersQueryKey() });
        },
        onError: () => toast({ title: "Failed to create user", variant: "destructive" }),
      },
    );
  };

  const handleDelete = (id: number) => {
    if (!confirm("Delete this user?")) return;
    deleteMutation.mutate({ userId: id }, {
      onSuccess: () => {
        toast({ title: "User deleted" });
        qc.invalidateQueries({ queryKey: getListUsersQueryKey() });
      },
      onError: () => toast({ title: "Failed to delete user", variant: "destructive" }),
    });
  };

  const handleStatusChange = (id: number, status: "active" | "disabled") => {
    updateMutation.mutate({ userId: id, data: { status } }, {
      onSuccess: () => qc.invalidateQueries({ queryKey: getListUsersQueryKey() }),
    });
  };

  return (
    <div className="p-6">
      <div className="mb-6 flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Users</h1>
          <p className="text-muted-foreground">Manage user access and roles.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="w-4 h-4 mr-2" /> Invite user</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Invite user</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2"><Label>Email</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
              <div className="space-y-2"><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
              <div className="space-y-2"><Label>Password (optional)</Label><Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
              <div className="space-y-2">
                <Label>Role</Label>
                <Select value={roleId} onValueChange={setRoleId}>
                  <SelectTrigger><SelectValue placeholder="Select role" /></SelectTrigger>
                  <SelectContent>
                    {rolesQuery.data?.map((r) => (<SelectItem key={r.id} value={String(r.id)}>{r.name}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
              <Button onClick={handleCreate} disabled={createMutation.isPending}>{createMutation.isPending ? "Creating…" : "Create"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader><CardTitle>All Users</CardTitle></CardHeader>
        <CardContent>
          {usersQuery.isLoading ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {usersQuery.data?.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium">{u.name}</TableCell>
                    <TableCell>{u.email}</TableCell>
                    <TableCell>{(u as any).roleName ?? (u as any).role}</TableCell>
                    <TableCell>
                      <Badge variant={u.status === "active" ? "default" : u.status === "invited" ? "secondary" : "outline"}>
                        {u.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right space-x-1">
                      {u.status === "active" ? (
                        <Button size="sm" variant="outline" onClick={() => handleStatusChange(u.id, "disabled")}>Disable</Button>
                      ) : (
                        <Button size="sm" variant="outline" onClick={() => handleStatusChange(u.id, "active")}>Activate</Button>
                      )}
                      <Button size="sm" variant="ghost" onClick={() => handleDelete(u.id)}><Trash2 className="w-4 h-4" /></Button>
                    </TableCell>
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
