
'use client';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ShoppingLists } from '@/components/shopping-lists';
import { Briefcase, Repeat, CheckCircle, Clock, ShieldCheck, ShieldAlert } from 'lucide-react';
import type { ShoppingList } from '@/lib/types';
import { useAuth } from '@/hooks/use-auth';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

// NOTE: This will be replaced with actual data fetching from Firestore.
const agentLists: ShoppingList[] = [];

function VerificationStatus() {
  const { userProfile } = useAuth();

  if (!userProfile) return null;

  if (userProfile.verified) {
    return (
      <Alert className="border-green-500 bg-green-50 dark:bg-green-900/30">
        <ShieldCheck className="h-4 w-4 !text-green-500" />
        <AlertTitle className="text-green-700 dark:text-green-300">Account Verified</AlertTitle>
        <AlertDescription className="text-green-600 dark:text-green-400">
          Your account has been verified by an admin. You have full access to the platform.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Alert variant="destructive" className="bg-yellow-50 dark:bg-yellow-900/30 border-yellow-500 dark:border-yellow-600">
      <ShieldAlert className="h-4 w-4 !text-yellow-500" />
      <AlertTitle className="text-yellow-700 dark:text-yellow-300">Account Not Verified</AlertTitle>
      <AlertDescription className="text-yellow-600 dark:text-yellow-400">
        Please wait for an admin to verify your account to be able to accept jobs.
      </AlertDescription>
    </Alert>
  );
}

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
      <Card>
        <CardHeader>
           <CardTitle>Welcome, {agentName}</CardTitle>
           <CardDescription>Review your jobs and verification status.</CardDescription>
        </CardHeader>
        <CardContent>
            <VerificationStatus />
        </CardContent>
      </Card>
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

    
