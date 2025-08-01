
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
import { getShoppingListsForShopper } from '@/lib/firebase/firestore';
import { Skeleton } from '@/components/ui/skeleton';

export default function ShopperDashboard() {
  const { user } = useAuth();
  const shopperName = user?.displayName || 'Shopper';
  const [isNewListOpen, setIsNewListOpen] = useState(false);
  const [shoppingLists, setShoppingLists] = useState<ShoppingList[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      getShoppingListsForShopper(user.uid)
        .then(lists => {
          setShoppingLists(lists);
          setLoading(false);
        })
        .catch(err => {
            console.error("Error fetching shopping lists:", err);
            setLoading(false);
        });
    } else {
        setLoading(false);
    }
  }, [user]);


  const handleListCreated = (newList: ShoppingList) => {
    setShoppingLists(prevLists => [newList, ...prevLists]);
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
            <NewListDialog
              open={isNewListOpen}
              onOpenChange={setIsNewListOpen}
              onSuccess={handleListCreated}
            >
              <Button onClick={() => setIsNewListOpen(true)} className="transform hover:scale-105 transition-transform">
                <PlusCircle className="mr-2" />
                New List
              </Button>
            </NewListDialog>
          </CardHeader>
        </Card>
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
            description="Here's a list of your recent shopping lists."
            lists={shoppingLists}
            />
        )}
      </div>
      <div className="lg:col-span-1">
        <ChatInterface />
      </div>
    </div>
  );
}
