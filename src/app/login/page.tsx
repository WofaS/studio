
'use client';
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useAuth, UserProfile } from "@/hooks/use-auth";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DiBuyLogo } from "@/components/icons";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2 } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const { login, loginWithGoogle, userProfile, loading: authLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  
  const handleRedirect = (role: UserProfile['role']) => {
    const rolePath = `/${role.toLowerCase()}`;
    router.push(rolePath);
  }

  // This effect handles the case where a user is already logged in
  // and navigates to the login page.
  useEffect(() => {
    if (!authLoading && userProfile) {
      handleRedirect(userProfile.role);
    }
  }, [userProfile, authLoading, router]);


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const profile = await login(email, password);
      // The useEffect above will handle the redirect once userProfile is set.
    } catch (err: any) {
      setError(err.message || 'Failed to login.');
      setLoading(false);
    }
    // Don't setLoading(false) on success, because the page will be redirecting
  }

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    setError('');
    try {
        const profile = await loginWithGoogle();
        // The useEffect above will handle the redirect once userProfile is set.
    } catch (err: any) {
        console.error("Google Login Error:", err);
        setError(err.message || 'Failed to login with Google.');
        setGoogleLoading(false);
    }
  }

  // Show a spinner if any loading process is active.
  const showSpinner = loading || googleLoading || authLoading;

  // Don't render the form if we are still checking auth state and might redirect.
  if (authLoading && !userProfile) {
    return (
       <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin" />
       </div>
    )
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <Card className="mx-auto max-w-sm">
        <CardHeader className="text-center">
            <div className="mb-4 flex justify-center">
                <DiBuyLogo />
            </div>
          <CardTitle className="text-2xl font-headline">Login</CardTitle>
          <CardDescription>
            Enter your email below to login to your account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="m@example.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="grid gap-2">
              <div className="flex items-center">
                <Label htmlFor="password">Password</Label>
                <Link
                  href="/forgot-password"
                  className="ml-auto inline-block text-sm underline"
                >
                  Forgot your password?
                </Link>
              </div>
              <Input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            {error && (
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <Button type="submit" className="w-full" disabled={showSpinner}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Login
            </Button>
            <Button variant="outline" className="w-full" type="button" onClick={handleGoogleLogin} disabled={showSpinner}>
                 {googleLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Login with Google
            </Button>
          </form>
          <div className="mt-4 text-center text-sm">
            Don&apos;t have an account?{" "}
            <Link href="/signup" className="underline">
              Sign up
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
