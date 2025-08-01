

'use client';

import { getAdminAllTickets, getAdminUsers } from '@/lib/firebase/admin-firestore';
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

type TicketWithUserData = SupportTicket & {
    userName?: string;
    userEmail?: string;
    userRole?: 'Shopper' | 'Agent' | 'Admin';
};


export default function ManageTicketsPage() {
    const [tickets, setTickets] = useState<TicketWithUserData[]>([]);
    const [selectedTicket, setSelectedTicket] = useState<TicketWithUserData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function loadData() {
            setLoading(true);
            try {
                const fetchedTickets = await getAdminAllTickets();
                const users = await getAdminUsers();
                const userMap = new Map(users.map(u => [u.uid, u]));

                const ticketsWithUserData = fetchedTickets.map(ticket => {
                    const user = userMap.get(ticket.userId);
                    return {
                        ...ticket,
                        userName: user?.displayName ?? 'Unknown User',
                        userEmail: user?.email ?? 'No Email',
                        userRole: user?.role ?? 'Shopper',
                    } as TicketWithUserData;
                });
                
                setTickets(ticketsWithUserData);
                // If a ticket was selected, find its updated version in the new list
                if (selectedTicket) {
                    setSelectedTicket(ticketsWithUserData.find(t => t.id === selectedTicket.id) || null);
                }

            } catch (error) {
                console.error("Failed to load tickets or users", error);
                // Handle error state in UI
            } finally {
                setLoading(false);
            }
        }
        loadData();
    }, [selectedTicket]); // Reload data when selected ticket changes to get fresh responses

    const handleSelectTicket = (ticket: SupportTicket) => {
        setSelectedTicket(ticket as TicketWithUserData);
    }

    const handleTicketUpdate = (updatedTicket: SupportTicket) => {
       setTickets(prevTickets => prevTickets.map(t => t.id === updatedTicket.id ? (updatedTicket as TicketWithUserData) : t));
       setSelectedTicket(updatedTicket as TicketWithUserData);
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
