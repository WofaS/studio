
'use client';
import type { SupportTicket } from '@/lib/types';
import { useAuth } from '@/hooks/use-auth';
import { Loader2, Wand2, Paperclip, Image as ImageIcon, File, X, UserCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { format, formatRelative } from 'date-fns';
import { Button } from './ui/button';
import { Avatar, AvatarFallback } from './ui/avatar';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/accordion';
import { Separator } from './ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Textarea } from './ui/textarea';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { suggestReply } from '@/ai/flows/suggest-reply-flow';
import { Input } from './ui/input';
import { Progress } from './ui/progress';

type TicketWithUserData = SupportTicket & {
    userName?: string;
    userEmail?: string;
    userRole?: 'Shopper' | 'Agent' | 'Admin';
}

type TicketAccordionProps = {
  tickets: TicketWithUserData[];
  onStatusChange?: (ticketId: string, newStatus: SupportTicket['status']) => void;
  onReply?: (ticketId: string, replyText: string, files: FileList | null, onProgress: (progress: number) => void) => Promise<void>;
};

function formatDate(timestamp: any) {
    if (!timestamp) return 'N/A';
    const date = typeof timestamp === 'number' 
        ? new Date(timestamp) 
        : new Date(timestamp.seconds * 1000);
    return format(date, "MMM d, yyyy");
}
function formatDateTime(timestamp: any) {
  if (!timestamp) return '...';
  const date = typeof timestamp === 'number'
      ? new Date(timestamp)
      : new Date(timestamp.seconds * 1000);
  return formatRelative(date, new Date());
}

function MediaPreview({ url }: { url: string }) {
    const isImage = /\.(jpg|jpeg|png|gif)$/i.test(url) || url.includes('image');

    return (
        <div className="mt-2">
            {isImage ? (
                <a href={url} target="_blank" rel="noopener noreferrer">
                    <img src={url} alt="Attachment" className="max-w-xs rounded-md" />
                </a>
            ) : (
                <a href={url} target="_blank" rel="noopener noreferrer" className="text-primary underline flex items-center gap-2">
                    <File className="h-4 w-4" />
                    View Attachment
                </a>
            )}
        </div>
    );
}

function TicketConversation({ ticket, onStatusChange, onReply }: { ticket: TicketWithUserData, onStatusChange?: TicketAccordionProps['onStatusChange'], onReply?: TicketAccordionProps['onReply']}) {
  const { toast } = useToast();
  const [reply, setReply] = useState('');
  const [attachments, setAttachments] = useState<FileList | null>(null);
  const [previews, setPreviews] = useState<string[]>([]);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [replyLoading, setReplyLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);
  const { user, userProfile } = useAuth();
  const isAdmin = userProfile?.role === 'Admin';
  const isTicketOwner = user?.uid === ticket.userId;
  const canReply = (isAdmin || isTicketOwner) && ticket.status !== 'Closed' && onReply;


  const handleSuggestReply = async () => {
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
    if (!reply.trim() || !onReply) return;
    setReplyLoading(true);
    setUploadProgress(null);
    try {
        await onReply(ticket.id, reply, attachments, (progress) => {
            if(attachments && attachments.length > 0) {
                setUploadProgress(progress);
            }
        });
        setReply('');
        setAttachments(null);
        setPreviews([]);
    } catch (error) {
        // Error toast is handled in the parent component
    } finally {
        setReplyLoading(false);
        setUploadProgress(null);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    setAttachments(files);
    if(files) {
        const filePreviews = Array.from(files).map(file => URL.createObjectURL(file));
        setPreviews(filePreviews);
    } else {
        setPreviews([]);
    }
  }
  
  const handleRemoveAttachment = (indexToRemove: number) => {
    if (!attachments) return;
    const newAttachments = Array.from(attachments).filter((_, index) => index !== indexToRemove);
    const newPreviews = previews.filter((_, index) => index !== indexToRemove);

    const dataTransfer = new DataTransfer();
    newAttachments.forEach(file => dataTransfer.items.add(file));
    setAttachments(dataTransfer.files.length > 0 ? dataTransfer.files : null);
    setPreviews(newPreviews);
  }

  const handleStatusChange = async (newStatus: SupportTicket['status']) => {
    if (!onStatusChange) return;
    setStatusLoading(true);
    try {
        await onStatusChange(ticket.id, newStatus);
    } catch (error) {
        // Error handled by caller
    } finally {
        setStatusLoading(false);
    }
  }

  const allMessages = [
    { 
        senderName: isAdmin && ticket.userName ? ticket.userName : (isTicketOwner ? 'You' : ticket.userName), 
        message: ticket.message, 
        createdAt: ticket.createdAt,
        mediaUrls: ticket.mediaUrls || [],
        senderRole: ticket.userRole || 'Shopper',
        senderId: ticket.userId
    },
    ...(ticket.responses || []).map(r => ({
        senderName: r.senderId === user?.uid ? "You" : r.senderName,
        message: r.message,
        createdAt: r.createdAt,
        mediaUrls: r.mediaUrls || [],
        senderRole: r.senderRole,
        senderId: r.senderId,
    }))
  ].sort((a, b) => (a.createdAt as number) - (b.createdAt as number));

  return (
    <div className="flex flex-col gap-6 pt-2">
        {/* Conversation */}
        <div className="space-y-4">
            <h3 className="font-semibold text-sm">Conversation</h3>
            <div className="space-y-4 max-h-96 overflow-y-auto pr-2 border rounded-md p-4 bg-muted/50">
                {allMessages.length > 0 ? (
                    allMessages.map((res, index) => (
                        <div key={index} className={cn("flex gap-3", res.senderId === user?.uid ? 'justify-end' : 'items-start')}>
                             {res.senderId !== user?.uid && (
                                <Avatar className="h-8 w-8">
                                    <AvatarFallback>{res.senderName?.charAt(0)}</AvatarFallback>
                                </Avatar>
                            )}
                            <div className={cn("flex-1 rounded-md p-3 max-w-lg", res.senderId === user?.uid ? 'bg-secondary text-secondary-foreground' : (res.senderRole === 'Admin' ? 'bg-background border' : 'bg-background') )}>
                                <div className="flex items-center justify-between">
                                    <div className="font-semibold text-sm flex items-center gap-2">
                                        {res.senderName}
                                        {res.senderRole === 'Admin' && <Badge variant="outline" className="text-xs bg-background"><UserCheck className="w-3 h-3 mr-1" /> Admin</Badge>}
                                    </div>
                                    <p className="text-xs text-muted-foreground">{formatDateTime(res.createdAt)}</p>
                                </div>
                                <p className="text-sm mt-1 whitespace-pre-wrap">{res.message}</p>
                                <div className="flex flex-wrap gap-2 mt-2">
                                    {res.mediaUrls?.map(url => <MediaPreview key={url} url={url} />)}
                                </div>
                            </div>
                            {res.senderId === user?.uid && (
                                <Avatar className="h-8 w-8">
                                    <AvatarFallback>Y</AvatarFallback>
                                </Avatar>
                            )}
                        </div>
                    ))
                ) : (
                    <p className="text-sm text-muted-foreground text-center py-4">No messages yet.</p>
                )}
            </div>
        </div>

        {/* Reply and actions */}
        <div className="space-y-4">
            {canReply && (
                <>
                    <Separator />
                    <div className="space-y-2">
                        <div className="flex justify-between items-center">
                            <h3 className="font-semibold text-sm">Your Reply</h3>
                            {isAdmin && (
                                <Button variant="outline" size="sm" onClick={handleSuggestReply} disabled={aiLoading}>
                                    {aiLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
                                    Suggest
                                </Button>
                            )}
                        </div>
                        <Textarea
                            placeholder="Type your response here..."
                            rows={5}
                            value={reply}
                            onChange={(e) => setReply(e.target.value)}
                        />
                        <div className="space-y-2">
                            <Input id={`file-upload-${ticket.id}`} type="file" multiple accept="image/*" className="sr-only" onChange={handleFileChange} />
                            <Button asChild variant="outline" size="sm">
                                <label htmlFor={`file-upload-${ticket.id}`}>
                                <Paperclip className="mr-2 h-4 w-4" /> Attach Images
                                </label>
                            </Button>
                            {previews.length > 0 && (
                                <div className="flex flex-wrap gap-2 mt-2">
                                   {previews.map((previewUrl, index) => (
                                       <div key={index} className="relative">
                                            <img src={previewUrl} alt={`preview ${index}`} className="h-20 w-20 object-cover rounded-md" />
                                            <button 
                                                type="button" 
                                                onClick={() => handleRemoveAttachment(index)}
                                                className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground rounded-full p-0.5"
                                            >
                                                <X className="h-3 w-3" />
                                            </button>
                                       </div>
                                    ))}
                                </div>
                            )}
                        </div>
                        {uploadProgress !== null && (
                            <div className="space-y-1">
                                <Progress value={uploadProgress} />
                                <p className="text-xs text-muted-foreground text-center">{uploadProgress.toFixed(0)}% uploaded</p>
                            </div>
                        )}
                         <div className="flex justify-end">
                            <Button onClick={handleSendReply} disabled={replyLoading || !reply.trim()} className="w-fit">
                                {replyLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Send Reply
                            </Button>
                        </div>
                    </div>
                </>
            )}
            
            {isAdmin && onStatusChange && (
                <>
                    <Separator />
                    <div className="space-y-2">
                        <h3 className="font-semibold text-sm">Ticket Status</h3>
                        {statusLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : (
                            <Select value={ticket.status} onValueChange={handleStatusChange}>
                                <SelectTrigger className="w-full md:w-1/3">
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
                </>
            )}
        </div>
    </div>
  )
}


export function TicketAccordion({ tickets: initialTickets, onStatusChange, onReply }: TicketAccordionProps) {
  const { user, userProfile } = useAuth();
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
    <Accordion type="single" collapsible className="w-full space-y-2">
      {initialTickets.map((ticket) => (
         <AccordionItem value={ticket.id} key={ticket.id} className="border rounded-lg overflow-hidden bg-muted/20">
            <AccordionTrigger className="p-4 hover:no-underline hover:bg-muted/50 transition-colors">
                <div className="grid grid-cols-12 items-center gap-4 w-full text-left">
                     {isAdmin && ticket.userName && (
                        <div className="col-span-12 md:col-span-4 flex items-center gap-3">
                            <Avatar>
                                <AvatarFallback>{ticket.userName?.charAt(0) ?? 'U'}</AvatarFallback>
                            </Avatar>
                            <div>
                                <div className="font-semibold truncate">{ticket.userName}</div>
                                <div className="text-xs text-muted-foreground truncate">{ticket.userEmail}</div>
                            </div>
                        </div>
                    )}
                     <div className={cn("col-span-12 md:col-span-5", !isAdmin && "md:col-span-8")}>
                        <p className="font-medium truncate" title={ticket.subject}>{ticket.subject}</p>
                        <p className="text-xs text-muted-foreground">
                            Opened: {formatDate(ticket.createdAt)}
                        </p>
                    </div>
                    <div className="col-span-12 md:col-span-2 flex justify-start md:justify-center">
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
                </div>
            </AccordionTrigger>
            <AccordionContent className="p-4 pt-0 border-t bg-background">
                <TicketConversation ticket={ticket} onStatusChange={onStatusChange} onReply={onReply} />
            </AccordionContent>
         </AccordionItem>
      ))}
    </Accordion>
  );
}
