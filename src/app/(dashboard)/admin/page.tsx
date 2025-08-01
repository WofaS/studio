
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import type { Transaction, UserProfile, SupportTicket as Ticket } from '@/lib/types';
import { Briefcase, Users, Ticket as TicketIcon, DollarSign } from 'lucide-react';
import { Suspense } from 'react';
import { getAdminUsers, getAdminAllTickets } from '@/lib/firebase/admin-firestore';

// NOTE: This will be replaced with actual data fetching from Firestore.
const transactions: Transaction[] = [];


async function DashboardCards() {
  const users = await getAdminUsers();
  const tickets = await getAdminAllTickets();
  const totalRevenue = transactions.reduce(
    (acc, t) => (t.status === 'Completed' ? acc + t.amount : acc),
    0
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
          <DollarSign className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            GH₵{totalRevenue.toLocaleString()}
          </div>
          <p className="text-xs text-muted-foreground">
            Based on all completed transactions
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Active Users</CardTitle>
          <Users className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{users.length}</div>
          <p className="text-xs text-muted-foreground">
            Total shoppers and agents
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Open Support Tickets
          </CardTitle>
          <TicketIcon className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {tickets.filter((t) => t.status === 'Open').length}
          </div>
          <p className="text-xs text-muted-foreground">
            {tickets.length} total tickets
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">
            Jobs in Progress
          </CardTitle>
          <Briefcase className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {
              transactions.filter((t) => t.status === 'In Progress').length
            }
          </div>
          <p className="text-xs text-muted-foreground">
            Across all agents
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function RecentTransactions() {
  return (
     <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
          <CardDescription>
            A list of the most recent transactions on the platform.
          </CardDescription>
        </CardHeader>
        <CardContent>
            {transactions.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">No transactions yet.</div>
            ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead>Shopper</TableHead>
                <TableHead>Agent</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.slice(0, 5).map((transaction) => (
                <TableRow key={transaction.id}>
                  <TableCell className="font-medium">
                    {transaction.item}
                  </TableCell>
                  <TableCell>{transaction.shopper}</TableCell>
                  <TableCell>{transaction.agent}</TableCell>
                  <TableCell className="text-right">
                    GH₵{transaction.amount.toFixed(2)}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        transaction.status === 'Completed'
                          ? 'default'
                          : transaction.status === 'In Progress'
                            ? 'secondary'
                            : transaction.status === 'Cancelled'
                              ? 'destructive'
                              : 'outline'
                      }
                    >
                      {transaction.status}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
            )}
        </CardContent>
      </Card>
  )
}

export default function AdminDashboard() {
  return (
    <div className="grid gap-6">
        <Suspense fallback={
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card><CardHeader><CardTitle>Loading...</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">...</div></CardContent></Card>
            <Card><CardHeader><CardTitle>Loading...</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">...</div></CardContent></Card>
            <Card><CardHeader><CardTitle>Loading...</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">...</div></CardContent></Card>
            <Card><CardHeader><CardTitle>Loading...</CardTitle></CardHeader><CardContent><div className="text-2xl font-bold">...</div></CardContent></Card>
          </div>
        }>
            <DashboardCards />
        </Suspense>
        <Suspense fallback={<div>Loading transactions...</div>}>
            <RecentTransactions />
        </Suspense>
    </div>
  );
}
