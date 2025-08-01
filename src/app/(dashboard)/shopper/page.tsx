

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
import { PlusCircle, ShieldCheck, ShieldAlert, Loader2 } from 'lucide-react';
import type { ShoppingList } from '@/lib/types';
import { useAuth } from '@/hooks/use-auth';
import { NewListDialog } from './new-request-dialog';
import { useState, useEffect } from 'react';
import { deleteShoppingList, getShoppingListsForShopper } from '@/lib/firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

function VerificationStatus() {
  const { userProfile } = useAuth();

  if (!userProfile) return null;

  if (userProfile.verified) {
    return (
      <Alert className="border-green-500 bg-green-50 dark:bg-green-900/30">
        <ShieldCheck className="h-4 w-4 !text-green-500" />
        <AlertTitle className="text-green-700 dark:text-green-300">Account Verified</AlertTitle>
        <AlertDescription className="text-green-600 dark:text-green-400">
          Your account has been verified by an admin. You have full access to the platform.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Alert variant="destructive" className="bg-yellow-50 dark:bg-yellow-900/30 border-yellow-500 dark:border-yellow-600">
      <ShieldAlert className="h-4 w-4 !text-yellow-500" />
      <AlertTitle className="text-yellow-700 dark:text-yellow-300">Account Not Verified</AlertTitle>
      <AlertDescription className="text-yellow-600 dark:text-yellow-400">
        Please wait for an admin to verify your account. Some features may be limited.
      </AlertDescription>
    </Alert>
  );
}


export default function ShopperDashboard() {
  const { user, userProfile } = useAuth();
  const { toast } = useToast();
  const shopperName = userProfile?.displayName || 'Shopper';
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [listToEdit, setListToEdit] = useState<ShoppingList | null>(null);
  const [shoppingLists, setShoppingLists] = useState<ShoppingList[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorState, setErrorState] = useState<{ type: 'generic' | 'indexing'; message: string } | null>(null);
  const [activeList, setActiveList] = useState<ShoppingList | null>(null);


  useEffect(() => {
    if (user) {
      setLoading(true);
      setErrorState(null);
      
      const handleAuthChange = (currentUser: typeof user | null) => {
        if (!currentUser) {
            setLoading(false);
            return;
        }
        
        const unsubscribe = getShoppingListsForShopper(currentUser.uid, (lists) => {
            setShoppingLists(lists);
            setErrorState(null); // Clear errors on successful fetch

            const currentActiveListStillExists = lists.some(l => l.id === activeList?.id);
            if (activeList && currentActiveListStillExists) {
               setActiveList(lists.find(l => l.id === activeList.id) || null);
            } else {
               const firstActive = lists.find(l => l.status !== 'Pending' && l.status !== 'Cancelled');
               setActiveList(firstActive || null);
            }

            setLoading(false);
        }, (err: any) => {
            console.error("Error fetching shopping lists:", err);

            if (err.code === 'failed-precondition' && err.message.includes('currently building')) {
                setErrorState({ type: 'indexing', message: 'The database is being updated. This page will refresh automatically. This may take a few minutes.' });
                // Optional: auto-retry after a delay
                setTimeout(() => {
                    handleAuthChange(user); 
                }, 30000); // Retry after 30 seconds
            } else {
                setErrorState({ type: 'generic', message: 'Could not fetch your shopping lists.' });
                toast({
                    variant: 'destructive',
                    title: 'Error',
                    description: 'Could not fetch your shopping lists.'
                });
            }
            setLoading(false);
        });

        return () => unsubscribe();
      };
      
      const unsubscribe = handleAuthChange(user);
      return () => {
          if (unsubscribe) unsubscribe();
      };

    } else {
        setLoading(false);
    }
  }, [user, toast, activeList]);


  const handleDialogSuccess = (list: ShoppingList) => {
    // Realtime listener will handle the update.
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

  const renderContent = () => {
    if (loading) {
        return (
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
        )
    }

    if (errorState) {
        return (
             <Card>
                <CardHeader>
                    <CardTitle>My Shopping Lists</CardTitle>
                </CardHeader>
                <CardContent>
                    <Alert variant={errorState.type === 'indexing' ? 'default' : 'destructive'} className={errorState.type === 'indexing' ? 'bg-blue-50 dark:bg-blue-900/30 border-blue-500 dark:border-blue-600' : ''}>
                        {errorState.type === 'indexing' && <Loader2 className="h-4 w-4 animate-spin !text-blue-500" />}
                        <AlertTitle>{errorState.type === 'indexing' ? 'Update in Progress' : 'An Error Occurred'}</AlertTitle>
                        <AlertDescription>
                           {errorState.message}
                        </AlertDescription>
                    </Alert>
                </CardContent>
            </Card>
        )
    }

    return (
        <ShoppingLists
            title="My Shopping Lists"
            description="Click on an assigned list to view the chat."
            lists={shoppingLists}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onSelectList={setActiveList}
            activeListId={activeList?.id}
        />
    )
  }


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
            <Button onClick={handleCreateNew} className="transform hover:scale-105 transition-transform" disabled={!userProfile?.verified}>
                <PlusCircle className="mr-2" />
                New List
            </Button>
          </CardHeader>
          <CardContent>
            <VerificationStatus />
          </CardContent>
        </Card>
        
        <NewListDialog
          open={isDialogOpen}
          onOpenChange={setIsDialogOpen}
          onSuccess={handleDialogSuccess}
          listToEdit={listToEdit}
        />
        
        {renderContent()}
      </div>
      <div className="lg:col-span-1">
        <ChatInterface activeList={activeList} />
      </div>
    </div>
  );
}
