
'use client';
import type { SupportTicket } from '@/lib/types';
import { useAuth } from '@/hooks/use-auth';
import { Eye } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { Avatar, AvatarFallback } from './ui/avatar';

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
    const date = typeof timestamp === 'number' 
        ? new Date(timestamp) 
        : new Date(timestamp.seconds * 1000);
    return format(date, "MMM d, yyyy");
}

export function TicketTable({ tickets: initialTickets, onSelectTicket, selectedTicketId }: TicketTableProps) {
  const { userProfile } = useAuth();
  const isAdmin = userProfile?.role === 'Admin';

  if (initialTickets.length === 0) {
    return (
        <div className="text-center py-16 text-muted-foreground">
            <h3 className="text-lg font-semibold">No support tickets found.</h3>
            <p>When a new ticket is created, it will appear here.</p>
        </div>
    );
  }

  return (
    <div className="space-y-3">
      {initialTickets.map((ticket) => (
        <Card 
            key={ticket.id} 
            onClick={() => onSelectTicket && onSelectTicket(ticket)}
            className={cn(
                "cursor-pointer transition-all duration-200 hover:shadow-md hover:border-primary/50",
                ticket.id === selectedTicketId && "border-primary shadow-lg"
            )}
        >
            <CardContent className="p-4 grid grid-cols-1 md:grid-cols-12 items-center gap-4">
               {isAdmin && (
                 <div className="md:col-span-4 flex items-center gap-3">
                    <Avatar>
                        <AvatarFallback>{ticket.userName?.charAt(0) ?? 'U'}</AvatarFallback>
                    </Avatar>
                    <div>
                        <div className="font-semibold truncate">{ticket.userName}</div>
                        <div className="text-xs text-muted-foreground truncate">{ticket.userEmail}</div>
                    </div>
                </div>
               )}

                <div className={cn("md:col-span-5", !isAdmin && "md:col-span-8")}>
                    <p className="font-medium truncate" title={ticket.subject}>{ticket.subject}</p>
                    <p className="text-xs text-muted-foreground">
                        Opened: {formatDate(ticket.createdAt)}
                    </p>
                </div>
                
                <div className="md:col-span-2 flex justify-start md:justify-center">
                     <Badge
                        className={cn(
                            'text-xs whitespace-nowrap',
                            ticket.status === 'Closed' && 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-200',
                            ticket.status === 'In Progress' && 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200',
                            ticket.status === 'Open' && 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-200',
                            "border-transparent"
                        )}
                    >
                        {ticket.status}
                    </Badge>
                </div>

                {isAdmin && onSelectTicket && (
                    <div className="md:col-span-1 flex justify-end">
                        <Button variant="outline" size="sm">
                            <Eye className="mr-0 md:mr-2 h-4 w-4" />
                            <span className="hidden md:inline">View</span>
                        </Button>
                    </div>
                )}
            </CardContent>
        </Card>
      ))}
    </div>
  );
}
