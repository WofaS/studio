
'use server';

import { getAdminDb } from '@/lib/firebase/admin';
import type { AppSettings } from '@/lib/types';
import { FieldValue } from 'firebase-admin/firestore';

const DEFAULT_SETTINGS: AppSettings = {
    commission: {
        defaultRate: 10, // 10%
        agentSplit: 75, // 75% to agent, 25% to platform
    }
}

export async function getGlobalSettings(): Promise<AppSettings> {
    const db = getAdminDb();
    const settingsRef = db.collection('settings').doc('global');
    const settingsSnap = await settingsRef.get();

    if (!settingsSnap.exists) {
        // If settings don't exist, create them with defaults
        await settingsRef.set(DEFAULT_SETTINGS);
        return DEFAULT_SETTINGS;
    }
    
    // Merge defaults with existing settings to handle new additions
    const settingsData = settingsSnap.data();
    return {
        ...DEFAULT_SETTINGS,
        ...settingsData,
        commission: {
            ...DEFAULT_SETTINGS.commission,
            ...settingsData?.commission,
        }
    } as AppSettings;
}

export async function updateGlobalSettings(newSettings: AppSettings): Promise<void> {
    const db = getAdminDb();
    const settingsRef = db.collection('settings').doc('global');
    await settingsRef.set(newSettings, { merge: true });
}

export async function getCommissionRate(): Promise<number> {
    const settings = await getGlobalSettings();
    return settings.commission.defaultRate;
}
