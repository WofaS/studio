

'use client';
import { useState } from 'react';
import type { SupportTicket, UserProfile } from '@/lib/types';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { updateTicketStatus } from '@/lib/firebase/firestore';
import { Eye, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { Button } from './ui/button';

type TicketWithUserData = SupportTicket & {
    userName?: string;
    userEmail?: string;
    userRole?: 'Shopper' | 'Agent' | 'Admin';
}

type TicketTableProps = {
  tickets: TicketWithUserData[];
  onSelectTicket?: (ticket: SupportTicket) => void;
  selectedTicketId?: string;
};

function formatDate(timestamp: SupportTicket['createdAt']) {
    if (!timestamp) return 'N/A';
    // The timestamp can be a number (from server) or a Firestore Timestamp (from client)
    const date = typeof timestamp === 'number' 
        ? new Date(timestamp) 
        : new Date(timestamp.seconds * 1000);
    return format(date, "MMM d, yyyy");
}

export function TicketTable({ tickets: initialTickets, onSelectTicket, selectedTicketId }: TicketTableProps) {
  const { toast } = useToast();
  const { user, userProfile } = useAuth();
  const [tickets, setTickets] = useState(initialTickets);
  const [loadingStates, setLoadingStates] = useState<Record<string, boolean>>({});

  const isAdmin = userProfile?.role === 'Admin';

  const handleStatusChange = async (ticketId: string, newStatus: 'Open' | 'In Progress' | 'Closed') => {
    if (!isAdmin) return;

    setLoadingStates(prev => ({ ...prev, [ticketId]: true }));
    try {
        await updateTicketStatus(ticketId, newStatus);
        setTickets(prevTickets =>
            prevTickets.map(t =>
                t.id === ticketId ? { ...t, status: newStatus } : t
            )
        );
        toast({
            title: 'Status Updated!',
            description: `Ticket status changed to ${newStatus}.`,
        });
    } catch (error: any) {
      console.error('Failed to update status:', error);
      toast({
        variant: "destructive",
        title: "Error updating status",
        description: error.message || "An unexpected error occurred.",
      })
    } finally {
      setLoadingStates(prev => ({ ...prev, [ticketId]: false }));
    }
  };

  return (
    <Table>
      <TableHeader>
        <TableRow>
          {isAdmin && <TableHead>User</TableHead>}
          <TableHead>Subject</TableHead>
          <TableHead>Created At</TableHead>
          <TableHead>Status</TableHead>
          {isAdmin && <TableHead className="text-right">Actions</TableHead>}
        </TableRow>
      </TableHeader>
      <TableBody>
        {tickets.length === 0 ? (
            <TableRow>
                <TableCell colSpan={isAdmin ? 5 : 3} className="h-24 text-center">
                    No support tickets found.
                </TableCell>
            </TableRow>
        ) : tickets.map((ticket) => (
          <TableRow key={ticket.id} data-state={ticket.id === selectedTicketId && 'selected'}>
            {isAdmin && (
                <TableCell>
                    <div className="font-medium">{ticket.userName}</div>
                    <div className="text-sm text-muted-foreground">{ticket.userEmail}</div>
                </TableCell>
            )}
            <TableCell className="font-medium">{ticket.subject}</TableCell>
            <TableCell>{formatDate(ticket.createdAt)}</TableCell>
            <TableCell>
                <Badge
                    className={cn(
                        'text-xs',
                        ticket.status === 'Closed' && 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-200',
                        ticket.status === 'In Progress' && 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200',
                        ticket.status === 'Open' && 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-200',
                        "border-transparent"
                    )}
                >
                    {ticket.status}
                </Badge>
            </TableCell>
            {isAdmin && onSelectTicket && (
                <TableCell className="text-right">
                    <Button variant="ghost" size="icon" onClick={() => onSelectTicket(ticket)}>
                        <Eye className="h-4 w-4" />
                    </Button>
                </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
