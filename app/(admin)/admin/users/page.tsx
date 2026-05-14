import { MOCK_ADMIN_USERS } from "@/lib/demo-dashboard-data";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AdminUsersPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-jakarta text-2xl font-bold text-navy-900 sm:text-3xl">
          Users
        </h1>
        <p className="mt-2 text-slate-600">
          Directory view — wire to paginated admin API when available.
        </p>
      </div>
      <Card className="rounded-card border-slate-200 shadow-sm">
        <CardHeader>
          <CardTitle className="font-jakarta text-lg">All users</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Joined</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {MOCK_ADMIN_USERS.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium text-navy-900">{u.name}</TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="capitalize rounded-badge">
                      {u.role}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-slate-600">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
