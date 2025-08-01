
'use client';

import { useState } from 'react';
import type { SupportTicket, TicketResponse } from '@/lib/types';
import { useAuth } from '@/hooks/use-auth';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';
import { addTicketResponse, updateTicketStatus } from '@/lib/firebase/firestore';
import { suggestReply } from '@/ai/flows/suggest-reply-flow';
import { Loader2, Sparkles, Wand2 } from 'lucide-react';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

type TicketDetailsProps = {
  ticket: (SupportTicket & { userName?: string; userEmail?: string }) | null;
  onTicketUpdate: (ticket: SupportTicket) => void;
};

function formatDate(timestamp: any) {
  if (!timestamp) return 'N/A';
  const date =
    typeof timestamp === 'number'
      ? new Date(timestamp)
      : new Date(timestamp.seconds * 1000);
  return format(date, 'MMM d, yyyy, h:mm a');
}

export function TicketDetails({ ticket, onTicketUpdate }: TicketDetailsProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [reply, setReply] = useState('');
  const [replyLoading, setReplyLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);

  const handleSuggestReply = async () => {
    if (!ticket) return;
    setAiLoading(true);
    try {
      const result = await suggestReply({
        subject: ticket.subject,
        message: ticket.message,
      });
      setReply(result.suggestedReply);
    } catch (error) {
      console.error('Error suggesting reply:', error);
      toast({
        variant: 'destructive',
        title: 'AI Error',
        description: 'Could not generate a reply suggestion.',
      });
    } finally {
      setAiLoading(false);
    }
  };

  const handleSendReply = async () => {
    if (!ticket || !user || !reply.trim()) return;
    setReplyLoading(true);
    try {
      await addTicketResponse(ticket.id, {
        senderId: user.uid,
        senderName: user.displayName || 'Admin',
        message: reply,
      });
      // Optimistically update UI, but will be re-fetched on parent
      const updatedTicket = {
        ...ticket,
        responses: [
            ...(ticket.responses || []),
            {
                senderId: user.uid,
                senderName: user.displayName || 'Admin',
                message: reply,
                createdAt: { seconds: Date.now() / 1000 } // Create a mock timestamp
            }
        ]
      }
      onTicketUpdate(updatedTicket as SupportTicket);
      setReply('');
      toast({ title: 'Reply sent!' });
    } catch (error) {
      console.error('Error sending reply:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not send the reply.',
      });
    } finally {
      setReplyLoading(false);
    }
  };

  const handleStatusChange = async (newStatus: SupportTicket['status']) => {
    if (!ticket) return;
    setStatusLoading(true);
    try {
        await updateTicketStatus(ticket.id, newStatus);
        const updatedTicket = { ...ticket, status: newStatus };
        onTicketUpdate(updatedTicket);
        toast({ title: 'Status Updated!' });
    } catch(err) {
        console.error("Failed to update status", err);
        toast({ variant: 'destructive', title: 'Error updating status' });
    } finally {
        setStatusLoading(false);
    }
  }


  if (!ticket) {
    return (
      <Card className="sticky top-6">
        <CardContent className="flex h-96 items-center justify-center text-muted-foreground">
          <p>Select a ticket to view its details.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="sticky top-6">
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                <CardTitle className="text-xl">{ticket.subject}</CardTitle>
                <CardDescription>
                    From: {ticket.userName} ({ticket.userEmail})
                </CardDescription>
            </div>
            <div className="flex items-center gap-2">
                 {statusLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : (
                    <Select value={ticket.status} onValueChange={handleStatusChange}>
                        <SelectTrigger className="w-[150px]">
                            <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="Open">Open</SelectItem>
                            <SelectItem value="In Progress">In Progress</SelectItem>
                            <SelectItem value="Closed">Closed</SelectItem>
                        </SelectContent>
                    </Select>
                 )}
            </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Original Message */}
        <div className="space-y-2">
            <h3 className="font-semibold text-sm">Original Message</h3>
            <div className="rounded-md border bg-muted/50 p-4 text-sm">
                <p className="text-muted-foreground mb-2">
                    {formatDate(ticket.createdAt)}
                </p>
                <p>{ticket.message}</p>
            </div>
        </div>

        <Separator />

        {/* Responses */}
        <div className="space-y-4">
            <h3 className="font-semibold text-sm">Conversation</h3>
             <div className="space-y-4 max-h-60 overflow-y-auto pr-2">
                {ticket.responses && ticket.responses.length > 0 ? (
                    ticket.responses.map((res, index) => (
                        <div key={index} className="flex gap-3">
                            <Avatar className="h-8 w-8">
                                <AvatarFallback>{res.senderName.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div className="flex-1">
                                <div className="flex items-center justify-between">
                                    <p className="font-semibold text-sm">{res.senderName}</p>
                                    <p className="text-xs text-muted-foreground">{formatDate(res.createdAt)}</p>
                                </div>
                                <p className="text-sm mt-1">{res.message}</p>
                            </div>
                        </div>
                    ))
                ) : (
                    <p className="text-sm text-muted-foreground text-center py-4">No responses yet.</p>
                )}
             </div>
        </div>

        <Separator />

        {/* Reply Form */}
        <div className="space-y-2">
             <div className="flex justify-between items-center">
                <h3 className="font-semibold text-sm">Your Reply</h3>
                <Button variant="outline" size="sm" onClick={handleSuggestReply} disabled={aiLoading}>
                    {aiLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
                    Suggest Reply
                </Button>
             </div>
          <Textarea
            placeholder="Type your response here..."
            rows={5}
            value={reply}
            onChange={(e) => setReply(e.target.value)}
          />
        </div>
      </CardContent>
      <CardFooter>
        <Button onClick={handleSendReply} disabled={replyLoading || !reply.trim()}>
            {replyLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Send Reply
        </Button>
      </CardFooter>
    </Card>
  );
}
