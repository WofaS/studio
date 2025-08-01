
import { UserManagementTable } from './user-table';
import { getAdminUsers } from '@/lib/firebase/admin-firestore';
import type { UserProfile } from '@/lib/types';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Suspense } from 'react';

async function UserTable() {
    const users = await getAdminUsers();
    return <UserManagementTable users={users as UserProfile[]} />;
}


export default function ManageUsersPage() {
  return (
     <Card>
      <CardHeader>
        <CardTitle>User Management</CardTitle>
        <CardDescription>
          View and manage user roles and verification status across the platform.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<div className="text-center p-8">Loading users...</div>}>
            <UserTable />
        </Suspense>
      </CardContent>
    </Card>
  );
}
