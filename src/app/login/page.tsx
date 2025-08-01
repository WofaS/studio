
'use client';
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";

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
  const { login, loginWithGoogle, userProfile, loading: authLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  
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
  // and will perform the redirect.
  useEffect(() => {
    if (userProfile) {
      handleLoginRedirect(userProfile.role);
    }
  }, [userProfile]);


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      // The onAuthStateChanged listener in useAuth will now handle setting the
      // user profile and triggering the useEffect hook above for redirection.
      await login(email, password);
    } catch (err: any) {
      setError(err.message || 'Failed to login.');
      setLoading(false);
    }
  }

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    setError('');
    try {
        auth.useDeviceLanguage();
        // The onAuthStateChanged listener will handle the redirection.
        await loginWithGoogle();
    } catch (err: any) {
        console.error("Google Login Error:", err);
        setError(err.message || 'Failed to login with Google.');
        setGoogleLoading(false);
    }
  }

  const showSpinner = loading || googleLoading || authLoading;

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
                {authLoading ? 'Authenticating...' : 'Login'}
            </Button>
            <Button variant="outline" className="w-full" type="button" onClick={handleGoogleLogin} disabled={showSpinner}>
                 {showSpinner && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {authLoading ? 'Authenticating...' : 'Login with Google'}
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
