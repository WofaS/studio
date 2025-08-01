

'use client';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ShoppingLists } from '@/components/shopping-lists';
import { ChatInterface } from '@/components/chat-interface';
import { PlusCircle } from 'lucide-react';
import type { ShoppingList } from '@/lib/types';
import { useAuth } from '@/hooks/use-auth';
import { NewListDialog } from './new-request-dialog';
import { useState, useEffect } from 'react';
import { deleteShoppingList, getShoppingListsForShopper } from '@/lib/firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';

export default function ShopperDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const shopperName = user?.displayName || 'Shopper';
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [listToEdit, setListToEdit] = useState<ShoppingList | null>(null);
  const [shoppingLists, setShoppingLists] = useState<ShoppingList[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeList, setActiveList] = useState<ShoppingList | null>(null);


  useEffect(() => {
    if (user) {
      setLoading(true);
      const unsubscribe = getShoppingListsForShopper(user.uid, (lists) => {
        // Sort lists by creation date, newest first.
        const sortedLists = lists.sort((a, b) => {
            const dateA = a.createdAt ? (typeof a.createdAt === 'number' ? a.createdAt : a.createdAt.seconds) : 0;
            const dateB = b.createdAt ? (typeof b.createdAt === 'number' ? b.createdAt : b.createdAt.seconds) : 0;
            return dateB - dateA;
        });
        
        setShoppingLists(sortedLists);

        // This logic ensures an active chat is selected automatically
        const currentActiveListStillExists = sortedLists.some(l => l.id === activeList?.id);
        if (activeList && currentActiveListStillExists) {
           // If the active list is still there, keep it, but update its data
           setActiveList(sortedLists.find(l => l.id === activeList.id) || null);
        } else {
           // Otherwise, find the first available active list to show in the chat
           const firstActive = sortedLists.find(l => l.status !== 'Pending' && l.status !== 'Cancelled');
           setActiveList(firstActive || null);
        }

        setLoading(false);
      }, (err) => {
        console.error("Error fetching shopping lists:", err);
        toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Could not fetch your shopping lists.'
        });
        setLoading(false);
      });

      return () => unsubscribe();

    } else {
        setLoading(false);
    }
  // We remove activeList from dependencies to avoid re-running this on every selection,
  // letting the onSelectList handler manage changes. This fixes the infinite loop.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, toast]);


  const handleDialogSuccess = (list: ShoppingList) => {
    // Realtime listener will handle the update, but we can optimistically add it
    const listExists = shoppingLists.some(l => l.id === list.id);
    if (listExists) {
      setShoppingLists(prevLists => prevLists.map(l => l.id === list.id ? list : l));
    } else {
      setShoppingLists(prevLists => [list, ...prevLists]);
    }
  };

  const handleCreateNew = () => {
    setListToEdit(null);
    setIsDialogOpen(true);
  };
  
  const handleEdit = (list: ShoppingList) => {
    setListToEdit(list);
    setIsDialogOpen(true);
  };

  const handleDelete = async (listId: string) => {
    try {
      await deleteShoppingList(listId);
      // The real-time listener will update the list automatically.
      toast({
        title: 'List Deleted',
        description: 'Your shopping list has been successfully deleted.',
      });
    } catch (error) {
      console.error("Error deleting list:", error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Could not delete the shopping list. Please try again.',
      });
    }
  };


  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-6">
        <Card className="transform transition-all duration-300 hover:shadow-lg">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Welcome back, {shopperName}!</CardTitle>
              <CardDescription>
                Ready to create a new shopping list?
              </CardDescription>
            </div>
            <Button onClick={handleCreateNew} className="transform hover:scale-105 transition-transform">
                <PlusCircle className="mr-2" />
                New List
            </Button>
          </CardHeader>
        </Card>
        
        <NewListDialog
          open={isDialogOpen}
          onOpenChange={setIsDialogOpen}
          onSuccess={handleDialogSuccess}
          listToEdit={listToEdit}
        />
        
        {loading ? (
            <Card>
                <CardHeader>
                    <Skeleton className="h-6 w-1/3 mb-2" />
                    <Skeleton className="h-4 w-2/3" />
                </CardHeader>
                <CardContent className="space-y-4">
                    <Skeleton className="h-20 w-full" />
                    <Skeleton className="h-20 w-full" />
                    <Skeleton className="h-20 w-full" />
                </CardContent>
            </Card>
        ) : (
            <ShoppingLists
            title="My Shopping Lists"
            description="Click on an assigned list to view the chat."
            lists={shoppingLists}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onSelectList={setActiveList}
            activeListId={activeList?.id}
            />
        )}
      </div>
      <div className="lg:col-span-1">
        <ChatInterface activeList={activeList} />
      </div>
    </div>
  );
}
