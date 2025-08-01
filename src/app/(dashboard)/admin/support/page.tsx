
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
import { Suspense } from 'react';
import { TicketTable } from '@/components/ticket-table';


async function AllTicketsTable() {
    const tickets = await getAdminAllTickets();
    const users = await getAdminUsers();
    
    // Create a map for quick user lookup
    const userMap = new Map(users.map(u => [u.uid, u]));

    const ticketsWithUserData = tickets.map(ticket => {
        const user = userMap.get(ticket.userId);
        return {
            ...ticket,
            userName: user?.displayName ?? 'Unknown User',
            userEmail: user?.email ?? 'No Email',
            userRole: user?.role ?? 'Shopper',
        }
    });

    return <TicketTable tickets={ticketsWithUserData as any[]} />;
}


export default function ManageTicketsPage() {
  return (
     <Card>
      <CardHeader>
        <CardTitle>Support Tickets</CardTitle>
        <CardDescription>
          View and manage all support tickets across the platform.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<div className="text-center p-8">Loading tickets...</div>}>
            <AllTicketsTable />
        </Suspense>
      </CardContent>
    </Card>
  );
}
