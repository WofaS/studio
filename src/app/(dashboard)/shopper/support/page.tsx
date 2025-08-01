
'use client';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import { Suspense, useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { getTicketsForUser } from '@/lib/firebase/firestore';
import type { SupportTicket } from '@/lib/types';
import { TicketTable } from '@/components/ticket-table';
import { NewTicketDialog } from '@/components/new-ticket-dialog';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';


export default function ShopperSupportPage() {
  const { user, userProfile } = useAuth();
  const { toast } = useToast();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTickets = useCallback(() => {
    if (user) {
        setLoading(true);
        getTicketsForUser(user.uid)
            .then(setTickets)
            .catch(err => {
                console.error("Error fetching tickets:", err);
                toast({
                    variant: 'destructive',
                    title: 'Error',
                    description: 'Could not fetch your support tickets.'
                });
            })
            .finally(() => setLoading(false));
    }
  }, [user, toast]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const handleDialogSuccess = (newTicket: SupportTicket) => {
    setTickets(prev => [newTicket, ...prev]);
    fetchTickets();
  };

  return (
    <div className="space-y-6">
        <NewTicketDialog
            open={isDialogOpen}
            onOpenChange={setIsDialogOpen}
            onSuccess={handleDialogSuccess}
        />
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <div>
                <CardTitle>My Support Tickets</CardTitle>
                <CardDescription>
                    View your past tickets or create a new one.
                </CardDescription>
                </div>
                <Button onClick={() => setIsDialogOpen(true)}>
                    <PlusCircle className="mr-2" />
                    New Ticket
                </Button>
            </CardHeader>
            <CardContent>
                 {loading ? (
                    <div className="space-y-4">
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-10 w-full" />
                        <Skeleton className="h-10 w-full" />
                    </div>
                ) : (
                    <TicketTable tickets={tickets} />
                )}
            </CardContent>
        </Card>
    </div>
  );
}
