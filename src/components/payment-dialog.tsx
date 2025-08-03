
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
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useToast } from '@/hooks/use-toast';
import { Loader2, ReceiptText, Type, Image as ImageIcon } from 'lucide-react';
import type { ShoppingList, ShopperPaymentProof } from '@/lib/types';
import { submitPaymentProof } from '@/lib/firebase/firestore';
import Image from 'next/image';
import { Progress } from './ui/progress';
import { Card } from './ui/card';


const paymentSchema = z.object({
  proofType: z.enum(['image', 'transaction_id', 'message'], {
    required_error: "You must select a proof type.",
  }),
  proofValue: z.union([z.instanceof(FileList).optional(), z.string().optional()]),
}).refine(data => {
    if (data.proofType === 'image') {
        return data.proofValue instanceof FileList && data.proofValue.length > 0;
    }
    return typeof data.proofValue === 'string' && data.proofValue.trim().length > 0;
}, {
    message: "Please provide the required proof.",
    path: ["proofValue"],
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
    defaultValues: {
        proofType: 'transaction_id',
        proofValue: "",
    }
  });

  const proofType = form.watch('proofType');
  
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setPreview(URL.createObjectURL(file));
      form.setValue('proofValue', event.target.files as FileList);
      form.clearErrors('proofValue');
    } else {
      setPreview(null);
      form.setValue('proofValue', undefined);
    }
  };
  
  const commissionAmount = list.budget * (list.commissionRate / 100);
  const amount = type === 'budget' ? list.budget : commissionAmount;
  const paymentDetails = type === 'budget' ? list.budgetPayment?.agentPaymentDetails : list.commissionPayment?.agentPaymentDetails;

  const title = `Pay ${type === 'budget' ? 'Budget' : 'Commission'}`;

  const onSubmit = async (values: z.infer<typeof paymentSchema>) => {
    setLoading(true);
    setUploadProgress(null);
    try {
      const proof: ShopperPaymentProof = {
          type: values.proofType,
          value: values.proofValue as any, // The value will be either FileList or string
      }

      await submitPaymentProof(list.id, type, proof, (progress) => {
        if (values.proofType === 'image') {
            setUploadProgress(progress);
        }
      });

      toast({
        title: 'Payment Submitted!',
        description: 'The agent has been notified to confirm your payment.',
      });
      onSuccess();
      onOpenChange(false);
      form.reset();
      setPreview(null);
    } catch (error: any) {
      console.error('Error submitting payment:', error);
      toast({
        variant: 'destructive',
        title: 'Submission Failed',
        description: error.message || 'Could not submit your payment proof. Please try again.',
      });
    } finally {
      setLoading(false);
      setUploadProgress(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
        if (!isOpen) {
            form.reset();
            setPreview(null);
            setUploadProgress(null);
        }
        onOpenChange(isOpen);
    }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
           <DialogDescription>
            Submit proof of payment for GH₵{amount.toFixed(2)}. The agent has provided the following details for payment:
          </DialogDescription>
            {paymentDetails ? (
                <div className="pt-2">
                    <Card className="bg-secondary/50 p-3 text-sm">
                        <p><strong>Account Name:</strong> {paymentDetails.accountName}</p>
                        <p><strong>MoMo Number:</strong> {paymentDetails.momoNumber}</p>
                        <p><strong>Network:</strong> {paymentDetails.network}</p>
                    </Card>
                </div>
            ) : (
                 <p className="text-sm text-destructive">Agent has not provided payment details yet.</p>
            )}
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">

            <FormField
              control={form.control}
              name="proofType"
              render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormLabel>Select Proof Type</FormLabel>
                   <FormControl>
                    <RadioGroup
                      onValueChange={(value) => {
                          field.onChange(value);
                          form.setValue('proofValue', ''); // Reset proof value on type change
                          setPreview(null);
                      }}
                      defaultValue={field.value}
                      className="grid grid-cols-3 gap-2"
                    >
                      <FormItem className="flex items-center space-x-2 space-y-0">
                        <FormControl>
                            <RadioGroupItem value="transaction_id" id="tid" className="peer sr-only" />
                        </FormControl>
                        <FormLabel htmlFor="tid" className="w-full text-center flex items-center justify-center gap-2 rounded-md border-2 border-muted bg-popover p-2 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary">
                            <ReceiptText /> ID
                        </FormLabel>
                      </FormItem>
                      <FormItem className="flex items-center space-x-2 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="message" id="msg" className="peer sr-only" />
                        </FormControl>
                         <FormLabel htmlFor="msg" className="w-full text-center flex items-center justify-center gap-2 rounded-md border-2 border-muted bg-popover p-2 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary">
                            <Type /> Message
                        </FormLabel>
                      </FormItem>
                       <FormItem className="flex items-center space-x-2 space-y-0">
                        <FormControl>
                          <RadioGroupItem value="image" id="img" className="peer sr-only" />
                        </FormControl>
                         <FormLabel htmlFor="img" className="w-full text-center flex items-center justify-center gap-2 rounded-md border-2 border-muted bg-popover p-2 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary">
                            <ImageIcon /> Image
                        </FormLabel>
                      </FormItem>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="proofValue"
              render={({ field: { onChange, value, ...fieldProps } }) => (
                <FormItem>
                  <FormLabel>
                    {proofType === 'image' && "Upload Image"}
                    {proofType === 'transaction_id' && "Transaction ID"}
                    {proofType === 'message' && "Payment Message"}
                  </FormLabel>
                  <FormControl>
                      <div>
                      {proofType === 'image' && (
                          <Input
                              type="file"
                              accept="image/*"
                              onChange={handleFileChange}
                              disabled={loading}
                          />
                      )}
                      {proofType === 'transaction_id' && (
                           <Input
                              placeholder="Enter the transaction ID"
                              onChange={onChange}
                              value={typeof value === 'string' ? value : ''}
                              {...fieldProps}
                              disabled={loading}
                          />
                      )}
                       {proofType === 'message' && (
                           <Textarea
                              placeholder="Paste the full payment confirmation message here."
                              rows={4}
                              onChange={onChange}
                              value={typeof value === 'string' ? value : ''}
                              {...fieldProps}
                              disabled={loading}
                          />
                      )}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {preview && proofType === 'image' && (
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
              <Button type="submit" disabled={loading || !paymentDetails}>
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
