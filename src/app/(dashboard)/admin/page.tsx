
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
import type { ShoppingList, UserProfile, SupportTicket as Ticket } from '@/lib/types';
import { Briefcase, Users, Ticket as TicketIcon, DollarSign } from 'lucide-react';
import { Suspense } from 'react';
import { getAdminUsers, getAdminAllTickets, getAdminAllShoppingLists } from '@/lib/firebase/admin-firestore';
import { cn } from '@/lib/utils';


async function DashboardCards() {
  const users = await getAdminUsers();
  const tickets = await getAdminAllTickets();
  const lists = await getAdminAllShoppingLists();

  const totalRevenue = lists.reduce(
    (acc, t) => (t.status === 'Completed' && t.commissionPaid ? acc + (t.budget * (t.commissionRate / 100)) : acc),
    0
  );

  const jobsInProgress = lists.filter(
    (l) => l.status === 'Assigned' || l.status === 'In Progress'
  ).length;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium">Total Commission</CardTitle>
          <DollarSign className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            GH₵{totalRevenue.toLocaleString()}
          </div>
          <p className="text-xs text-muted-foreground">
            Based on all completed & paid jobs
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
            {jobsInProgress}
          </div>
          <p className="text-xs text-muted-foreground">
            Across all agents
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

async function RecentTransactions() {
  const lists = await getAdminAllShoppingLists();

  return (
     <Card>
        <CardHeader>
          <CardTitle>Recent Transactions</CardTitle>
          <CardDescription>
            A list of the most recent transactions on the platform.
          </CardDescription>
        </CardHeader>
        <CardContent>
            {lists.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">No transactions yet.</div>
            ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>List Name</TableHead>
                <TableHead>Shopper</TableHead>
                <TableHead>Agent</TableHead>
                <TableHead className="text-right">Budget</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lists.slice(0, 5).map((list) => (
                <TableRow key={list.id}>
                  <TableCell className="font-medium">
                    {list.listName}
                  </TableCell>
                  <TableCell>{list.shopperName}</TableCell>
                  <TableCell>{list.agentName || 'Unassigned'}</TableCell>
                  <TableCell className="text-right">
                    GH₵{list.budget.toFixed(2)}
                  </TableCell>
                  <TableCell>
                     <Badge
                        className={cn(
                            'text-xs whitespace-nowrap',
                            list.disputeOpen && 'bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-200',
                            list.status === 'Completed' && 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-200',
                            list.status === 'In Progress' && 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200',
                            list.status === 'Pending' && 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-200',
                            list.status === 'Cancelled' && !list.disputeOpen && 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-200',
                            list.status === 'Assigned' && 'bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-200',
                            "border-transparent"
                        )}
                    >
                      {list.disputeOpen ? 'Disputed' : list.status}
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
        <Suspense fallback={<Card><CardHeader><CardTitle>Loading transactions...</CardTitle></CardHeader><CardContent><div className="text-center p-8">...</div></CardContent></Card>}>
            <RecentTransactions />
        </Suspense>
    </div>
  );
}
