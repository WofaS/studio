
'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/use-auth';
import type { ShoppingList } from '@/lib/types';
import { getShoppingListsForAgent } from '@/lib/firebase/firestore';
import { ChatInterface } from '@/components/chat-interface';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { MessageSquare } from 'lucide-react';

export default function AgentDedicatedChatPage() {
  const { user } = useAuth();
  const [allLists, setAllLists] = useState<ShoppingList[]>([]);
  const [activeList, setActiveList] = useState<ShoppingList | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
        setLoading(false);
        return;
    }
    
    const unsubscribe = getShoppingListsForAgent(user.uid, (lists) => {
      const activeChats = lists.filter(l => l.status === 'Assigned' || l.status === 'In Progress')
                               .sort((a, b) => (b.createdAt as number) - (a.createdAt as number));
      setAllLists(activeChats);

      // This logic ensures the active list selection is stable across re-renders
      setActiveList(prevActiveList => {
        const currentActiveListStillExists = activeChats.some(l => l.id === prevActiveList?.id);
        if (currentActiveListStillExists) {
          // Find the updated version of the list
          return activeChats.find(l => l.id === prevActiveList!.id) || null;
        }
        // If the active list is gone or wasn't set, default to the most recent one
        return activeChats[0] || null;
      });
      
      setLoading(false);
    }, (error) => {
      console.error("Failed to fetch lists for chat:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleListChange = (listId: string) => {
    const list = allLists.find(l => l.id === listId);
    if (list) {
        setActiveList(list);
    }
  };

  return (
    <div className="flex flex-col h-full">
        {loading ? (
            <Card>
                <CardHeader>
                    <Skeleton className="h-8 w-48" />
                    <Skeleton className="h-4 w-64 mt-2" />
                </CardHeader>
                <CardContent>
                    <Skeleton className="h-96 w-full" />
                </CardContent>
            </Card>
        ) : allLists.length === 0 ? (
            <Card className="flex-grow flex flex-col items-center justify-center text-center">
                <CardHeader>
                    <div className="mx-auto bg-secondary rounded-full p-4 w-fit mb-4">
                        <MessageSquare className="h-10 w-10 text-muted-foreground" />
                    </div>
                    <CardTitle>No Active Chats</CardTitle>
                    <CardDescription>
                        When a shopper's job is assigned to you, the chat will appear here.
                    </CardDescription>
                </CardHeader>
            </Card>
        ) : (
            <div className="flex flex-col gap-4">
                 <Card>
                    <CardHeader>
                        <CardTitle>Select a Chat</CardTitle>
                        <CardDescription>Choose a shopping list to view the conversation with the shopper.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Select onValueChange={handleListChange} value={activeList?.id ?? ''}>
                            <SelectTrigger className="w-full md:w-1/2 lg:w-1/3">
                                <SelectValue placeholder="Select a shopping list..." />
                            </SelectTrigger>
                            <SelectContent>
                                {allLists.map(list => (
                                    <SelectItem key={list.id} value={list.id}>
                                        {list.listName} (with {list.shopperName || 'Shopper'})
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </CardContent>
                </Card>
                <ChatInterface activeList={activeList} />
            </div>
        )}
    </div>
  );
}
