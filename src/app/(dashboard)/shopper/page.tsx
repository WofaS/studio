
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
      getShoppingListsForShopper(user.uid)
        .then(lists => {
          setShoppingLists(lists);
          // Set the first assigned list as active by default
          const firstActive = lists.find(l => l.status !== 'Pending' && l.status !== 'Cancelled');
          if (firstActive) {
            setActiveList(firstActive);
          }
        })
        .catch(err => {
            console.error("Error fetching shopping lists:", err);
            toast({
                variant: 'destructive',
                title: 'Error',
                description: 'Could not fetch your shopping lists.'
            })
        })
        .finally(() => {
            setLoading(false);
        });
    } else {
        setLoading(false);
    }
  }, [user, toast]);


  const handleDialogSuccess = (list: ShoppingList) => {
    const listExists = shoppingLists.some(l => l.id === list.id);
    if (listExists) {
      // It's an update
      setShoppingLists(prevLists => prevLists.map(l => l.id === list.id ? list : l));
    } else {
      // It's a new list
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
      setShoppingLists(prevLists => prevLists.filter(l => l.id !== listId));
      if (activeList?.id === listId) {
        setActiveList(null);
      }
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
        <Card className="transform hover:scale-[1.01] hover:shadow-xl transition-all duration-300">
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
                    <Skeleton className="h-6 w-1/3" />
                    <Skeleton className="h-4 w-2/3" />
                </CardHeader>
                <CardContent className="space-y-4">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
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
