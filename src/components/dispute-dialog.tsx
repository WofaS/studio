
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
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { raiseDispute } from '@/lib/firebase/firestore';
import { Loader2 } from 'lucide-react';
import type { ShoppingList } from '@/lib/types';


const disputeSchema = z.object({
  reason: z.string().min(20, 'Please provide a detailed reason (at least 20 characters).'),
});

type DisputeDialogProps = {
  list: ShoppingList;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
};

export function DisputeDialog({
  list,
  open,
  onOpenChange,
  onSuccess,
}: DisputeDialogProps) {
  const { toast } = useToast();
  const { userProfile } = useAuth();
  const [loading, setLoading] = useState(false);

  const form = useForm<z.infer<typeof disputeSchema>>({
    resolver: zodResolver(disputeSchema),
    defaultValues: { reason: '' }
  });

  const onSubmit = async (values: z.infer<typeof disputeSchema>) => {
    if (!userProfile) return;
    setLoading(true);
    try {
      await raiseDispute(list.id, values.reason, userProfile.role);
      toast({
        title: 'Dispute Raised',
        description: 'The dispute is now in the negotiation phase. Please use the dispute chat to communicate.',
      });
      onSuccess();
      onOpenChange(false);
      form.reset();
    } catch (error: any) {
      console.error('Error raising dispute:', error);
      toast({
        variant: 'destructive',
        title: 'Action Failed',
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Raise a Dispute for "{list.listName}"</DialogTitle>
          <DialogDescription>
            Please explain why you are raising this dispute. This will be visible to the other party and to administrators.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reason for Dispute</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={5}
                      placeholder="e.g., The agent has not responded in 48 hours, the items delivered were incorrect..."
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline" disabled={loading}>
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Submit Dispute
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
