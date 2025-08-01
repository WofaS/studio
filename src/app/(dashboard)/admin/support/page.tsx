

'use client';

import { getAdminUsers } from '@/lib/firebase/admin-firestore';
import { getAdminAllTicketsRT } from '@/lib/firebase/firestore';
import type { UserProfile } from '@/hooks/use-auth';
import type { SupportTicket } from '@/lib/types';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Suspense, useState, useEffect } from 'react';
import { TicketTable } from '@/components/ticket-table';
import { TicketDetails } from './ticket-details';
import { useToast } from '@/hooks/use-toast';

type TicketWithUserData = SupportTicket & {
    userName?: string;
    userEmail?: string;
    userRole?: 'Shopper' | 'Agent' | 'Admin';
};


export default function ManageTicketsPage() {
    const { toast } = useToast();
    const [tickets, setTickets] = useState<TicketWithUserData[]>([]);
    const [selectedTicket, setSelectedTicket] = useState<TicketWithUserData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setLoading(true);
        let users: UserProfile[] = [];
        let userMap = new Map<string, UserProfile>();

        const fetchUsers = async () => {
            try {
                users = await getAdminUsers();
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

            if (selectedTicket) {
                const updatedSelectedTicket = ticketsWithUserData.find(t => t.id === selectedTicket.id) || null;
                setSelectedTicket(updatedSelectedTicket);
            }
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

    }, []); // Run only on mount

    const handleSelectTicket = (ticket: SupportTicket) => {
        setSelectedTicket(ticket as TicketWithUserData);
    }

    const handleTicketUpdate = (updatedTicket: SupportTicket) => {
       // The real-time listener will handle this update automatically.
       // We just need to update the selected ticket state to reflect changes immediately in the details view.
       const user = tickets.find(t => t.id === updatedTicket.id);
       setSelectedTicket({...(user || {}), ...updatedTicket} as TicketWithUserData);
    }

  return (
    <div className="grid md:grid-cols-2 gap-6 items-start">
        <Card>
            <CardHeader>
                <CardTitle>Support Tickets</CardTitle>
                <CardDescription>
                View and manage all support tickets across the platform.
                </CardDescription>
            </CardHeader>
            <CardContent>
                {loading ? (
                    <div className="text-center p-8">Loading tickets...</div>
                ) : (
                    <TicketTable 
                        tickets={tickets} 
                        onSelectTicket={handleSelectTicket}
                        selectedTicketId={selectedTicket?.id}
                    />
                )}
            </CardContent>
        </Card>
        
        <TicketDetails 
            ticket={selectedTicket} 
            onTicketUpdate={handleTicketUpdate} 
        />
    </div>
  );
}
