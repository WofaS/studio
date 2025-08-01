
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
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { getTicketsForUser } from '@/lib/firebase/firestore';
import type { SupportTicket } from '@/lib/types';
import { TicketTable } from '@/components/ticket-table';
import { NewTicketDialog } from '@/components/new-ticket-dialog';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';


export default function ShopperSupportPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTickets = useCallback(() => {
    if (user) {
        setLoading(true);
        setError(null);
        getTicketsForUser(user.uid)
            .then(setTickets)
            .catch(err => {
                console.error("Error fetching tickets:", err);
                setError('Could not fetch your support tickets. Please try again later.');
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
    // Optimistically add the new ticket to the list
    setTickets(prev => [newTicket, ...prev].sort((a,b) => (b.createdAt as number) - (a.createdAt as number)));
     // No need to call fetchTickets() again, unless you need to re-validate something from the server
  };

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

    if (error) {
      return (
        <div className="text-center py-8 text-destructive">
          <p>{error}</p>
        </div>
      );
    }
    
    return <TicketTable tickets={tickets} />;
  }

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
                 {renderContent()}
            </CardContent>
        </Card>
    </div>
  );
}
