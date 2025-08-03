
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
import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { getTicketsForUser, addTicketResponse } from '@/lib/firebase/firestore';
import type { SupportTicket } from '@/lib/types';
import { TicketAccordion } from '@/components/ticket-table';
import { NewTicketDialog } from '@/components/new-ticket-dialog';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';


export default function ShopperSupportPage() {
  const { user, userProfile } = useAuth();
  const { toast } = useToast();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
        setLoading(true);
        const unsubscribe = getTicketsForUser(user.uid, 
            (fetchedTickets) => {
                 const serializedTickets = fetchedTickets.map(ticket => ({
                    ...ticket,
                    createdAt: ticket.createdAt && typeof (ticket.createdAt as any).toMillis === 'function' 
                        ? (ticket.createdAt as any).toMillis() 
                        : ticket.createdAt,
                    responses: (ticket.responses || []).map(res => ({
                        ...res,
                        createdAt: res.createdAt && typeof (res.createdAt as any).toMillis === 'function'
                            ? (res.createdAt as any).toMillis()
                            : res.createdAt
                    }))
                }));
                setTickets(serializedTickets);
                setError(null);
                setLoading(false);
            },
            (err) => {
                console.error("Error fetching tickets:", err);
                setError('Could not fetch your support tickets. Please try again later.');
                 toast({
                    variant: 'destructive',
                    title: 'Error fetching tickets',
                    description: err.message
                });
                setLoading(false);
            }
        );
        return () => unsubscribe();
    }
  }, [user, toast]);

  const handleDialogSuccess = (newTicket: SupportTicket) => {
    // Realtime listener will handle the update. No need to optimistically add.
  };
  
  const handleReply = async (ticketId: string, replyText: string, files: FileList | null, onProgress: (progress: number) => void) => {
    if (!user || !userProfile) {
      toast({ variant: 'destructive', title: 'Not authenticated' });
      return Promise.reject(new Error('User not authenticated'));
    }
    try {
      await addTicketResponse(ticketId, {
        senderId: user.uid,
        senderName: user.displayName || 'User',
        senderRole: userProfile.role,
      }, replyText, files, onProgress);
      toast({ title: 'Reply sent!' });
    } catch (error: any) {
      console.error('Error sending reply:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'Could not send the reply.',
      });
      // Re-throw the error to ensure the calling component knows about it
      throw error;
    }
  };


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

    if (error) {
      return (
        <div className="text-center py-8 text-destructive">
          <p>{error}</p>
        </div>
      );
    }
    
    return <TicketAccordion tickets={tickets} onReply={handleReply} />;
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
