'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Slider } from '@/components/ui/slider';
import { useToast } from '@/hooks/use-toast';
import { updateGlobalSettings } from '@/lib/firebase/settings';
import type { AppSettings } from '@/lib/types';
import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';

const settingsSchema = z.object({
  commissionRate: z.number().min(0).max(100),
  agentSplit: z.number().min(0).max(100),
});

export function SettingsForm({ settings }: { settings: AppSettings }) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  
  const defaultValues = {
    commissionRate: settings.commission.defaultRate,
    agentSplit: settings.commission.agentSplit,
  };

  const form = useForm<z.infer<typeof settingsSchema>>({
    resolver: zodResolver(settingsSchema),
    defaultValues,
  });

  const commissionRate = form.watch('commissionRate');
  const agentSplit = form.watch('agentSplit');
  const platformSplit = 100 - agentSplit;


  async function onSubmit(values: z.infer<typeof settingsSchema>) {
    setLoading(true);

    try {
      const newSettings: AppSettings = {
        commission: {
          defaultRate: values.commissionRate,
          agentSplit: values.agentSplit,
        }
      };
      await updateGlobalSettings(newSettings);

      toast({
        title: "Settings updated successfully!",
        description: "Your changes have been saved.",
      });
    } catch (error) {
      console.error('Error updating settings:', error);
      toast({
        variant: 'destructive',
        title: 'Error updating settings',
        description: 'An unexpected error occurred. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  }
  
  const hasChanges = JSON.stringify(form.getValues()) !== JSON.stringify(defaultValues);

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8 max-w-2xl">
        
        <FormField
          control={form.control}
          name="commissionRate"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Default Commission Rate: {field.value}%</FormLabel>
              <FormControl>
                <Slider
                  min={0}
                  max={50}
                  step={1}
                  value={[field.value]}
                  onValueChange={(vals) => field.onChange(vals[0])}
                />
              </FormControl>
              <FormDescription>
                The default percentage charged as commission on a completed job's budget.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="agentSplit"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Commission Split</FormLabel>
               <FormControl>
                 <Slider
                  min={0}
                  max={100}
                  step={5}
                  value={[field.value]}
                  onValueChange={(vals) => field.onChange(vals[0])}
                />
              </FormControl>
              <FormDescription>
                The percentage of the total commission that goes to the Agent vs. the Platform.
              </FormDescription>
              <div className="flex justify-between font-medium text-sm mt-2">
                  <span>Agent Gets: {agentSplit}%</span>
                  <span>Platform Gets: {platformSplit}%</span>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <Button type="submit" disabled={loading || !hasChanges}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Changes
        </Button>
      </form>
    </Form>
  );
}
