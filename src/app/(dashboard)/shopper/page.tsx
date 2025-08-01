'use client';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { TransactionList } from '@/components/transaction-list';
import { ChatInterface } from '@/components/chat-interface';
import { PlusCircle } from 'lucide-react';
import type { ShoppingRequest } from '@/lib/types';
import { useAuth } from '@/hooks/use-auth';
import { NewRequestDialog } from './new-request-dialog';
import { useState } from 'react';

// NOTE: This will be replaced with actual data fetching from Firestore.
const shopperRequests: ShoppingRequest[] = [];

export default function ShopperDashboard() {
  const { user } = useAuth();
  const shopperName = user?.displayName || 'Shopper';
  const [isNewRequestOpen, setIsNewRequestOpen] = useState(false);

  const handleRequestCreated = (newRequest: ShoppingRequest) => {
    // Here you would typically refetch the requests or add the new one to the local state
    // For now, we can just log it.
    console.log('New request created:', newRequest);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-6">
        <Card className="transform hover:scale-[1.01] hover:shadow-xl transition-all duration-300">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Welcome back, {shopperName}!</CardTitle>
              <CardDescription>
                Ready to find something new?
              </CardDescription>
            </div>
            <NewRequestDialog
              open={isNewRequestOpen}
              onOpenChange={setIsNewRequestOpen}
              onSuccess={handleRequestCreated}
            >
              <Button onClick={() => setIsNewRequestOpen(true)} className="transform hover:scale-105 transition-transform">
                <PlusCircle className="mr-2" />
                New Request
              </Button>
            </NewRequestDialog>
          </CardHeader>
        </Card>
        <TransactionList
          title="My Requests"
          description="Here's a list of your recent shopping requests."
          transactions={shopperRequests}
        />
      </div>
      <div className="lg:col-span-1">
        <ChatInterface />
      </div>
    </div>
  );
}
