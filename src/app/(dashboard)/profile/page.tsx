import { ProfileForm } from "./profile-form";

export default function ProfilePage() {
    return (
        <div className="max-w-xl">
            <h1 className="text-3xl font-headline mb-2">Profile</h1>
            <p className="text-muted-foreground mb-6">Manage your account settings and personal details.</p>
            <ProfileForm />
        </div>
    )
}
