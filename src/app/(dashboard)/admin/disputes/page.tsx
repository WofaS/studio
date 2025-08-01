

'use client';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useState, useEffect } from 'react';
import type { ShoppingList } from '@/lib/types';
import { getDisputedLists, resolveDispute } from '@/lib/firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { Loader2 } from 'lucide-react';


function formatDate(timestamp: ShoppingList['createdAt']) {
    if (!timestamp) return 'N/A';
    const date = typeof timestamp === 'number' 
        ? new Date(timestamp) 
        : new Date(timestamp.seconds * 1000);
    return format(date, "MMM d, yyyy");
}


export default function DisputesPage() {
  const { toast } = useToast();
  const [disputes, setDisputes] = useState<ShoppingList[]>([]);
  const [loading, setLoading] = useState(true);
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const unsubscribe = getDisputedLists(
        (disputedLists) => {
            setDisputes(disputedLists);
            setLoading(false);
        },
        (err) => {
            console.error("Error fetching disputes:", err);
            toast({
                variant: 'destructive',
                title: 'Error fetching disputes',
                description: err.message
            });
            setLoading(false);
        }
    );
    return () => unsubscribe();
  }, [toast]);
  
  const handleResolve = async (listId: string) => {
    setResolvingId(listId);
    try {
        await resolveDispute(listId);
        toast({ title: 'Dispute Resolved', description: 'The dispute has been marked as resolved.'});
        // The realtime listener will remove it from the UI automatically.
    } catch(error: any) {
        toast({ variant: 'destructive', title: 'Error Resolving Dispute', description: error.message });
    } finally {
        setResolvingId(null);
    }
  }

  const renderContent = () => {
    if (loading) {
      return (
        <div className="space-y-4">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      );
    }
    
    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>List Name</TableHead>
                    <TableHead>Shopper</TableHead>
                    <TableHead>Agent</TableHead>
                    <TableHead>Budget</TableHead>
                    <TableHead>Raised On</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {disputes.length === 0 ? (
                    <TableRow>
                        <TableCell colSpan={6} className="h-24 text-center">
                            No open disputes.
                        </TableCell>
                    </TableRow>
                ) : disputes.map((list) => (
                    <TableRow key={list.id}>
                        <TableCell className="font-medium">{list.listName}</TableCell>
                        <TableCell>{list.shopperName}</TableCell>
                        <TableCell>{list.agentName}</TableCell>
                        <TableCell>GH₵{list.budget.toFixed(2)}</TableCell>
                        <TableCell>{formatDate(list.createdAt)}</TableCell>
                        <TableCell className="text-right">
                           <Button 
                             variant="outline"
                             size="sm" 
                             onClick={() => handleResolve(list.id)}
                             disabled={resolvingId === list.id}
                            >
                               {resolvingId === list.id && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                               Resolve
                            </Button>
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    );
  }

  return (
    <div className="space-y-6">
        <Card>
            <CardHeader>
                <CardTitle>Dispute Management</CardTitle>
                <CardDescription>
                    Review and resolve disputes between shoppers and agents.
                </CardDescription>
            </CardHeader>
            <CardContent>
                 {renderContent()}
            </CardContent>
        </Card>
    </div>
  );
}
