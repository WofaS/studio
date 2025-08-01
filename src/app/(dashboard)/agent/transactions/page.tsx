
'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/use-auth';
import type { ShoppingList } from '@/lib/types';
import { getShoppingListsForAgent } from '@/lib/firebase/firestore';
import { ShoppingLists } from '@/components/shopping-lists';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardHeader, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';


export default function AgentTransactionsPage() {
    const { user } = useAuth();
    const { toast } = useToast();
    const [lists, setLists] = useState<ShoppingList[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (user) {
            setLoading(true);
            const unsubscribe = getShoppingListsForAgent(
                user.uid,
                (agentLists) => {
                    setLists(agentLists);
                    setError(null);
                    setLoading(false);
                },
                (err) => {
                    console.error("Error fetching agent transactions:", err);
                    setError('Could not fetch your transactions.');
                    toast({
                        variant: 'destructive',
                        title: 'Error',
                        description: 'Could not fetch your transactions.'
                    });
                    setLoading(false);
                }
            );
            return () => unsubscribe();
        }
    }, [user, toast]);

    if (loading) {
        return (
             <Card>
                <CardHeader>
                    <Skeleton className="h-6 w-1/3 mb-2" />
                    <Skeleton className="h-4 w-2/3" />
                </CardHeader>
                <CardContent className="space-y-4">
                    <Skeleton className="h-20 w-full" />
                    <Skeleton className="h-20 w-full" />
                    <Skeleton className="h-20 w-full" />
                </CardContent>
            </Card>
        )
    }

    if (error) {
        return (
            <Alert variant="destructive">
                <AlertTitle>Error Fetching Transactions</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
            </Alert>
        )
    }

    return (
        <ShoppingLists
            title="My Transactions"
            description="A history of all jobs you have accepted."
            lists={lists}
            onEdit={() => {}} // Agents can't edit
            onDelete={() => {}} // Agents can't delete
        />
    );
}
