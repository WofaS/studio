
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
import type { ShoppingList, UserProfile } from '@/lib/types';
import { Briefcase, Users, Ticket as TicketIcon, DollarSign, BarChart3, PieChart, Star } from 'lucide-react';
import { Suspense } from 'react';
import { getAdminUsers, getAdminAllTickets, getAdminAllShoppingLists } from '@/lib/firebase/admin-firestore';
import { cn } from '@/lib/utils';
import { CommissionChart, ListStatusChart, TopAgentsChart } from './charts';
import { subMonths, format } from 'date-fns';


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

async function AnalyticsCharts() {
    const lists = await getAdminAllShoppingLists();
    const users = await getAdminUsers();
    
    // Process data for CommissionChart
    const now = new Date();
    const monthlyCommissions = Array.from({ length: 6 }).map((_, i) => {
        const d = subMonths(now, 5 - i);
        return { month: format(d, 'MMM'), total: 0 };
    });

    lists.forEach(list => {
        if (list.status === 'Completed' && list.commissionPayment?.confirmed) {
            const commission = list.budget * (list.commissionRate / 100);
            const month = format(new Date(list.commissionPayment.shopperProof?.createdAt as any || list.createdAt), 'MMM');
            const monthData = monthlyCommissions.find(m => m.month === month);
            if (monthData) {
                monthData.total += commission;
            }
        }
    });
    
    // Process data for ListStatusChart
    const statusCounts = lists.reduce((acc, list) => {
        const status = list.disputeOpen ? 'Disputed' : list.status;
        acc[status] = (acc[status] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    const listStatusData = Object.entries(statusCounts).map(([status, count]) => {
        const statusKey = status.toLowerCase().replace(/\s+/g, '');
        return {
            status,
            count,
            fill: `hsl(var(--chart-${statusKey}))`
        };
    });

    // Process data for TopAgentsChart
    const topAgentsData = users
        .filter(user => user.role === 'Agent' && user.rating && user.rating.count > 0)
        .sort((a, b) => (b.rating?.average ?? 0) - (a.rating?.average ?? 0))
        .slice(0, 5)
        .map(agent => ({
            name: agent.displayName || 'Unknown Agent',
            rating: agent.rating?.average.toFixed(1)
        }));

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="lg:col-span-2">
                 <CardHeader>
                    <CardTitle className="flex items-center gap-2"><BarChart3 /> Monthly Commission</CardTitle>
                    <CardDescription>Commission earned from completed jobs over the last 6 months.</CardDescription>
                </CardHeader>
                <CardContent>
                    <CommissionChart data={monthlyCommissions} />
                </CardContent>
            </Card>
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><PieChart /> List Status Distribution</CardTitle>
                    <CardDescription>A breakdown of all shopping lists by their current status.</CardDescription>
                </CardHeader>
                <CardContent>
                    <ListStatusChart data={listStatusData} />
                </CardContent>
            </Card>
             <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Star /> Top Rated Agents</CardTitle>
                    <CardDescription>The highest-rated agents on the platform based on user feedback.</CardDescription>
                </CardHeader>
                <CardContent>
                    <TopAgentsChart data={topAgentsData} />
                </CardContent>
            </Card>
        </div>
    )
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
        
        <Suspense fallback={<Card><CardHeader><CardTitle>Loading analytics...</CardTitle></CardHeader><CardContent><div className="text-center p-8">...</div></CardContent></Card>}>
          <AnalyticsCharts />
        </Suspense>

        <Suspense fallback={<Card><CardHeader><CardTitle>Loading transactions...</CardTitle></CardHeader><CardContent><div className="text-center p-8">...</div></CardContent></Card>}>
            <RecentTransactions />
        </Suspense>
    </div>
  );
}
