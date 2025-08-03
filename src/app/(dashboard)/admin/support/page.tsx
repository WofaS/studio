
'use client';

import { getAdminUsers } from '@/lib/firebase/admin-firestore';
import { getAdminAllTicketsRT, updateTicketStatus, addTicketResponse } from '@/lib/firebase/firestore';
import type { UserProfile } from '@/hooks/use-auth';
import type { SupportTicket, TicketResponse } from '@/lib/types';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useState, useEffect } from 'react';
import { TicketAccordion } from '@/components/ticket-table';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';

type TicketWithUserData = SupportTicket & {
    userName?: string;
    userEmail?: string;
    userRole?: 'Shopper' | 'Agent' | 'Admin';
};


export default function ManageTicketsPage() {
    const { toast } = useToast();
    const { user, userProfile } = useAuth();
    const [tickets, setTickets] = useState<TicketWithUserData[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setLoading(true);
        let userMap = new Map<string, UserProfile>();

        const fetchUsers = async () => {
            try {
                const users = await getAdminUsers();
                userMap = new Map(users.map(u => [u.uid, u]));
            } catch (error) {
                console.error("Failed to load users", error);
                toast({ variant: 'destructive', title: 'Error', description: 'Could not load user data.' });
            }
        };

        const processTickets = (fetchedTickets: SupportTicket[]) => {
            const ticketsWithUserData = fetchedTickets.map(ticket => {
                const user = userMap.get(ticket.userId);
                // Serialize timestamps for client components
                const serializedResponses = (ticket.responses || []).map(res => ({
                    ...res,
                    createdAt: res.createdAt && typeof (res.createdAt as any).toMillis === 'function' 
                        ? (res.createdAt as any).toMillis() 
                        : res.createdAt
                }));

                return {
                    ...ticket,
                    userName: user?.displayName ?? 'Unknown User',
                    userEmail: user?.email ?? 'No Email',
                    userRole: user?.role ?? 'Shopper',
                    responses: serializedResponses,
                } as TicketWithUserData;
            });
            
            setTickets(ticketsWithUserData);
            if (loading) setLoading(false);
        };

        fetchUsers().then(() => {
            const unsubscribe = getAdminAllTicketsRT(
                (fetchedTickets) => {
                    processTickets(fetchedTickets);
                },
                (error) => {
                    console.error("Failed to load tickets", error);
                    toast({ variant: 'destructive', title: 'Error', description: 'Could not load support tickets.' });
                    setLoading(false);
                }
            );

            return () => unsubscribe();
        });

    }, [toast, loading]);


  const handleReply = async (ticketId: string, replyText: string, files: FileList | null, onProgress: (progress: number) => void) => {
    if (!user || !userProfile) {
      toast({ variant: 'destructive', title: 'Not authenticated' });
      return Promise.reject(new Error('User not authenticated'));
    }
    try {
      await addTicketResponse(
        ticketId,
        {
            senderId: user.uid,
            senderName: user.displayName || 'Admin',
            senderRole: userProfile.role,
        },
        replyText,
        files,
        onProgress
      );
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

  const handleStatusChange = async (ticketId: string, newStatus: SupportTicket['status']) => {
     try {
        await updateTicketStatus(ticketId, newStatus);
        toast({ title: 'Status Updated!' });
    } catch(err) {
        console.error("Failed to update status", err);
        toast({ variant: 'destructive', title: 'Error updating status' });
    }
  }


  return (
    <div className="space-y-6">
        <Card>
            <CardHeader>
                <CardTitle>Support Tickets</CardTitle>
                <CardDescription>
                View and manage all support tickets across the platform. Click a ticket to see its conversation and respond.
                </CardDescription>
            </CardHeader>
            <CardContent>
                {loading ? (
                    <div className="text-center p-8">Loading tickets...</div>
                ) : (
                    <TicketAccordion 
                        tickets={tickets} 
                        onStatusChange={handleStatusChange}
                        onReply={handleReply}
                    />
                )}
            </CardContent>
        </Card>
    </div>
  );
}
