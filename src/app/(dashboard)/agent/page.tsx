
'use client';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ShoppingLists } from '@/components/shopping-lists';
import { ChatInterface } from '@/components/chat-interface';
import { Briefcase, Repeat, CheckCircle, Clock, ShieldCheck, ShieldAlert, Loader2 } from 'lucide-react';
import type { ShoppingList } from '@/lib/types';
import { useAuth } from '@/hooks/use-auth';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useState, useEffect } from 'react';
import { getShoppingListsForAgent, getPendingShoppingLists } from '@/lib/firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';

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

function AgentDashboardSkeleton() {
  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <Skeleton className="h-8 w-1/2" />
          <Skeleton className="h-4 w-3/4 mt-2" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-20 w-full" />
        </CardContent>
      </Card>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardHeader>
              <Skeleton className="h-5 w-3/4" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-1/4" />
              <Skeleton className="h-3 w-1/2 mt-2" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader>
          <Skeleton className="h-6 w-1/3 mb-2" />
          <Skeleton className="h-4 w-2/3" />
        </CardHeader>
        <CardContent className="space-y-4">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </CardContent>
      </Card>
    </div>
  )
}

export default function AgentDashboard() {
  const { user, userProfile } = useAuth();
  const { toast } = useToast();
  const agentName = userProfile?.displayName || 'Agent';

  const [agentLists, setAgentLists] = useState<ShoppingList[]>([]);
  const [availableJobsCount, setAvailableJobsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeList, setActiveList] = useState<ShoppingList | null>(null);
  

  useEffect(() => {
    if (!user) {
        setLoading(false);
        return;
    }

    setLoading(true);
    let unsubscribeAgentLists: () => void;
    
    unsubscribeAgentLists = getShoppingListsForAgent(
      user.uid,
      (lists) => {
        setAgentLists(lists);
        setError(null);

         setActiveList(prevActiveList => {
            const currentActiveListStillExists = lists.some(l => l.id === prevActiveList?.id);
            if (currentActiveListStillExists) {
                // Return the updated version of the list if it's still there
                return lists.find(l => l.id === prevActiveList!.id) || null;
            }
            // If the active list is gone, try to find a new one that's suitable for chat
            return lists.find(l => l.status !== 'Pending' && l.status !== 'Cancelled' && l.status !== 'Completed') || null;
        });

        if(loading){ setLoading(false) };
      },
      (error) => {
        console.error("Error fetching agent lists:", error);
        setError("Could not fetch your assigned jobs.");
        toast({ variant: 'destructive', title: 'Error fetching your jobs' });
        setLoading(false);
      }
    );
    
    let unsubscribeAvailableJobs: () => void;
    if (userProfile?.verified) {
        unsubscribeAvailableJobs = getPendingShoppingLists(
            (lists) => {
                setAvailableJobsCount(lists.length);
            },
            (error) => {
                console.error("Error fetching available jobs count:", error);
                // Optionally handle this specific error
            }
        );
    }

    return () => {
      if (unsubscribeAgentLists) unsubscribeAgentLists();
      if (unsubscribeAvailableJobs) unsubscribeAvailableJobs();
    };
  }, [user, userProfile?.verified]);


  if (loading) {
    return <AgentDashboardSkeleton />;
  }
  
  const jobsInProgress = agentLists.filter(
    (t) => t.status === 'In Progress' || t.status === 'Assigned'
  ).length;
  const completedJobs = agentLists.filter(
    (t) => t.status === 'Completed'
  ).length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
      <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
               <CardTitle>Welcome, {agentName}!</CardTitle>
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
                <div className="text-2xl font-bold">{availableJobsCount}</div>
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
           {error ? (
            <Alert variant="destructive">
                <AlertTitle>Error Loading Jobs</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
            </Alert>
           ) : (
              <ShoppingLists
                title="My Assigned Jobs"
                description="Click a job to view the chat. Use the dropdown to update its status."
                lists={agentLists}
                onEdit={() => {}}
                onDelete={() => {}}
                onSelectList={setActiveList}
                activeListId={activeList?.id}
                isAgentView={true}
              />
           )}
        </div>
        <div className="lg:col-span-1 sticky top-6">
            <ChatInterface activeList={activeList} />
        </div>
    </div>
  );
}
