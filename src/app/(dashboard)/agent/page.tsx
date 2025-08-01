
'use client';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ShoppingLists } from '@/components/shopping-lists';
import { Briefcase, Repeat, CheckCircle, Clock } from 'lucide-react';
import type { ShoppingList } from '@/lib/types';
import { useAuth } from '@/hooks/use-auth';

// NOTE: This will be replaced with actual data fetching from Firestore.
const agentLists: ShoppingList[] = [];

export default function AgentDashboard() {
  const { user } = useAuth();
  const agentName = user?.displayName || 'Agent';

  const jobsInProgress = agentLists.filter(
    (t) => t.status === 'In Progress'
  ).length;
  const completedJobs = agentLists.filter(
    (t) => t.status === 'Completed'
  ).length;

  return (
    <div className="grid gap-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Available Jobs
            </CardTitle>
            <Briefcase className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0</div>
            <p className="text-xs text-muted-foreground">
              New opportunities waiting
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Total Transactions
            </CardTitle>
            <Repeat className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {agentLists.length}
            </div>
            <p className="text-xs text-muted-foreground">
              All-time transaction history
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Jobs In Progress</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{jobsInProgress}</div>
             <p className="text-xs text-muted-foreground">
              Active assignments
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed Jobs</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{completedJobs}</div>
             <p className="text-xs text-muted-foreground">
              Successfully fulfilled requests
            </p>
          </CardContent>
        </Card>
      </div>
      <ShoppingLists
        title="My Recent Jobs"
        description="Here are the most recent jobs you've handled."
        lists={agentLists}
        onEdit={() => {}}
        onDelete={() => {}}
      />
    </div>
  );
}

    