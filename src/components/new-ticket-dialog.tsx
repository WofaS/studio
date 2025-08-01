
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
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { createSupportTicket } from '@/lib/firebase/firestore';
import { Loader2 } from 'lucide-react';
import type { SupportTicket } from '@/lib/types';

const ticketSchema = z.object({
  subject: z.string().min(5, 'Subject must be at least 5 characters.'),
  message: z.string().min(20, 'Message must be at least 20 characters.'),
});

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

    try {
        const newTicketData = {
            ...values,
            userId: user.uid,
            status: 'Open' as const,
        };
        
        const newTicketId = await createSupportTicket(newTicketData);

        const createdTicket: SupportTicket = {
            ...newTicketData,
            id: newTicketId,
            createdAt: Date.now(),
        };
        
        toast({
            title: 'Ticket Submitted!',
            description: 'Our team will get back to you shortly.',
        });
        onSuccess(createdTicket);
        onOpenChange(false);
        form.reset();

    } catch (error) {
      console.error('Error creating ticket:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not create your support ticket. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
        {children && <DialogTrigger asChild>{children}</DialogTrigger>}
        <DialogContent className="sm:max-w-xl">
            <DialogHeader>
                <DialogTitle>Create a New Support Ticket</DialogTitle>
                <DialogDescription>
                    Describe your issue and our support team will get back to you.
                </DialogDescription>
            </DialogHeader>
            <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                    control={form.control}
                    name="subject"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Subject</FormLabel>
                        <FormControl>
                        <Input placeholder="e.g., Issue with my last order" {...field} />
                        </FormControl>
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
