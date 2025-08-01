
'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/use-auth';
import type { ShoppingList } from '@/lib/types';
import { getPendingShoppingLists, acceptShoppingList } from '@/lib/firebase/firestore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { Briefcase, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';


function formatDate(timestamp: ShoppingList['createdAt']) {
    if (!timestamp) return 'N/A';
    const date = typeof timestamp === 'number' 
        ? new Date(timestamp) 
        : new Date(timestamp.seconds * 1000);
    return format(date, "MMM d, yyyy");
}


export default function AvailableJobsPage() {
    const { user, userProfile } = useAuth();
    const { toast } = useToast();
    const [jobs, setJobs] = useState<ShoppingList[]>([]);
    const [loading, setLoading] = useState(true);
    const [acceptingId, setAcceptingId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!userProfile?.verified) {
            setLoading(false);
            return;
        }

        setLoading(true);
        const unsubscribe = getPendingShoppingLists(
            (pendingLists) => {
                setJobs(pendingLists);
                setError(null);
                setLoading(false);
            },
            (err) => {
                console.error("Error fetching available jobs:", err);
                setError('Could not fetch available jobs. Please check back later.');
                toast({
                    variant: 'destructive',
                    title: 'Error',
                    description: 'Could not fetch available jobs.'
                });
                setLoading(false);
            }
        );

        return () => unsubscribe();
    }, [userProfile?.verified]);

    const handleAcceptJob = async (list: ShoppingList) => {
        if (!user || !userProfile) {
            toast({ variant: 'destructive', title: 'You must be logged in.' });
            return;
        }
        setAcceptingId(list.id);
        try {
            await acceptShoppingList(list.id, user.uid, userProfile.displayName || 'Agent');
            toast({
                title: 'Job Accepted!',
                description: `You have been assigned to "${list.listName}".`
            });
            // The real-time listener will remove the job from the list automatically.
        } catch (error: any) {
            console.error("Error accepting job:", error);
            toast({
                variant: 'destructive',
                title: 'Error Accepting Job',
                description: error.message || 'Could not accept the job. It might have been taken by another agent.'
            });
        } finally {
            setAcceptingId(null);
        }
    };

    if (loading) {
        return (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...Array(3)].map((_, i) => (
                    <Card key={i}>
                        <CardHeader>
                            <Skeleton className="h-6 w-3/4" />
                            <Skeleton className="h-4 w-1/2 mt-2" />
                        </CardHeader>
                        <CardContent>
                             <Skeleton className="h-4 w-full" />
                             <Skeleton className="h-4 w-full mt-2" />
                        </CardContent>
                        <CardFooter>
                            <Skeleton className="h-10 w-24" />
                        </CardFooter>
                    </Card>
                ))}
            </div>
        );
    }
    
    if (error) {
        return (
            <Alert variant="destructive">
                <AlertTitle>Error Fetching Jobs</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
            </Alert>
        )
    }

    if (!userProfile?.verified) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Account Not Verified</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-muted-foreground">You must be a verified agent to view and accept available jobs. Please wait for an administrator to approve your account.</p>
                </CardContent>
            </Card>
        );
    }
    
    if (jobs.length === 0) {
        return (
             <Card>
                <CardHeader className="items-center text-center">
                    <Briefcase className="h-12 w-12 text-muted-foreground mb-4" />
                    <CardTitle>No Available Jobs</CardTitle>
                    <CardDescription>Check back later for new shopping requests.</CardDescription>
                </CardHeader>
            </Card>
        )
    }

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {jobs.map(job => (
                <Card key={job.id}>
                    <CardHeader>
                        <CardTitle>{job.listName}</CardTitle>
                        <CardDescription>Requested by: {job.shopperName}</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-2">
                            <p className="font-semibold">{job.items.length} items</p>
                            <p className="text-sm text-muted-foreground">Budget: <span className="font-medium text-foreground">GH₵{job.budget.toFixed(2)}</span></p>
                             <p className="text-sm text-muted-foreground">Created: <span className="font-medium text-foreground">{formatDate(job.createdAt)}</span></p>
                        </div>
                    </CardContent>
                    <CardFooter>
                        <Button onClick={() => handleAcceptJob(job)} disabled={acceptingId === job.id}>
                            {acceptingId === job.id && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Accept Job
                        </Button>
                    </CardFooter>
                </Card>
            ))}
        </div>
    );
}
