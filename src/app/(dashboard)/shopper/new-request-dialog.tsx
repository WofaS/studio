


'use client';

import { useState, useEffect } from 'react';
import { useForm, useFieldArray, useWatch, Control } from 'react-hook-form';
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
import { createShoppingList, updateShoppingList } from '@/lib/firebase/firestore';
import { Loader2, PlusCircle, Trash2 } from 'lucide-react';
import type { ShoppingList } from '@/lib/types';
import { Separator } from '@/components/ui/separator';

const generateUniqueId = () => `id_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

const listItemSchema = z.object({
  id: z.string(),
  name: z.string().min(2, 'Item name must be at least 2 characters.'),
  description: z.string().optional(),
  quantity: z.coerce.number().min(1, 'Quantity must be at least 1.'),
  price: z.coerce.number().min(0, 'Price must be a positive number.'),
});

const listSchema = z.object({
  listName: z.string().min(3, 'List name must be at least 3 characters.'),
  items: z.array(listItemSchema).min(1, 'You must add at least one item.'),
});

type NewListDialogProps = {
  children?: React.ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: (list: ShoppingList) => void;
  listToEdit?: ShoppingList | null;
};

function TotalBudget({ control }: { control: Control<z.infer<typeof listSchema>> }) {
    const items = useWatch({
        control,
        name: 'items',
    });

    const total = (items || []).reduce((acc: number, item: any) => {
        const quantity = typeof item.quantity === 'number' ? item.quantity : 0;
        const price = typeof item.price === 'number' ? item.price : 0;
        return acc + (quantity * price);
    }, 0);

    return (
        <div className="flex items-center justify-between rounded-lg bg-secondary text-secondary-foreground p-3">
            <span className="font-semibold">Total Budgeted Amount</span>
            <span className="font-bold text-lg">GH₵{total.toFixed(2)}</span>
        </div>
    )
}

export function NewListDialog({
  children,
  open,
  onOpenChange,
  onSuccess,
  listToEdit,
}: NewListDialogProps) {
  const { toast } = useToast();
  const { user, userProfile } = useAuth();
  const [loading, setLoading] = useState(false);
  
  const isEditMode = !!listToEdit;

  const form = useForm<z.infer<typeof listSchema>>({
    resolver: zodResolver(listSchema),
    defaultValues: {
      listName: '',
      items: [{ id: generateUniqueId(), name: '', description: '', quantity: 1, price: 0 }],
    },
  });

  useEffect(() => {
    if (isEditMode && listToEdit) {
        form.reset({
            listName: listToEdit.listName,
            items: listToEdit.items,
        });
    } else {
        form.reset({
            listName: '',
            items: [{ id: generateUniqueId(), name: '', description: '', quantity: 1, price: 0 }],
        });
    }
  }, [listToEdit, isEditMode, form, open]);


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

    const totalBudget = values.items.reduce((acc, item) => acc + (item.quantity * item.price), 0);

    try {
        if (isEditMode && listToEdit) {
            // Update existing list
            const updatedListData: Partial<ShoppingList> = {
                listName: values.listName,
                items: values.items,
                budget: totalBudget,
            };
            await updateShoppingList(listToEdit.id, updatedListData);
            toast({
                title: 'List Updated!',
                description: 'Your changes have been saved.',
            });
            onSuccess({...listToEdit, ...updatedListData});
        } else {
            // Create new list
            const newListData = {
                listName: values.listName,
                items: values.items,
                budget: totalBudget,
                shopperId: user.uid,
                shopperName: userProfile.displayName || 'Unknown Shopper',
                status: 'Pending' as const,
            };
            
            const newListId = await createShoppingList(newListData);

            const createdList: ShoppingList = {
                ...newListData,
                id: newListId,
                createdAt: Date.now(),
                commissionRate: 10,
                budgetPaid: false,
                commissionPaid: false,
                disputeOpen: false,
            };
            
            toast({
                title: 'List Submitted!',
                description: 'Your new shopping list has been created.',
            });
            onSuccess(createdList);
        }
      
      onOpenChange(false);

    } catch (error) {
      console.error('Error saving list:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: `Could not ${isEditMode ? 'update' : 'create'} your list. Please try again.`,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
        {children && <DialogTrigger asChild>{children}</DialogTrigger>}
        <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
            <DialogTitle>{isEditMode ? 'Edit' : 'Create New'} Shopping List</DialogTitle>
            <DialogDescription>
                Name your list and add the items you want with quantities and prices.
            </DialogDescription>
            </DialogHeader>
            <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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
                
                <Separator />
                
                <div className="space-y-4 max-h-[40vh] overflow-y-auto pr-2">
                    {fields.map((field, index) => {
                        return (
                            <div key={field.id} className="p-4 border rounded-lg space-y-4 relative bg-muted/50">
                                <div className="flex justify-between items-center">
                                    <FormLabel className="text-base font-semibold">Item #{index + 1}</FormLabel>
                                    {fields.length > 1 && (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="text-muted-foreground hover:text-destructive"
                                            onClick={() => remove(index)}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    )}
                                </div>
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
                                <div className="grid grid-cols-2 gap-4">
                                    <FormField
                                        control={form.control}
                                        name={`items.${index}.quantity`}
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-xs">Quantity</FormLabel>
                                                <FormControl>
                                                    <Input type="number" placeholder="1" {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name={`items.${index}.price`}
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel className="text-xs">Price (GH₵)</FormLabel>
                                                <FormControl>
                                                    <Input type="number" placeholder="150.00" step="0.01" {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                                <FormField
                                    control={form.control}
                                    name={`items.${index}.description`}
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel className="text-xs">Details (optional)</FormLabel>
                                            <FormControl>
                                                <Textarea rows={2} placeholder="Size, color, etc." {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                        )
                    })}
                </div>

                <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => append({ id: generateUniqueId(), name: '', description: '', quantity: 1, price: 0 })}>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Add Another Item
                </Button>

                <Separator />

                <TotalBudget control={form.control} />


                <DialogFooter>
                <DialogClose asChild>
                    <Button type="button" variant="outline">
                    Cancel
                    </Button>
                </DialogClose>
                <Button type="submit" disabled={loading}>
                    {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    {isEditMode ? 'Save Changes' : 'Submit List'}
                </Button>
                </DialogFooter>
            </form>
            </Form>
        </DialogContent>
    </Dialog>
  );
}
