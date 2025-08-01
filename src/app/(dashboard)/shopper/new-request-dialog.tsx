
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
import { createShoppingRequest } from '@/lib/firebase/firestore';
import { Loader2 } from 'lucide-react';
import type { ShoppingRequest } from '@/lib/types';

const requestSchema = z.object({
  item: z.string().min(3, 'Item name must be at least 3 characters.'),
  description: z.string().min(10, 'Description must be at least 10 characters.'),
  budget: z.coerce.number().min(0, 'Budget must be a positive number.'),
});

type NewRequestDialogProps = {
  children: React.ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: (newRequest: ShoppingRequest) => void;
};

export function NewRequestDialog({
  children,
  open,
  onOpenChange,
  onSuccess,
}: NewRequestDialogProps) {
  const { toast } = useToast();
  const { user, userProfile } = useAuth();
  const [loading, setLoading] = useState(false);

  const form = useForm<z.infer<typeof requestSchema>>({
    resolver: zodResolver(requestSchema),
    defaultValues: {
      item: '',
      description: '',
      budget: 0,
    },
  });

  const onSubmit = async (values: z.infer<typeof requestSchema>) => {
    if (!user || !userProfile) {
      toast({
        variant: 'destructive',
        title: 'Authentication Error',
        description: 'You must be logged in to create a request.',
      });
      return;
    }
    setLoading(true);

    try {
      const newRequestData = {
        ...values,
        shopperId: user.uid,
        shopperName: userProfile.displayName || 'Unknown Shopper',
        status: 'Pending' as const,
      };
      
      const newRequestId = await createShoppingRequest(newRequestData);

      // We don't have the server timestamp here, so we use Date.now() for the optimistic update
      const createdRequest: ShoppingRequest = {
        ...newRequestData,
        id: newRequestId,
        createdAt: Date.now(),
      };
      
      toast({
        title: 'Request Submitted!',
        description: 'Your new shopping request has been created.',
      });

      onSuccess(createdRequest);
      form.reset();
      onOpenChange(false);
    } catch (error) {
      console.error('Error creating request:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not create your request. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Create New Shopping Request</DialogTitle>
          <DialogDescription>
            Fill in the details below. An agent will be assigned to your request shortly.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="item"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Item Name</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., Nike Air Max 90" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Item Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="e.g., Color: Bacon, Size: 10, any specific details"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="budget"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Budget ($)</FormLabel>
                  <FormControl>
                    <Input type="number" placeholder="e.g., 300" {...field} />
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
                Submit Request
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
