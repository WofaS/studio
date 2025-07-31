import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import type { Transaction } from '@/lib/types';

type TransactionListProps = {
  title: string;
  description: string;
  transactions: Transaction[];
};

export function TransactionList({
  title,
  description,
  transactions,
}: TransactionListProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {transactions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
                No transactions to display.
            </div>
        ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Item</TableHead>
              <TableHead>Agent</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.map((transaction) => (
              <TableRow key={transaction.id}>
                <TableCell className="font-medium">{transaction.item}</TableCell>
                <TableCell>{transaction.agent}</TableCell>
                <TableCell className="text-right">
                  ${transaction.amount.toFixed(2)}
                </TableCell>
                <TableCell>
                  <Badge
                    variant={
                      transaction.status === 'Completed'
                        ? 'default'
                        : transaction.status === 'In Progress'
                          ? 'secondary'
                          : transaction.status === 'Cancelled'
                            ? 'destructive'
                            : 'outline'
                    }
                  >
                    {transaction.status}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        )}
      </CardContent>
    </Card>
  );
}