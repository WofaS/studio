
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
import { auth } from "@/lib/firebase/auth";

export default function LoginPage() {
  const router = useRouter();
  const { login, loginWithGoogle, userProfile } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [isAwaitingRedirect, setIsAwaitingRedirect] = useState(false);

  const handleLoginRedirect = (role: 'Admin' | 'Agent' | 'Shopper') => {
    switch(role) {
      case 'Admin':
        router.push('/admin');
        break;
      case 'Agent':
        router.push('/agent');
        break;
      case 'Shopper':
        router.push('/shopper');
        break;
      default:
        router.push('/shopper');
    }
  }

  // This effect will run when the userProfile from the context is updated
  // and will perform the redirect if we are waiting for it.
  useEffect(() => {
    if (isAwaitingRedirect && userProfile) {
      handleLoginRedirect(userProfile.role);
    }
    // We only want this to run when userProfile or isAwaitingRedirect changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userProfile, isAwaitingRedirect]);


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setIsAwaitingRedirect(false);
    setError('');
    try {
      const profile = await login(email, password);
      // If the role is immediately available and correct, redirect.
      // Otherwise, set the flag to wait for the useEffect hook.
      if (profile.role !== 'Shopper') {
        handleLoginRedirect(profile.role);
      } else {
        setIsAwaitingRedirect(true);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to login.');
      setLoading(false);
    }
  }

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    setIsAwaitingRedirect(false);
    setError('');
    try {
        auth.useDeviceLanguage();
        const profile = await loginWithGoogle();
         if (profile.role !== 'Shopper') {
            handleLoginRedirect(profile.role);
        } else {
            setIsAwaitingRedirect(true);
        }
    } catch (err: any) {
        console.error("Google Login Error:", err);
        setError(err.message || 'Failed to login with Google.');
        setGoogleLoading(false);
    }
  }

  const showSpinner = loading || googleLoading || isAwaitingRedirect;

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
                {showSpinner && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isAwaitingRedirect ? 'Redirecting...' : 'Login'}
            </Button>
            <Button variant="outline" className="w-full" type="button" onClick={handleGoogleLogin} disabled={showSpinner}>
                 {showSpinner && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {isAwaitingRedirect ? 'Redirecting...' : 'Login with Google'}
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
