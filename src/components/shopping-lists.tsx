

'use client';

import { useState, useEffect } from 'react';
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
import { Check, DollarSign, HelpCircle, Hourglass, Loader2, Pencil, ShieldAlert, Trash2, Send, CreditCard, Eye, MessageSquare, ReceiptText, Star } from 'lucide-react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { updateShoppingListStatus, confirmPayment, submitRating } from '@/lib/firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { PaymentDialog } from './payment-dialog';
import { RequestPaymentDialog } from './request-payment-dialog';
import { DisputeDialog } from './dispute-dialog';
import { DisputeCenter } from './dispute-center';
import { RatingDialog } from './rating-dialog';


type ShoppingListsProps = {
  title: string;
  description: string;
  lists: ShoppingList[];
  onEdit: (list: ShoppingList) => void;
  onDelete: (listId: string) => void;
  onSelectList?: (list: ShoppingList) => void;
  onStatusUpdate?: (listId: string, newStatus: ShoppingList['status']) => void;
  activeListId?: string;
  isAgentView?: boolean;
};

function formatDate(timestamp: ShoppingList['createdAt']) {
    if (!timestamp) return 'N/A';
    const date = typeof timestamp === 'number' 
        ? new Date(timestamp) 
        : (timestamp as any).toDate();
    return format(date, "MMM d, yyyy");
}

function calculateCommission(budget: number, rate: number) {
    const totalCommission = budget * (rate / 100);
    const adminCut = totalCommission * 0.25;
    const agentCut = totalCommission * 0.75;
    return { totalCommission, adminCut, agentCut };
}

function RatingButton({ list, onUpdate }: { list: ShoppingList; onUpdate: (list: ShoppingList) => void }) {
    const [ratingOpen, setRatingOpen] = useState(false);
    const { toast } = useToast();

    const canRate = list.status === 'Completed' &&
                    list.budgetPayment?.confirmed &&
                    list.commissionPayment?.confirmed &&
                    !list.dispute;

    if (!canRate) return null;

    const handleRatingSuccess = () => {
        toast({ title: "Rating Submitted!", description: "Thank you for your feedback." });
        onUpdate({ ...list, agentHasRated: true }); // Assuming agent is the one rating here
    }

    return (
        <>
            <RatingDialog
                list={list}
                open={ratingOpen}
                onOpenChange={setRatingOpen}
                onSuccess={handleRatingSuccess}
            />
            {!list.agentHasRated && (
                 <Button size="sm" variant="outline" onClick={() => setRatingOpen(true)}>
                    <Star className="mr-2 h-4 w-4" />
                    Rate Shopper
                </Button>
            )}
        </>
    );
}


