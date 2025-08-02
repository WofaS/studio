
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
import { resolveDispute } from '@/lib/firebase/firestore';
import { getAdminAllShoppingLists } from '@/lib/firebase/admin-firestore';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';


function formatDate(timestamp: ShoppingList['createdAt']) {
    if (!timestamp) return 'N/A';
    // Timestamps from admin-firestore are already numbers
    const date = new Date(timestamp);
    return format(date, "MMM d, yyyy");
}


export default function DisputesPage() {
  const { toast } = useToast();
  const [disputes, setDisputes] = useState<ShoppingList[]>([]);
  const [loading, setLoading] = useState(true);
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  const fetchDisputes = async () => {
    setLoading(true);
    try {
        const allLists = await getAdminAllShoppingLists();
        const disputedLists = allLists.filter(list => list.disputeOpen);
        setDisputes(disputedLists);
    } catch (err: any) {
        console.error("Error fetching disputes:", err);
        toast({
            variant: 'destructive',
            title: 'Error fetching disputes',
            description: err.message
        });
    } finally {
        setLoading(false);
    }
  }

  useEffect(() => {
    fetchDisputes();
  }, [toast]);
  
  const handleResolve = async (listId: string) => {
    setResolvingId(listId);
    try {
        await resolveDispute(listId, "Resolved by Admin.");
        toast({ title: 'Dispute Resolved', description: 'The dispute has been marked as resolved.'});
        // Refetch the disputes to update the UI
        await fetchDisputes();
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
                    <TableHead>Status</TableHead>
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
                        <TableCell>
                             <Badge
                                variant="outline"
                                className={cn(
                                    list.dispute?.status === 'Awaiting Admin' && 'text-red-600 border-red-500',
                                    list.dispute?.status === 'Negotiating' && 'text-blue-600 border-blue-500',
                                )}
                            >
                              {list.dispute?.status}
                            </Badge>
                        </TableCell>
                        <TableCell>{list.dispute?.createdAt ? formatDate(list.dispute.createdAt) : 'N/A'}</TableCell>
                        <TableCell className="text-right">
                           <Button 
                             variant="outline"
                             size="sm" 
                             onClick={() => handleResolve(list.id)}
                             disabled={resolvingId === list.id}
                            >
                               {resolvingId === list.id && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                               Force Resolve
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
                    Review and resolve disputes between shoppers and agents. Prioritize those awaiting admin review.
                </CardDescription>
            </CardHeader>
            <CardContent>
                 {renderContent()}
            </CardContent>
        </Card>
    </div>
  );
}
