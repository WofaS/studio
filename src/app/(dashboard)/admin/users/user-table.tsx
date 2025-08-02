

'use client';
import { useState } from 'react';
import type { UserProfile } from '@/lib/types';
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
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';
import { Loader2, ShieldCheck, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { updateUserVerification } from '@/lib/firebase/firestore';


type UserManagementTableProps = {
  users: UserProfile[];
};

function formatDate(timestamp: any) {
    if (!timestamp) return 'N/A';
    // The timestamp is now passed as a number (milliseconds) from the server component
    const date = new Date(timestamp);
    return format(date, "MMM d, yyyy");
}


export function UserManagementTable({ users: initialUsers }: UserManagementTableProps) {
  const { toast } = useToast();
  const { user, forceRefresh } = useAuth(); // Get the current admin user and the refresh function
  const [users, setUsers] = useState(initialUsers);
  const [loadingStates, setLoadingStates] = useState<Record<string, { role?: boolean; verified?: boolean }>>({});

  const handleRoleChange = async (userId: string, newRole: 'Shopper' | 'Agent' | 'Admin') => {
    if (!user) {
        toast({
            variant: "destructive",
            title: "Authentication Error",
            description: "You must be logged in to change roles.",
        });
        return;
    }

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

    setLoadingStates(prev => ({ ...prev, [userId]: { ...prev[userId], role: true } }));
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
      
      // THIS IS THE CRITICAL FIX: Force refresh the admin's token
      await forceRefresh();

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
      setLoadingStates(prev => ({ ...prev, [userId]: { ...prev[userId], role: false } }));
    }
  };

  const handleVerificationChange = async (userId: string, isVerified: boolean) => {
    setLoadingStates(prev => ({ ...prev, [userId]: { ...prev[userId], verified: true } }));
    try {
      await updateUserVerification(userId, isVerified);

      setUsers(prevUsers =>
        prevUsers.map(u =>
          u.uid === userId ? { ...u, verified: isVerified } : u
        )
      );
      toast({
        title: 'Success!',
        description: `User verification status updated.`,
      });
    } catch (error: any) {
      console.error('Failed to update verification status:', error);
      toast({
        variant: "destructive",
        title: "Error updating status",
        description: error.message || "An unexpected error occurred. Please try again.",
      });
    } finally {
      setLoadingStates(prev => ({ ...prev, [userId]: { ...prev[userId], verified: false } }));
    }
  };


  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>User</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Rating</TableHead>
          <TableHead>Role</TableHead>
          <TableHead>Joined</TableHead>
          <TableHead className="text-center">Verified</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((u) => (
          <TableRow key={u.uid}>
            <TableCell>
              <div className="flex items-center gap-3">
                <Avatar className="h-9 w-9">
                  <AvatarImage src={u.photoURL ?? undefined} alt={u.displayName ?? 'User'} />
                  <AvatarFallback>{u.displayName?.[0].toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="flex flex-col">
                    <span className="font-medium">{u.displayName}</span>
                    <span className="text-xs text-muted-foreground">{u.phone || 'No phone'}</span>
                </div>
              </div>
            </TableCell>
            <TableCell>{u.email}</TableCell>
            <TableCell>
                {u.rating ? (
                    <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                        <span className="font-semibold">{u.rating.average.toFixed(1)}</span>
                        <span className="text-xs text-muted-foreground">({u.rating.count})</span>
                    </div>
                ) : (
                    <span className="text-xs text-muted-foreground">No ratings</span>
                )}
            </TableCell>
            <TableCell>
                <div className="flex items-center gap-2">
                    {loadingStates[u.uid]?.role ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                        <Select
                            value={u.role}
                            onValueChange={(newRole: 'Shopper' | 'Agent' | 'Admin') => handleRoleChange(u.uid, newRole)}
                            disabled={user?.uid === u.uid && u.role === 'Admin' && users.filter(usr => usr.role === 'Admin').length === 1}
                        >
                            <SelectTrigger className="w-[120px]">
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
            <TableCell>{formatDate(u.createdAt)}</TableCell>
             <TableCell className="text-center">
                <div className="flex items-center justify-center gap-2">
                    {loadingStates[u.uid]?.verified ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                        <Switch
                            id={`verified-switch-${u.uid}`}
                            checked={u.verified}
                            onCheckedChange={(isChecked) => handleVerificationChange(u.uid, isChecked)}
                            aria-label="Verified status"
                        />
                    )}
                     {u.verified && <ShieldCheck className="h-5 w-5 text-green-500" />}
                </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
