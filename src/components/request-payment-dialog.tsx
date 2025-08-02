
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
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import type { ShoppingList, AgentPaymentDetails } from '@/lib/types';
import { requestPayment } from '@/lib/firebase/firestore';
import { useAuth } from '@/hooks/use-auth';


const requestSchema = z.object({
  momoNumber: z.string().min(10, 'Please enter a valid phone number.'),
  network: z.enum(['MTN', 'Telecel', 'AT', 'G-Money'], { required_error: 'Please select a network.'}),
  accountName: z.string().min(3, 'Please enter the account name.'),
});

type RequestPaymentDialogProps = {
  list: ShoppingList;
  type: 'budget' | 'commission';
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: (updatedList: ShoppingList) => void;
};

export function RequestPaymentDialog({
  list,
  type,
  open,
  onOpenChange,
  onSuccess,
}: RequestPaymentDialogProps) {
  const { toast } = useToast();
  const { userProfile } = useAuth();
  const [loading, setLoading] = useState(false);

  const form = useForm<z.infer<typeof requestSchema>>({
    resolver: zodResolver(requestSchema),
    defaultValues: {
        accountName: userProfile?.displayName ?? '',
        momoNumber: '',
        network: undefined,
    }
  });

  const amount = type === 'budget' ? list.budget : list.budget * (list.commissionRate / 100);
  const title = `Request ${type === 'budget' ? 'Budget' : 'Commission'} Payment`;
  const description = `Enter your Mobile Money details to request payment of GH₵${amount.toFixed(2)} for the list "${list.listName}".`;


  const onSubmit = async (values: z.infer<typeof requestSchema>) => {
    setLoading(true);
    try {
      const paymentDetails: AgentPaymentDetails = {
        momoNumber: values.momoNumber,
        network: values.network,
        accountName: values.accountName,
      };

      await requestPayment(list.id, type, paymentDetails);

      const paymentKey = type === 'budget' ? 'budgetPayment' : 'commissionPayment';
      const updatedList: ShoppingList = {
        ...list,
        [paymentKey]: {
            ...(list as any)[paymentKey],
            requested: true,
            agentPaymentDetails: paymentDetails,
        }
      };
      
      onSuccess(updatedList);

      toast({
        title: 'Payment Requested!',
        description: 'The shopper has been notified to make the payment.',
      });
      onOpenChange(false);
      form.reset();

    } catch (error: any) {
      console.error('Error requesting payment:', error);
      toast({
        variant: 'destructive',
        title: 'Request Failed',
        description: error.message || 'Could not request payment. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
             <FormField
              control={form.control}
              name="accountName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Account Name</FormLabel>
                  <FormControl>
                    <Input placeholder="Your full name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="momoNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Mobile Money Number</FormLabel>
                  <FormControl>
                    <Input type="tel" placeholder="e.g., 024xxxxxxx" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="network"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Network</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select a network" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="MTN">MTN Mobile Money</SelectItem>
                      <SelectItem value="Telecel">Telecel Cash</SelectItem>
                      <SelectItem value="AT">AT Money</SelectItem>
                      <SelectItem value="G-Money">G-Money</SelectItem>
                    </SelectContent>
                  </Select>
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
                Send Request
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
