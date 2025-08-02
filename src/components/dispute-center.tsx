
'use client';
import type { Dispute, DisputeMessage, ShoppingList } from '@/lib/types';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { CheckCircle, Gavel, Hourglass, Loader2, MessageSquare, Send } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { cn } from '@/lib/utils';
import { useState, useEffect, useRef } from 'react';
import { getDisputeMessages, sendDisputeMessage, updateDisputeStatus } from '@/lib/firebase/firestore';
import { formatRelative } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { Separator } from './ui/separator';
import { Textarea } from './ui/textarea';

const disputeSteps = [
    { status: 'Negotiating', title: 'Negotiation', icon: MessageSquare, description: "Parties communicate to find a solution." },
    { status: 'Awaiting Admin', title: 'Admin Review', icon: Hourglass, description: "Case escalated for admin intervention." },
    { status: 'Resolved', title: 'Resolved', icon: CheckCircle, description: "The dispute has been successfully closed." },
];

function DisputeStepper({ currentStatus }: { currentStatus: Dispute['status'] }) {
    const currentIndex = disputeSteps.findIndex(step => step.status === currentStatus);

    return (
        <div className="flex justify-between items-start">
            {disputeSteps.map((step, index) => (
                <div key={step.status} className="flex-1 flex flex-col items-center text-center relative">
                    <div className={cn(
                        "w-10 h-10 rounded-full flex items-center justify-center border-2 z-10 bg-background",
                        index < currentIndex && "bg-green-500 border-green-500 text-white",
                        index === currentIndex && "bg-primary border-primary text-primary-foreground animate-pulse",
                        index > currentIndex && "bg-muted border-muted-foreground/30 text-muted-foreground"
                    )}>
                        <step.icon className="h-5 w-5" />
                    </div>
                    <p className="font-semibold text-sm mt-2">{step.title}</p>
                    <p className="text-xs text-muted-foreground max-w-24">{step.description}</p>
                     {index < disputeSteps.length - 1 && (
                        <div className="absolute top-5 left-1/2 w-full h-0.5 -z-0">
                            <div className={cn(
                                "h-full w-full",
                                 index < currentIndex ? "bg-green-500" : "bg-muted-foreground/30"
                            )} />
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
}

type DisputeCenterProps = { 
    list: ShoppingList; 
    onUpdate: (list: ShoppingList) => void;
    resolutionFormComponent?: (messages: DisputeMessage[]) => React.ReactNode;
}

export function DisputeCenter({ list, onUpdate, resolutionFormComponent }: DisputeCenterProps) {
    const { user, userProfile } = useAuth();
    const { toast } = useToast();
    const [messages, setMessages] = useState<DisputeMessage[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    
    const isRaiser = userProfile?.role === list.dispute?.raisedBy;
    const isAdmin = userProfile?.role === 'Admin';
    const isResolved = list.dispute?.status === 'Resolved';

    useEffect(() => {
        let unsubscribe: () => void;
        if (list?.id) {
            setLoading(true);
            unsubscribe = getDisputeMessages(list.id, (newMessages) => {
                setMessages(newMessages);
                setLoading(false);
            }, (err) => {
                toast({ variant: 'destructive', title: 'Error', description: 'Could not load dispute chat.' });
                console.error(err);
                setLoading(false);
            });
        }
        return () => {
            if (unsubscribe) unsubscribe();
        };
    }, [list?.id, toast]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newMessage.trim() || !user) return;

        try {
            await sendDisputeMessage(list.id, {
                senderId: user.uid,
                senderName: user.displayName || 'User',
                message: newMessage,
                senderRole: userProfile?.role
            });
            setNewMessage('');
        } catch (error: any) {
            toast({ variant: 'destructive', title: 'Error', description: 'Could not send message.' });
        }
    }

    const handleAction = async (newStatus: Dispute['status']) => {
        if(!user) return;
        setActionLoading(true);
        try {
            await updateDisputeStatus(list.id, newStatus, user.uid);
            onUpdate({ ...list, dispute: { ...list.dispute!, status: newStatus }});
            toast({ title: 'Dispute Updated', description: `Status changed to ${newStatus}.`});
        } catch(error: any) {
             toast({ variant: 'destructive', title: 'Error', description: 'Could not update dispute status.' });
        } finally {
            setActionLoading(false);
        }
    }
    
    const formatTimestamp = (timestamp: any) => {
        if (!timestamp) return "sending...";
        if (typeof timestamp.seconds !== 'number') return "sending...";
        return formatRelative(new Date(timestamp.seconds * 1000), new Date());
    }

    if (!list.dispute) {
        return <div className="text-center text-muted-foreground p-4">No active dispute.</div>;
    }

    const canChat = list.dispute.status === 'Negotiating' || (isAdmin && list.dispute.status !== 'Resolved');

    return (
        <Card className="border-orange-500/50 bg-orange-50/20 dark:bg-orange-900/10">
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><Gavel /> Dispute Center</CardTitle>
                <CardDescription>Reason: {list.dispute.reason}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <DisputeStepper currentStatus={list.dispute.status} />

                {isResolved && list.dispute.resolution && (
                    <>
                        <Separator />
                        <Card className="bg-green-50 dark:bg-green-900/30 border-green-500">
                            <CardHeader>
                                <CardTitle className="text-base text-green-800 dark:text-green-200">
                                    Admin Ruling
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-sm text-green-700 dark:text-green-300 whitespace-pre-wrap">
                                    {list.dispute.resolution}
                                </p>
                            </CardContent>
                        </Card>
                    </>
                )}

                <Separator />

                <div className="space-y-4">
                    <h3 className="font-semibold">Dispute Chat</h3>
                     <div className="space-y-4 flex-grow overflow-y-auto p-4 border rounded-md bg-muted/50 h-64 flex flex-col">
                        {loading ? <Loader2 className="m-auto animate-spin" /> :
                         messages.length === 0 ? <p className="m-auto text-muted-foreground text-sm">No messages yet. Start the conversation.</p> :
                         messages.map((msg, idx) => (
                             <div key={msg.id || idx} className={cn("flex items-start gap-3", msg.senderId === user?.uid && "justify-end")}>
                                {msg.senderId !== user?.uid && <Avatar className="h-8 w-8"><AvatarFallback>{msg.senderName?.[0]}</AvatarFallback></Avatar>}
                                <div className={cn("rounded-lg p-3 max-w-sm", msg.senderId === user?.uid ? "bg-secondary text-secondary-foreground" : "bg-background", msg.senderRole === 'Admin' && 'bg-yellow-100 dark:bg-yellow-900/50')}>
                                    <p className="text-sm font-semibold">{msg.senderName}</p>
                                    <p className="text-sm break-words">{msg.message}</p>
                                    <p className="text-xs text-muted-foreground mt-1 text-right">{formatTimestamp(msg.createdAt)}</p>
                                </div>
                                {msg.senderId === user?.uid && <Avatar className="h-8 w-8"><AvatarFallback>You</AvatarFallback></Avatar>}
                            </div>
                         ))
                        }
                        <div ref={messagesEndRef} />
                    </div>
                     <form onSubmit={handleSendMessage} className="flex items-center space-x-2">
                        <Textarea
                            placeholder={!canChat ? 'Chat is disabled' : "Type your message..."}
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            disabled={!canChat}
                            rows={2}
                        />
                        <Button type="submit" size="icon" disabled={!newMessage.trim() || !canChat}>
                            <Send className="h-4 w-4" />
                        </Button>
                    </form>
                </div>
                
                {resolutionFormComponent && resolutionFormComponent(messages)}

                {isRaiser && list.dispute.status === 'Negotiating' && (
                     <>
                        <Separator />
                        <div className="flex flex-col sm:flex-row gap-4 justify-end">
                            <Button variant="outline" onClick={() => handleAction('Resolved')} disabled={actionLoading}>
                                {actionLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Mark as Resolved
                            </Button>
                            <Button variant="destructive" onClick={() => handleAction('Awaiting Admin')} disabled={actionLoading}>
                                 {actionLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Escalate to Admin
                            </Button>
                        </div>
                    </>
                )}
            </CardContent>
        </Card>
    );
}
