
'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import type { ShoppingList } from '@/lib/types';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from './ui/button';
import { Pencil, Trash2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"


type ShoppingListsProps = {
  title: string;
  description: string;
  lists: ShoppingList[];
  onEdit: (list: ShoppingList) => void;
  onDelete: (listId: string) => void;
  onSelectList?: (list: ShoppingList) => void;
  activeListId?: string;
};

function formatDate(timestamp: ShoppingList['createdAt']) {
    if (!timestamp) return 'N/A';
    const date = typeof timestamp === 'number' 
        ? new Date(timestamp) 
        : new Date(timestamp.seconds * 1000);
    return format(date, "MMM d, yyyy");
}


export function ShoppingLists({
  title,
  description,
  lists,
  onEdit,
  onDelete,
  onSelectList,
  activeListId,
}: ShoppingListsProps) {

  const handleTriggerClick = (list: ShoppingList) => {
    if (onSelectList && list.status !== 'Pending' && list.status !== 'Cancelled') {
      onSelectList(list);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {lists.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
                <p className="mb-2 text-lg">No lists yet!</p>
                <p>Create a new shopping list to get started.</p>
            </div>
        ) : (
        <Accordion type="single" collapsible className="w-full" value={activeListId} onValueChange={(id) => {
            const list = lists.find(l => l.id === id);
            if (list && onSelectList) onSelectList(list);
        }}>
            {lists.map((list) => (
                <AccordionItem value={list.id} key={list.id} data-active={list.id === activeListId} className="border-b transition-colors hover:bg-muted/50 data-[active=true]:bg-muted/80">
                    <div className="flex items-center group pr-4" >
                        <AccordionTrigger 
                            className="flex-1 px-4 rounded-md transition-colors"
                            onClick={() => handleTriggerClick(list)}
                        >
                            <div className="flex justify-between w-full items-center">
                                <div className="flex-1 text-left">
                                    <p className="font-semibold">{list.listName}</p>
                                    <p className="text-sm text-muted-foreground">{list.items.length} items &bull; Budget: GH₵{list.budget.toFixed(2)}</p>
                                </div>
                                <div className="flex items-center gap-4 pr-4">
                                    <span className="text-sm text-muted-foreground hidden md:block">
                                        {formatDate(list.createdAt)}
                                    </span>
                                    <Badge
                                        className={cn(
                                            list.status === 'Completed' && 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-200',
                                            list.status === 'In Progress' && 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200',
                                            list.status === 'Pending' && 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-200',
                                            list.status === 'Cancelled' && 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-200',
                                            list.status === 'Assigned' && 'bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-200',
                                            "border-transparent"
                                        )}
                                    >
                                        {list.status}
                                    </Badge>
                                </div>
                            </div>
                        </AccordionTrigger>
                        {list.status === 'Pending' && (
                            <div className="flex items-center gap-1 transition-all opacity-0 group-hover:opacity-100">
                                <Button variant="ghost" size="icon" className="h-8 w-8 hover:text-primary" onClick={() => onEdit(list)}>
                                    <Pencil className="h-4 w-4" />
                                </Button>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 hover:text-destructive">
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                This action cannot be undone. This will permanently delete your shopping list.
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                                            <AlertDialogAction onClick={() => onDelete(list.id)}>Continue</AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </div>
                        )}
                    </div>
                    <AccordionContent className="px-4 pt-2 pb-4 bg-background">
                        <div className="mb-4">
                           <p className="text-sm text-muted-foreground">Agent: <span className="font-medium text-foreground">{list.agentName || 'Unassigned'}</span></p>
                        </div>
                         <Table>
                            <TableHeader>
                                <TableRow>
                                <TableHead>Item</TableHead>
                                <TableHead className="text-center">Qty</TableHead>
                                <TableHead className="text-right">Price</TableHead>
                                <TableHead className="text-right">Total</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {list.items.map(item => {
                                    const quantity = item.quantity || 0;
                                    const price = item.price || 0;
                                    return (
                                    <TableRow key={item.id}>
                                        <TableCell>
                                            <p className="font-semibold">{item.name}</p>
                                            {item.description && <p className="text-xs text-muted-foreground">{item.description}</p>}
                                        </TableCell>
                                        <TableCell className="text-center">{quantity}</TableCell>
                                        <TableCell className="text-right">GH₵{price.toFixed(2)}</TableCell>
                                        <TableCell className="text-right font-medium">GH₵{(quantity * price).toFixed(2)}</TableCell>
                                    </TableRow>
                                    )
                                })}
                            </TableBody>
                        </Table>
                    </AccordionContent>
                </AccordionItem>
            ))}
        </Accordion>
        )}
      </CardContent>
    </Card>
  );
}
