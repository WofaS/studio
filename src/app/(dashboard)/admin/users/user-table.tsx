'use client';
import { useState } from 'react';
import type { UserProfile } from '@/hooks/use-auth';
import { useAuth } from '@/hooks/use-auth';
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
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

type UserManagementTableProps = {
  users: UserProfile[];
};

export function UserManagementTable({ users: initialUsers }: UserManagementTableProps) {
  const { toast } = useToast();
  const { user } = useAuth(); // Get the current admin user
  const [users, setUsers] = useState(initialUsers);
  const [loadingStates, setLoadingStates] = useState<Record<string, boolean>>({});

  const handleRoleChange = async (userId: string, newRole: 'Shopper' | 'Agent' | 'Admin') => {
    if (!user) {
        toast({
            variant: "destructive",
            title: "Authentication Error",
            description: "You must be logged in to change roles.",
        });
        return;
    }

    // Prevent an admin from demoting themselves if they are the only admin
    const adminCount = users.filter(u => u.role === 'Admin').length;
    const targetUser = users.find(u => u.uid === userId);
    if (adminCount <= 1 && targetUser?.role === 'Admin' && newRole !== 'Admin') {
         toast({
            variant: "destructive",
            title: "Cannot demote the last admin",
            description: "The platform must have at least one administrator.",
        });
        return;
    }


    setLoadingStates(prev => ({ ...prev, [userId]: true }));
    try {
        const response = await fetch('/api/set-role', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ uid: userId, newRole, currentUserId: user.uid }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to update role.');
        }

      setUsers(prevUsers =>
        prevUsers.map(u =>
          u.uid === userId ? { ...u, role: newRole } : u
        )
      );
      toast({
        title: 'Success!',
        description: `User role has been updated to ${newRole}. The user may need to log out and log back in to see the change.`,
      });
    } catch (error: any) {
      console.error('Failed to update role:', error);
      toast({
        variant: "destructive",
        title: "Error updating role",
        description: error.message || "An unexpected error occurred. Please try again.",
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
        {users.map((u) => (
          <TableRow key={u.uid}>
            <TableCell>
              <div className="flex items-center gap-3">
                <Avatar className="h-9 w-9">
                  <AvatarImage src={u.photoURL ?? `https://i.pravatar.cc/40?u=${u.uid}`} alt={u.displayName ?? 'User'} />
                  <AvatarFallback>{u.displayName?.[0].toUpperCase()}</AvatarFallback>
                </Avatar>
                <span className="font-medium">{u.displayName}</span>
              </div>
            </TableCell>
            <TableCell>{u.email}</TableCell>
            <TableCell>{u.phone || 'N/A'}</TableCell>
            <TableCell>
                <div className="flex items-center gap-2">
                    {loadingStates[u.uid] ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                        <Select
                            value={u.role}
                            onValueChange={(newRole: 'Shopper' | 'Agent' | 'Admin') => handleRoleChange(u.uid, newRole)}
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
