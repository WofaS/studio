import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DiBuyLogo } from '@/components/icons';
import { ShoppingCart, UserCog, ShieldCheck } from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';

export default function LandingPage() {
  return (
    <div className="flex flex-col min-h-dvh bg-background">
      <header className="container mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
        <DiBuyLogo />
        <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button variant="ghost" asChild>
                <Link href="/login">Login</Link>
            </Button>
            <Button asChild>
                <Link href="/signup">Sign Up</Link>
            </Button>
        </div>
      </header>
      <main className="flex-grow container mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-center justify-center text-center py-16">
        <h1 className="text-4xl md:text-6xl font-headline font-bold tracking-tight mb-4">
          Your Personal Shopping, <span className="text-primary">Simplified.</span>
        </h1>
        <p className="max-w-2xl mb-10 text-lg text-muted-foreground">
          Connect with expert agents who shop for you, so you can save time and get exactly what you want. Track everything from request to delivery.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full max-w-5xl">
          <Card className="text-center transform hover:scale-105 hover:shadow-xl transition-all duration-300">
            <CardHeader className="items-center">
              <div className="mx-auto bg-primary/10 rounded-full p-4 w-fit mb-2">
                <ShoppingCart className="h-8 w-8 text-primary" />
              </div>
              <CardTitle className="font-headline">As a Shopper</CardTitle>
              <CardDescription>Ready to buy something?</CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild className="w-full font-semibold">
                <Link href="/shopper">Go to Dashboard</Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="text-center transform hover:scale-105 hover:shadow-xl transition-all duration-300 border-primary shadow-lg">
            <CardHeader className="items-center">
              <div className="mx-auto bg-primary/10 rounded-full p-4 w-fit mb-2">
                <UserCog className="h-8 w-8 text-primary" />
              </div>
              <CardTitle className="font-headline">As an Agent</CardTitle>
              <CardDescription>Ready to shop for others?</CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild className="w-full font-semibold">
                <Link href="/agent">Go to Dashboard</Link>
              </Button>
            </CardContent>
          </Card>

          <Card className="text-center transform hover:scale-105 hover:shadow-xl transition-all duration-300">
            <CardHeader className="items-center">
              <div className="mx-auto bg-primary/10 rounded-full p-4 w-fit mb-2">
                <ShieldCheck className="h-8 w-8 text-primary" />
              </div>
              <CardTitle className="font-headline">As an Admin</CardTitle>
              <CardDescription>Manage the platform.</CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild className="w-full font-semibold">
                <Link href="/admin">Go to Dashboard</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
      <footer className="py-6 text-center text-muted-foreground text-sm">
        © {new Date().getFullYear()} DiBuy. All Rights Reserved.
      </footer>
    </div>
  );
}
