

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
import { resolveDispute, getDisputedLists } from '@/lib/firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DisputeCenter } from '@/components/dispute-center';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';


function formatDate(timestamp: ShoppingList['createdAt']) {
    if (!timestamp) return 'N/A';
    // Timestamps from admin-firestore are already numbers
    const date = new Date(timestamp as number);
    return format(date, "MMM d, yyyy");
}


function DisputeResolutionForm({ list, onResolved }: { list: ShoppingList; onResolved: () => void }) {
    const { toast } = useToast();
    const [resolutionNote, setResolutionNote] = useState('');
    const [loading, setLoading] = useState<null | 'shopper' | 'agent'>(null);

    const handleResolve = async (decision: 'shopper' | 'agent') => {
        if (!resolutionNote.trim()) {
            toast({ variant: 'destructive', title: 'Resolution note is required.' });
            return;
        }
        setLoading(decision);
        try {
            const resolutionMessage = `Admin ruled in favor of ${decision}. Reason: ${resolutionNote}`;
            await resolveDispute(list.id, resolutionMessage);
            toast({ title: 'Dispute Resolved', description: 'The dispute has been marked as resolved.' });
            onResolved();
        } catch (error: any) {
            toast({ variant: 'destructive', title: 'Error Resolving Dispute', description: error.message });
        } finally {
            setLoading(null);
        }
    }

    return (
        <Card className="mt-4 bg-secondary/50 border-primary/50">
            <CardHeader>
                <CardTitle className="text-lg">Admin Resolution</CardTitle>
                <CardDescription>
                    Provide a final resolution note and rule in favor of one party. This action is final.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <Textarea
                    placeholder="Explain your decision here..."
                    value={resolutionNote}
                    onChange={(e) => setResolutionNote(e.target.value)}
                    rows={4}
                />
                <div className="flex justify-end gap-4">
                    <Button
                        variant="destructive"
                        onClick={() => handleResolve('shopper')}
                        disabled={!!loading}
                    >
                        {loading === 'shopper' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        Rule for Shopper
                    </Button>
                    <Button
                        onClick={() => handleResolve('agent')}
                        disabled={!!loading}
                    >
                         {loading === 'agent' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                        Rule for Agent
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}

function DisputesList({ lists, onUpdate }: { lists: ShoppingList[], onUpdate: (list: ShoppingList) => void }) {
    if (lists.length === 0) {
        return (
            <div className="text-center text-muted-foreground py-12">
                No disputes here. All clear!
            </div>
        )
    }
    
    return (
        <Accordion type="single" collapsible className="w-full space-y-2">
            {lists.map((list) => (
                <AccordionItem value={list.id} key={list.id} className="border rounded-lg overflow-hidden bg-muted/20">
                    <AccordionTrigger className="p-4 hover:no-underline hover:bg-muted/50 transition-colors">
                        <div className="grid grid-cols-12 items-center gap-4 w-full text-left">
                           <div className="col-span-12 md:col-span-3">
                                <p className="font-medium truncate" title={list.listName}>{list.listName}</p>
                           </div>
                           <div className="col-span-6 md:col-span-3">
                                <p className="text-sm text-muted-foreground">Shopper:</p>
                                <p className="font-medium truncate">{list.shopperName}</p>
                           </div>
                            <div className="col-span-6 md:col-span-3">
                                <p className="text-sm text-muted-foreground">Agent:</p>
                                <p className="font-medium truncate">{list.agentName}</p>
                           </div>
                           <div className="col-span-12 md:col-span-3 flex justify-start md:justify-center">
                                <Badge
                                    variant={list.dispute?.status === 'Resolved' ? 'default' : 'outline'}
                                    className={cn(
                                        'text-xs whitespace-nowrap',
                                        list.dispute?.status === 'Awaiting Admin' && 'text-red-600 border-red-500',
                                        list.dispute?.status === 'Negotiating' && 'text-blue-600 border-blue-500',
                                        list.dispute?.status === 'Resolved' && 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-200 border-transparent',
                                    )}
                                >
                                {list.dispute?.status}
                                </Badge>
                           </div>
                        </div>
                    </AccordionTrigger>
                     <AccordionContent className="p-4 pt-0 border-t bg-background">
                         <DisputeCenter list={list} onUpdate={onUpdate} />
                          {list.dispute?.status === 'Awaiting Admin' && (
                            <DisputeResolutionForm
                                list={list}
                                onResolved={() => {
                                    // The real-time listener will move it to the resolved tab
                                }}
                            />
                        )}
                    </AccordionContent>
                </AccordionItem>
            ))}
        </Accordion>
    );
}


export default function DisputesPage() {
  const { toast } = useToast();
  const [allDisputes, setAllDisputes] = useState<ShoppingList[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const unsubscribe = getDisputedLists((disputedLists) => {
        const serializedLists = disputedLists.map(list => {
            const dispute = list.dispute;
            if (dispute) {
                dispute.createdAt = (dispute.createdAt as any)?.seconds ? (dispute.createdAt as any).toMillis() : dispute.createdAt;
                if (dispute.resolvedAt) {
                    dispute.resolvedAt = (dispute.resolvedAt as any)?.seconds ? (dispute.resolvedAt as any).toMillis() : dispute.resolvedAt;
                }
            }
            return {...list, dispute};
        });
        setAllDisputes(serializedLists);
        setLoading(false);
    }, (err) => {
        console.error("Error fetching disputes:", err);
        toast({
            variant: 'destructive',
            title: 'Error fetching disputes',
            description: err.message
        });
        setLoading(false);
    });
    
    return () => unsubscribe();
  }, [toast]);
  
  const handleUpdate = (updatedList: ShoppingList) => {
     setAllDisputes(prev => prev.map(l => l.id === updatedList.id ? updatedList : l));
  };
  
  const openDisputes = allDisputes.filter(list => list.dispute?.status !== 'Resolved');
  const resolvedDisputes = allDisputes.filter(list => list.dispute?.status === 'Resolved');


  const renderContent = () => {
    if (loading) {
      return (
        <div className="space-y-4">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      );
    }
    
    return (
         <Tabs defaultValue="open">
            <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="open">Open Disputes ({openDisputes.length})</TabsTrigger>
                <TabsTrigger value="resolved">Resolved Disputes ({resolvedDisputes.length})</TabsTrigger>
            </TabsList>
            <TabsContent value="open" className="mt-4">
                <DisputesList lists={openDisputes} onUpdate={handleUpdate} />
            </TabsContent>
            <TabsContent value="resolved" className="mt-4">
                <DisputesList lists={resolvedDisputes} onUpdate={handleUpdate} />
            </TabsContent>
        </Tabs>
    );
  }

  return (
    <div className="space-y-6">
        <Card>
            <CardHeader>
                <CardTitle>Dispute Management</CardTitle>
                <CardDescription>
                    Review, resolve, and reference disputes between shoppers and agents.
                </CardDescription>
            </CardHeader>
            <CardContent>
                 {renderContent()}
            </CardContent>
        </Card>
    </div>
  );
}
