
'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/use-auth';
import type { ShoppingList } from '@/lib/types';
import { getShoppingListsForAgent } from '@/lib/firebase/firestore';
import { ShoppingLists } from '@/components/shopping-lists';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';

export default function AgentTransactionsPage() {
    const { user } = useAuth();
    const { toast } = useToast();
    const [lists, setLists] = useState<ShoppingList[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (user) {
            const unsubscribe = getShoppingListsForAgent(
                user.uid,
                (agentLists) => {
                    setLists(agentLists);
                    setLoading(false);
                },
                (error) => {
                    console.error("Error fetching agent transactions:", error);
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

// Dummy Card components for skeleton loading state
const Card = ({ children, className }: { children: React.ReactNode, className?: string }) => <div className={`border rounded-lg shadow-sm bg-card text-card-foreground ${className}`}>{children}</div>;
const CardHeader = ({ children, className }: { children: React.ReactNode, className?: string }) => <div className={`p-6 ${className}`}>{children}</div>;
const CardContent = ({ children, className }: { children: React.ReactNode, className?: string }) => <div className={`p-6 pt-0 ${className}`}>{children}</div>;
