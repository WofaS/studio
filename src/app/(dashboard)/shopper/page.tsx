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
import { transactions } from '@/lib/data';

export default function ShopperDashboard() {
  const shopperName = 'Alice Johnson';
  const shopperTransactions = transactions.filter(
    (t) => t.shopper === shopperName
  );
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Welcome back, {shopperName}!</CardTitle>
              <CardDescription>
                Ready to find something new?
              </CardDescription>
            </div>
            <Button>
              <PlusCircle className="mr-2" />
              New Request
            </Button>
          </CardHeader>
        </Card>
        <TransactionList
          title="My Requests"
          description="Here's a list of your recent shopping requests."
          transactions={shopperTransactions}
        />
      </div>
      <div className="lg:col-span-1">
        <ChatInterface />
      </div>
    </div>
  );
}