function AgentActions({ list, onUpdate }: { list: ShoppingList, onUpdate: (list: ShoppingList) => void }) {
    const [loading, setLoading] = useState<null | 'confirm_budget' | 'confirm_commission'>(null);
    const { toast } = useToast();
    const { totalCommission } = calculateCommission(list.budget, list.commissionRate);

    const [dialogOpen, setDialogOpen] = useState(false);
    const [dialogType, setDialogType] = useState<'budget' | 'commission'>('budget');
    const [disputeDialogOpen, setDisputeDialogOpen] = useState(false);

    const openRequestDialog = (type: 'budget' | 'commission') => {
        setDialogType(type);
        setDialogOpen(true);
    };

    const handleConfirm = async (type: 'budget' | 'commission') => {
        setLoading(type === 'budget' ? 'confirm_budget' : 'confirm_commission');
        try {
            await confirmPayment(list.id, type);
             onUpdate({
                ...list,
                [type === 'budget' ? 'budgetPayment' : 'commissionPayment']: {
                    ...(list as any)[type === 'budget' ? 'budgetPayment' : 'commissionPayment'],
                    confirmed: true,
                }
            });
            toast({ title: 'Payment Confirmed', description: `You have confirmed the ${type} payment.` });
        } catch (error: any) {
            toast({ variant: 'destructive', title: 'Confirmation Failed', description: error.message });
        } finally {
            setLoading(null);
        }
    }

    if (list.dispute) {
        return <Badge variant="outline" className="text-orange-600 border-orange-500">{list.dispute.status}</Badge>
    }

    if (list.status === 'Assigned' && !list.budgetPayment?.requested) {
        return (
            <>
            <RequestPaymentDialog
                list={list}
                type={dialogType}
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                onSuccess={(updatedList) => onUpdate(updatedList)}
            />
            <Button size="sm" onClick={() => openRequestDialog('budget')}>
                <Send className="mr-2 h-4 w-4" />
                Request Budget
            </Button>
            </>
        )
    }

    if (list.status === 'Assigned' && list.budgetPayment?.paid && !list.budgetPayment?.confirmed) {
        return (
             <Button size="sm" onClick={() => handleConfirm('budget')} disabled={loading === 'confirm_budget'}>
                {loading === 'confirm_budget' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                Confirm Budget
            </Button>
        )
    }

    if (list.status === 'Completed' && list.budgetPayment?.confirmed && !list.commissionPayment?.requested) {
        return (
            <>
             <RequestPaymentDialog
                list={list}
                type={dialogType}
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                onSuccess={(updatedList) => onUpdate(updatedList)}
            />
             <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button size="sm" onClick={() => openRequestDialog('commission')}>
                            <Send className="mr-2 h-4 w-4" />
                            Request Commission
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                        <p>Request commission of GH₵{totalCommission.toFixed(2)}</p>
                    </TooltipContent>
                </Tooltip>
            </TooltipProvider>
            </>
        )
    }
    
     if (list.status === 'Completed' && list.commissionPayment?.paid && !list.commissionPayment?.confirmed) {
        return (
             <Button size="sm" onClick={() => handleConfirm('commission')} disabled={loading === 'confirm_commission'}>
                {loading === 'confirm_commission' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />}
                Confirm Commission
            </Button>
        )
    }
    
    let statusText = 'Awaiting Action';
    if(list.budgetPayment?.requested && !list.budgetPayment?.paid) statusText = 'Budget Requested';
    if(list.budgetPayment?.paid && !list.budgetPayment?.confirmed) statusText = 'Budget Paid - Confirm';
    if(list.budgetPayment?.confirmed && list.status === 'Assigned') statusText = 'Budget Confirmed';
    if(list.commissionPayment?.requested && !list.commissionPayment?.paid) statusText = 'Commission Requested';
    if(list.commissionPayment?.paid && !list.commissionPayment?.confirmed) statusText = 'Commission Paid - Confirm';
    if(list.commissionPayment?.confirmed) statusText = 'Commission Confirmed';

    return (
        <div className="flex items-center gap-2">
            <RatingButton list={list} onUpdate={onUpdate} />
            <Badge variant="outline" className="text-xs">
                {statusText}
            </Badge>
             <DisputeButton list={list} onRaiseDispute={() => setDisputeDialogOpen(true)} />
             <DisputeDialog 
                list={list}
                open={disputeDialogOpen}
                onOpenChange={setDisputeDialogOpen}
                onSuccess={() => {
                    onUpdate({...list, dispute: { status: 'Negotiating' } as any})
                }}
            />
        </div>
    )

}

function StatusSelector({ list, onStatusUpdate }: { list: ShoppingList, onStatusUpdate: (listId: string, newStatus: ShoppingList['status']) => void }) {
    const [loading, setLoading] = useState(false);
    const { toast } = useToast();
    const availableStatuses: ShoppingList['status'][] = ['In Progress', 'Completed', 'Cancelled'];

    const handleStatusChange = async (newStatus: ShoppingList['status']) => {
        if (!onStatusUpdate) return;
        setLoading(true);
        try {
            await onStatusUpdate(list.id, newStatus);
            // Toast is handled by caller
        } catch (error: any) {
            toast({ variant: 'destructive', title: 'Error Updating Status', description: error.message });
        } finally {
            setLoading(false);
        }
    }
    
    if (!list.budgetPayment?.confirmed || list.status === 'Completed' || list.status === 'Cancelled' || list.dispute) {
        return (
             <Badge
                className={cn(
                    'text-xs whitespace-nowrap',
                    list.dispute && 'bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-200',
                    list.status === 'Completed' && 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-200',
                    list.status === 'In Progress' && 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200',
                    list.status === 'Pending' && 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-200',
                    list.status === 'Cancelled' && !list.dispute && 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-200',
                    list.status === 'Assigned' && 'bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-200',
                    "border-transparent"
                )}
            >
                {list.dispute ? `Dispute: ${list.dispute.status}` : list.status}
            </Badge>
        );
    }
    
    return (
        <div className="flex items-center gap-2">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : (
            <Select value={list.status} onValueChange={handleStatusChange}>
                <SelectTrigger className="w-[150px] h-8 text-xs">
                    <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                    {availableStatuses.map(status => (
                        <SelectItem key={status} value={status}>{status}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
        )}
        </div>
    )
}

function ShopperActions({ list, onUpdate }: { list: ShoppingList, onUpdate: (list: ShoppingList) => void}) {
    const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
    const [dialogType, setDialogType] = useState<'budget' | 'commission'>('budget');
    const [disputeDialogOpen, setDisputeDialogOpen] = useState(false);
    const [ratingDialogOpen, setRatingDialogOpen] = useState(false);

    const { toast } = useToast();
    const { totalCommission, agentCut, adminCut } = calculateCommission(list.budget, list.commissionRate);

    const openPaymentDialog = (type: 'budget' | 'commission') => {
        setDialogType(type);
        setPaymentDialogOpen(true);
    };

    const handlePaymentSuccess = (type: 'budget' | 'commission') => {
        const paymentKey = type === 'budget' ? 'budgetPayment' : 'commissionPayment';
        onUpdate({ ...list, [paymentKey]: { ...(list as any)[paymentKey], paid: true } });
    }
    
    const handleRatingSuccess = () => {
        toast({ title: "Rating Submitted!", description: "Thank you for your feedback." });
        onUpdate({ ...list, shopperHasRated: true });
    }

    const canRate = list.status === 'Completed' &&
                    list.budgetPayment?.confirmed &&
                    list.commissionPayment?.confirmed &&
                    !list.shopperHasRated &&
                    !list.dispute;

    if (list.dispute) {
        return <Badge variant="outline" className="text-orange-600 border-orange-500">{list.dispute.status}</Badge>
    }

    if (canRate) {
        return (
            <>
                <RatingDialog
                    list={list}
                    open={ratingDialogOpen}
                    onOpenChange={setRatingDialogOpen}
                    onSuccess={handleRatingSuccess}
                />
                <Button size="sm" variant="outline" onClick={() => setRatingDialogOpen(true)}>
                    <Star className="mr-2 h-4 w-4" />
                    Rate Agent
                </Button>
            </>
        )
    }

    if (!list.dispute) {
        if (list.budgetPayment?.requested && !list.budgetPayment?.paid) {
            return (
                <>
                <PaymentDialog 
                    list={list}
                    type="budget"
                    open={paymentDialogOpen}
                    onOpenChange={setPaymentDialogOpen}
                    onSuccess={() => handlePaymentSuccess('budget')}
                />
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button size="sm" onClick={() => openPaymentDialog('budget')}>
                                <CreditCard className="mr-2 h-4 w-4"/>
                                Pay Budget
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p>Agent has requested payment of GH₵{list.budget.toFixed(2)}</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
                </>
            )
        }
        
        if (list.budgetPayment?.paid && !list.budgetPayment?.confirmed) {
            return (
                <Badge variant="outline" className="text-yellow-600 border-yellow-500">
                    <Hourglass className="mr-2 h-3 w-3" />
                    Awaiting Agent Confirmation
                </Badge>
            );
        }

        if (list.commissionPayment?.requested && !list.commissionPayment?.paid) {
             return (
                 <>
                <PaymentDialog 
                    list={list}
                    type="commission"
                    open={paymentDialogOpen}
                    onOpenChange={setPaymentDialogOpen}
                    onSuccess={() => handlePaymentSuccess('commission')}
                />
                <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Button size="sm" onClick={() => openPaymentDialog('commission')}>
                                 <CreditCard className="mr-2 h-4 w-4"/>
                                Pay Commission
                            </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                            <p>Pay agent a commission of GH₵{totalCommission.toFixed(2)}.</p>
                            <p className="text-xs text-muted-foreground">Agent gets GH₵{agentCut.toFixed(2)}, Admin gets GH₵{adminCut.toFixed(2)}</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
                 </>
            )
        }
        
        if (list.commissionPayment?.paid && !list.commissionPayment?.confirmed) {
            return (
                <Badge variant="outline" className="text-yellow-600 border-yellow-500">
                    <Hourglass className="mr-2 h-3 w-3" />
                    Awaiting Agent Confirmation
                </Badge>
            );
        }
    }
    
     return (
        <div className="flex items-center gap-2">
            <Badge
                className={cn(
                    'text-xs whitespace-nowrap',
                    list.dispute && 'bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-200',
                    list.status === 'Completed' && list.commissionPayment?.confirmed && 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-200',
                    list.status === 'In Progress' && 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200',
                    list.status === 'Pending' && 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-200',
                    list.status === 'Cancelled' && !list.dispute && 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-200',
                    list.status === 'Assigned' && 'bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-200',
                    "border-transparent"
                )}
            >
                {list.dispute ? `Dispute: ${list.dispute.status}` : list.status === 'Completed' && list.commissionPayment?.confirmed ? 'Paid & Completed' : list.status}
            </Badge>
            <DisputeButton list={list} onRaiseDispute={() => setDisputeDialogOpen(true)} />
            <DisputeDialog 
                list={list}
                open={disputeDialogOpen}
                onOpenChange={setDisputeDialogOpen}
                onSuccess={() => {
                    onUpdate({...list, dispute: { status: 'Negotiating' } as any})
                }}
            />
        </div>
    );
}

function PaymentProofViewer({ proof, type }: { proof: ShoppingList['budgetPayment']['shopperProof'], type: 'Budget' | 'Commission'}) {
    if (!proof) return null;

    let icon = <ReceiptText className="mr-2 h-4 w-4" />;
    if (proof.type === 'message') icon = <MessageSquare className="mr-2 h-4 w-4" />;
    
    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    {proof.type === 'image' ? (
                        <a href={proof.value} target="_blank" rel="noopener noreferrer">
                            <Button variant="outline" size="sm">
                                <Eye className="mr-2 h-4 w-4" />
                                View {type} Proof
                            </Button>
                        </a>
                    ) : (
                        <Button variant="outline" size="sm">
                            {icon}
                            View {type} Proof
                        </Button>
                    )}
                </TooltipTrigger>
                <TooltipContent className="max-w-xs break-words">
                    <p className="font-bold capitalize">{proof.type.replace('_', ' ')}</p>
                    <p>{proof.value}</p>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
}

function DisputeButton({ list, onRaiseDispute }: { list: ShoppingList, onRaiseDispute: () => void }) {
    const canRaiseDispute = ['Assigned', 'In Progress', 'Completed', 'Cancelled'].includes(list.status) && !list.dispute;
    if (!canRaiseDispute) return null;

    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={onRaiseDispute}>
                        <ShieldAlert className="h-4 w-4" />
                    </Button>
                </TooltipTrigger>
                <TooltipContent>Raise a Dispute</TooltipContent>
            </Tooltip>
        </TooltipProvider>
    )
}


export function ShoppingLists({
  title,
  description,
  lists,
  onEdit,
  onDelete,
  onSelectList,
  activeListId,
  isAgentView = false,
  onStatusUpdate,
}: ShoppingListsProps) {

  const [currentLists, setCurrentLists] = useState(lists);

  useEffect(() => {
    setCurrentLists(lists);
  }, [lists]);

  const handleTriggerClick = (list: ShoppingList) => {
    if (onSelectList) {
      onSelectList(list);
    }
  }
  
  const handleListUpdate = (updatedList: ShoppingList) => {
     setCurrentLists(prev => prev.map(l => l.id === updatedList.id ? updatedList : l));
  };


  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {currentLists.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
                <p className="mb-2 text-lg">No lists yet!</p>
                <p>Create a new shopping list to get started.</p>
            </div>
        ) : (
        <Accordion type="single" collapsible className="w-full" value={activeListId} onValueChange={(id) => {
            const list = currentLists.find(l => l.id === id);
            if (list && onSelectList) onSelectList(list);
        }}>
            {currentLists.map((list) => (
                <AccordionItem value={list.id} key={list.id} data-active={list.id === activeListId} className="border-b transition-colors hover:bg-muted/50 data-[active=true]:bg-primary/5 data-[active=true]:border-primary/20">
                    <div className="flex items-center group pr-4" >
                        <AccordionTrigger 
                            className="flex-1 px-4 py-2 rounded-md transition-colors"
                            onClick={() => handleTriggerClick(list)}
                        >
                            <div className="flex justify-between w-full items-center">
                                <div className={cn("flex-1 text-left", list.status === 'Cancelled' && !list.dispute && 'text-muted-foreground line-through')}>
                                    <p className="font-semibold">{list.listName}</p>
                                    <p className="text-sm">{list.items.length} items &bull; Budget: GH₵{list.budget.toFixed(2)}</p>
                                </div>
                            </div>
                        </AccordionTrigger>
                         <div className="flex items-center gap-2 pl-4">
                            <span className="text-sm text-muted-foreground hidden md:block">
                                {formatDate(list.createdAt)}
                            </span>
                             <div className="flex items-center gap-2">
                                {isAgentView ? (
                                    <>
                                     <AgentActions list={list} onUpdate={handleListUpdate} />
                                     {onStatusUpdate && <StatusSelector list={list} onStatusUpdate={onStatusUpdate} />}
                                    </>
                                ) : (
                                    <ShopperActions list={list} onUpdate={handleListUpdate} />
                                )}
                             </div>
                        
                        {list.status === 'Pending' && !isAgentView && (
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
                    </div>
                    <AccordionContent className="px-4 pt-2 pb-4 bg-background">
                        {list.dispute ? (
                            <DisputeCenter list={list} onUpdate={handleListUpdate} />
                        ) : (
                            <>
                             <div className="mb-4 flex flex-col md:flex-row md:justify-between gap-2">
                               <p className="text-sm text-muted-foreground">
                                 {isAgentView ? 'Shopper: ' : 'Agent: '} 
                                 <span className="font-medium text-foreground">
                                    {isAgentView ? list.shopperName : list.agentName || 'Unassigned'}
                                </span>
                               </p>
                                <div className="flex gap-2">
                                   {isAgentView && list.budgetPayment?.paid && <PaymentProofViewer proof={list.budgetPayment.shopperProof} type="Budget" />}
                                   {isAgentView && list.commissionPayment?.paid && <PaymentProofViewer proof={list.commissionPayment.shopperProof} type="Commission" />}
                                </div>
                            </div>
                             <Table>
                                <TableHeader>
                                    <TableRow>
                                    <TableHead>Item</TableHead>
                                    <TableHead>Commission ({list.commissionRate}%)</TableHead>
                                    <TableHead className="text-center">Qty</TableHead>
                                    <TableHead className="text-right">Price</TableHead>
                                    <TableHead className="text-right">Total</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {list.items.map(item => {
                                        const quantity = item.quantity || 0;
                                        const price = item.price || 0;
                                        const { totalCommission } = calculateCommission(price * quantity, list.commissionRate);
                                        return (
                                        <TableRow key={item.id}>
                                            <TableCell>
                                                <p className="font-semibold">{item.name}</p>
                                                {item.description && <p className="text-xs text-muted-foreground">{item.description}</p>}
                                            </TableCell>
                                            <TableCell>
                                                GH₵{totalCommission.toFixed(2)}
                                            </TableCell>
                                            <TableCell className="text-center">{quantity}</TableCell>
                                            <TableCell className="text-right">GH₵{price.toFixed(2)}</TableCell>
                                            <TableCell className="text-right font-medium">GH₵{(quantity * price).toFixed(2)}</TableCell>
                                        </TableRow>
                                        )
                                    })}
                                </TableBody>
                            </Table>
                         </>
                        )}
                    </AccordionContent>
                </AccordionItem>
            ))}
        </Accordion>
        )}
      </CardContent>
    </Card>
  );
}
