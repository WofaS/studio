'use client';
import { useState } from 'react';
import type { UserProfile } from '@/hooks/use-auth';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { updateUserRole } from '@/lib/firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

type UserManagementTableProps = {
  users: UserProfile[];
};

export function UserManagementTable({ users: initialUsers }: UserManagementTableProps) {
  const { toast } = useToast();
  const [users, setUsers] = useState(initialUsers);
  const [loadingStates, setLoadingStates] = useState<Record<string, boolean>>({});

  const handleRoleChange = async (userId: string, newRole: 'Shopper' | 'Agent' | 'Admin') => {
    setLoadingStates(prev => ({ ...prev, [userId]: true }));
    try {
      await updateUserRole(userId, newRole);
      setUsers(prevUsers =>
        prevUsers.map(user =>
          user.uid === userId ? { ...user, role: newRole } : user
        )
      );
      toast({
        title: 'Success!',
        description: "User role has been updated.",
      });
    } catch (error) {
      console.error('Failed to update role:', error);
      toast({
        variant: "destructive",
        title: "Error updating role",
        description: "An unexpected error occurred. Please try again.",
      })
    } finally {
      setLoadingStates(prev => ({ ...prev, [userId]: false }));
    }
  };

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>User</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Phone</TableHead>
          <TableHead>Role</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((user) => (
          <TableRow key={user.uid}>
            <TableCell>
              <div className="flex items-center gap-3">
                <Avatar className="h-9 w-9">
                  <AvatarImage src={user.photoURL ?? `https://i.pravatar.cc/40?u=${user.uid}`} alt={user.displayName ?? 'User'} />
                  <AvatarFallback>{user.displayName?.[0].toUpperCase()}</AvatarFallback>
                </Avatar>
                <span className="font-medium">{user.displayName}</span>
              </div>
            </TableCell>
            <TableCell>{user.email}</TableCell>
            <TableCell>{user.phone || 'N/A'}</TableCell>
            <TableCell>
                <div className="flex items-center gap-2">
                    {loadingStates[user.uid] ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                        <Select
                            value={user.role}
                            onValueChange={(newRole: 'Shopper' | 'Agent' | 'Admin') => handleRoleChange(user.uid, newRole)}
                        >
                            <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Select role" />
                            </SelectTrigger>
                            <SelectContent>
                            <SelectItem value="Shopper">Shopper</SelectItem>
                            <SelectItem value="Agent">Agent</SelectItem>
                            <SelectItem value="Admin">Admin</SelectItem>
                            </SelectContent>
                        </Select>
                    )}
                </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
