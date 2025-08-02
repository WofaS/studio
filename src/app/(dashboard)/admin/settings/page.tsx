import { getGlobalSettings } from '@/lib/firebase/settings';
import { SettingsForm } from './settings-form';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Suspense } from 'react';

async function Settings() {
    const settings = await getGlobalSettings();
    return <SettingsForm settings={settings} />;
}


export default function AdminSettingsPage() {
  return (
     <Card>
      <CardHeader>
        <CardTitle>Platform Settings</CardTitle>
        <CardDescription>
          Manage global settings for the application. Changes here affect all users.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Suspense fallback={<div className="text-center p-8">Loading settings...</div>}>
            <Settings />
        </Suspense>
      </CardContent>
    </Card>
  );
}
