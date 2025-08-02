
'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
  DialogClose,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { createSupportTicket } from '@/lib/firebase/firestore';
import { Loader2, Check, ChevronsUpDown, Paperclip, X, ImageIcon } from 'lucide-react';
import type { SupportTicket } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';

const ticketSchema = z.object({
  subject: z.string().min(5, 'Subject must be at least 5 characters.'),
  message: z.string().min(20, 'Message must be at least 20 characters.'),
});

const suggestedSubjects = [
    { value: "issue with a shopping list", label: "Issue with a shopping list" },
    { value: "problem with an agent", label: "Problem with an Agent" },
    { value: "payment inquiry", label: "Payment Inquiry" },
    { value: "account access issue", label: "Account Access Issue" },
    { value: "bug report", label: "Bug Report" },
    { value: "general feedback", label: "General Feedback" },
]

type NewTicketDialogProps = {
  children?: React.ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: (ticket: SupportTicket) => void;
};

export function NewTicketDialog({
  children,
  open,
  onOpenChange,
  onSuccess,
}: NewTicketDialogProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [attachments, setAttachments] = useState<FileList | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);


  const form = useForm<z.infer<typeof ticketSchema>>({
    resolver: zodResolver(ticketSchema),
    defaultValues: {
      subject: '',
      message: '',
    },
  });

  const onSubmit = async (values: z.infer<typeof ticketSchema>) => {
    if (!user) {
      toast({
        variant: 'destructive',
        title: 'Authentication Error',
        description: 'You must be logged in to create a support ticket.',
      });
      return;
    }
    setLoading(true);
    setUploadProgress(null);

    try {
        const newTicketData = {
            ...values,
            userId: user.uid,
            status: 'Open' as const,
        };
        
        const newTicketId = await createSupportTicket(newTicketData, attachments, (progress) => {
            if (attachments && attachments.length > 0) {
                setUploadProgress(progress);
            }
        });

        const createdTicket: SupportTicket = {
            ...newTicketData,
            id: newTicketId,
            createdAt: Date.now(),
            mediaUrls: [], // Placeholder, actual URLs are on the server
        };
        
        toast({
            title: 'Ticket Submitted!',
            description: 'Our team will get back to you shortly.',
        });
        onSuccess(createdTicket);
        onOpenChange(false);
        form.reset();
        setAttachments(null);

    } catch (error) {
      console.error('Error creating ticket:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not create your support ticket. Please try again.',
      });
    } finally {
      setLoading(false);
      setUploadProgress(null);
    }
  };
  
  const handleRemoveAttachment = (fileName: string) => {
    if (!attachments) return;
    const newAttachments = Array.from(attachments).filter(file => file.name !== fileName);
    const dataTransfer = new DataTransfer();
    newAttachments.forEach(file => dataTransfer.items.add(file));
    setAttachments(dataTransfer.files.length > 0 ? dataTransfer.files : null);
  }


  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
        {children && <DialogTrigger asChild>{children}</DialogTrigger>}
        <DialogContent className="sm:max-w-xl">
            <DialogHeader>
                <DialogTitle>Create a New Support Ticket</DialogTitle>
                <DialogDescription>
                    Describe your issue and our support team will get back to you. Attach any relevant files.
                </DialogDescription>
            </DialogHeader>
            <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="subject"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Subject</FormLabel>
                      <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              role="combobox"
                              className={cn(
                                "w-full justify-between",
                                !field.value && "text-muted-foreground"
                              )}
                            >
                              {field.value
                                ? suggestedSubjects.find(
                                    (s) => s.value === field.value
                                  )?.label ?? field.value
                                : "Select or type a subject"}
                              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                          <Command>
                            <CommandInput 
                              placeholder="Search subjects or type a custom one..."
                              onValueChange={(searchValue) => {
                                // Allow custom values
                                if (!suggestedSubjects.some(s => s.label.toLowerCase().includes(searchValue.toLowerCase()))) {
                                    field.onChange(searchValue);
                                }
                              }}
                            />
                            <CommandList>
                                <CommandEmpty>No subject found.</CommandEmpty>
                                <CommandGroup>
                                {suggestedSubjects.map((s) => (
                                    <CommandItem
                                        value={s.value}
                                        key={s.value}
                                        onSelect={(currentValue) => {
                                            form.setValue("subject", currentValue);
                                            setPopoverOpen(false);
                                        }}
                                    >
                                    <Check
                                        className={cn(
                                        "mr-2 h-4 w-4",
                                        s.value === field.value
                                            ? "opacity-100"
                                            : "opacity-0"
                                        )}
                                    />
                                    {s.label}
                                    </CommandItem>
                                ))}
                                </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                    control={form.control}
                    name="message"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>Message</FormLabel>
                            <FormControl>
                                <Textarea rows={6} placeholder="Please provide as much detail as possible..." {...field} />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                
                <FormItem>
                    <FormLabel>Attachments (Images only)</FormLabel>
                    <FormControl>
                        <Input id="file-upload" type="file" multiple accept="image/*" onChange={(e) => setAttachments(e.target.files)} />
                    </FormControl>
                     {attachments && (
                        <div className="flex flex-wrap gap-2 mt-2">
                           {Array.from(attachments).map(file => (
                               <Badge key={file.name} variant="secondary" className="flex items-center gap-1">
                                    {file.type.startsWith('image/') && <ImageIcon className="h-3 w-3" />}
                                    <span className="truncate max-w-[100px]">{file.name}</span>
                                    <button type="button" onClick={() => handleRemoveAttachment(file.name)}><X className="h-3 w-3" /></button>
                                </Badge>
                            ))}
                        </div>
                    )}
                </FormItem>

                 {uploadProgress !== null && (
                    <div className="space-y-1">
                        <Progress value={uploadProgress} />
                        <p className="text-xs text-muted-foreground text-center">{uploadProgress.toFixed(0)}% uploaded</p>
                    </div>
                )}


                <DialogFooter>
                    <DialogClose asChild>
                        <Button type="button" variant="outline">
                        Cancel
                        </Button>
                    </DialogClose>
                    <Button type="submit" disabled={loading}>
                        {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Submit Ticket
                    </Button>
                </DialogFooter>
            </form>
            </Form>
        </DialogContent>
    </Dialog>
  );
}
