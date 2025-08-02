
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
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import type { ShoppingList } from '@/lib/types';
import { submitPaymentProof } from '@/lib/firebase/firestore';
import Image from 'next/image';
import { Progress } from './ui/progress';


const paymentSchema = z.object({
  proof: z.instanceof(FileList).refine(files => files.length > 0, 'Proof of payment is required.'),
});

type PaymentDialogProps = {
  list: ShoppingList;
  type: 'budget' | 'commission';
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
};

export function PaymentDialog({
  list,
  type,
  open,
  onOpenChange,
  onSuccess,
}: PaymentDialogProps) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);


  const form = useForm<z.infer<typeof paymentSchema>>({
    resolver: zodResolver(paymentSchema),
  });

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setPreview(URL.createObjectURL(file));
      form.setValue('proof', event.target.files as FileList);
      form.clearErrors('proof');
    }
  };
  
  const commissionAmount = list.budget * (list.commissionRate / 100);
  const amount = type === 'budget' ? list.budget : commissionAmount;
  const title = `Pay ${type === 'budget' ? 'Budget' : 'Commission'}`;
  const description = `Upload proof of payment for GH₵${amount.toFixed(2)} for the list "${list.listName}".`;

  const onSubmit = async (values: z.infer<typeof paymentSchema>) => {
    setLoading(true);
    setUploadProgress(0);
    try {
      const file = values.proof[0];
      await submitPaymentProof(list.id, type, file, (progress) => {
        setUploadProgress(progress);
      });

      toast({
        title: 'Payment Submitted!',
        description: 'The agent has been notified to confirm your payment.',
      });
      onSuccess();
      onOpenChange(false);
      form.reset();
      setPreview(null);
    } catch (error) {
      console.error('Error submitting payment:', error);
      toast({
        variant: 'destructive',
        title: 'Submission Failed',
        description: 'Could not submit your payment proof. Please try again.',
      });
    } finally {
      setLoading(false);
      setUploadProgress(null);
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
              name="proof"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Proof of Payment (Image only)</FormLabel>
                  <FormControl>
                    <Input
                      type="file"
                      accept="image/*"
                      onChange={handleFileChange}
                      disabled={loading}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {preview && (
              <div className="relative w-full aspect-video rounded-md overflow-hidden border">
                <Image src={preview} alt="Payment proof preview" layout="fill" objectFit="contain" />
              </div>
            )}

            {uploadProgress !== null && (
                 <div className="space-y-1">
                    <Progress value={uploadProgress} />
                    <p className="text-xs text-muted-foreground text-center">{uploadProgress.toFixed(0)}% uploaded</p>
                </div>
            )}

            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline" disabled={loading}>
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Submit Payment
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
