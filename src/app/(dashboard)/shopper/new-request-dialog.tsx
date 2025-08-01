
'use client';

import { useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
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
import { createShoppingList } from '@/lib/firebase/firestore';
import { Loader2, PlusCircle, Trash2 } from 'lucide-react';
import type { ShoppingList, ShoppingListItem } from '@/lib/types';
import { Separator } from '@/components/ui/separator';

const generateUniqueId = () => `id_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

const listItemSchema = z.object({
  id: z.string(),
  name: z.string().min(2, 'Item name must be at least 2 characters.'),
  description: z.string().optional(),
});

const listSchema = z.object({
  listName: z.string().min(3, 'List name must be at least 3 characters.'),
  budget: z.coerce.number().min(0, 'Budget must be a positive number.'),
  items: z.array(listItemSchema).min(1, 'You must add at least one item.'),
});

type NewListDialogProps = {
  children: React.ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: (newList: ShoppingList) => void;
};

export function NewListDialog({
  children,
  open,
  onOpenChange,
  onSuccess,
}: NewListDialogProps) {
  const { toast } = useToast();
  const { user, userProfile } = useAuth();
  const [loading, setLoading] = useState(false);

  const form = useForm<z.infer<typeof listSchema>>({
    resolver: zodResolver(listSchema),
    defaultValues: {
      listName: '',
      budget: 0,
      items: [{ id: generateUniqueId(), name: '', description: '' }],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  });


  const onSubmit = async (values: z.infer<typeof listSchema>) => {
    if (!user || !userProfile) {
      toast({
        variant: 'destructive',
        title: 'Authentication Error',
        description: 'You must be logged in to create a list.',
      });
      return;
    }
    setLoading(true);

    try {
      const newListData = {
        ...values,
        shopperId: user.uid,
        shopperName: userProfile.displayName || 'Unknown Shopper',
        status: 'Pending' as const,
      };
      
      const newListId = await createShoppingList(newListData);

      const createdList: ShoppingList = {
        ...newListData,
        id: newListId,
        createdAt: Date.now(),
      };
      
      toast({
        title: 'List Submitted!',
        description: 'Your new shopping list has been created.',
      });

      onSuccess(createdList);
      form.reset({
        listName: '',
        budget: 0,
        items: [{ id: generateUniqueId(), name: '', description: '' }],
      });
      onOpenChange(false);
    } catch (error) {
      console.error('Error creating list:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not create your list. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create New Shopping List</DialogTitle>
          <DialogDescription>
            Name your list, set a budget, and add the items you want.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
               <FormField
                  control={form.control}
                  name="listName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>List Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Weekly Groceries" {...field} />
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
                      <FormLabel>Total Budget ($)</FormLabel>
                      <FormControl>
                        <Input type="number" placeholder="e.g., 150" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
            </div>
            
            <Separator />
            
            <div className="space-y-4 max-h-64 overflow-y-auto pr-2">
                {fields.map((field, index) => (
                    <div key={field.id} className="p-4 border rounded-lg space-y-3 relative">
                         <FormLabel className="text-base">Item #{index + 1}</FormLabel>
                        <FormField
                            control={form.control}
                            name={`items.${index}.name`}
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-xs">Item Name</FormLabel>
                                    <FormControl>
                                        <Input placeholder="e.g., Nike Air Max 90" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                         <FormField
                            control={form.control}
                            name={`items.${index}.description`}
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-xs">Details (optional)</FormLabel>
                                    <FormControl>
                                        <Textarea rows={2} placeholder="Size, color, quantity, etc." {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                         {fields.length > 1 && (
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="absolute top-2 right-2 text-muted-foreground hover:text-destructive"
                                onClick={() => remove(index)}
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        )}
                    </div>
                ))}
            </div>

            <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={() => append({ id: generateUniqueId(), name: '', description: '' })}>
                <PlusCircle className="mr-2 h-4 w-4" />
                Add Another Item
            </Button>


            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="outline">
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Submit List
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
