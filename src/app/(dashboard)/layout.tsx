
'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarInset,
  SidebarTrigger,
  SidebarFooter,
} from '@/components/ui/sidebar';
import { DiBuyLogo } from '@/components/icons';
import {
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Bot,
  ShoppingCart,
  Ticket,
  Users,
  Briefcase,
  Moon,
  Sun,
  Repeat,
  User as UserIcon,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { useAuth } from '@/hooks/use-auth';
import { Skeleton } from '@/components/ui/skeleton';
import type { UserProfile } from '@/hooks/use-auth';

type NavItem = {
  href: string;
  icon: React.ElementType;
  label: string;
  tooltip: string;
};

const navItems: Record<string, NavItem[]> = {
  shopper: [
    { href: '/shopper', icon: LayoutDashboard, label: 'Dashboard', tooltip: 'Dashboard' },
    { href: '/shopper/chat', icon: MessageSquare, label: 'Chat', tooltip: 'Chat' },
    { href: '/shopper/support', icon: Ticket, label: 'Support Tickets', tooltip: 'Support' },
  ],
  agent: [
    { href: '/agent', icon: LayoutDashboard, label: 'Dashboard', tooltip: 'Dashboard' },
    { href: '/agent/jobs', icon: Briefcase, label: 'Available Jobs', tooltip: 'Jobs' },
    { href: '/agent/transactions', icon: Repeat, label: 'My Transactions', tooltip: 'Transactions' },
    { href: '/agent/support', icon: Ticket, label: 'Support Tickets', tooltip: 'Support' },
  ],
  admin: [
    { href: '/admin', icon: LayoutDashboard, label: 'Dashboard', tooltip: 'Dashboard' },
    { href: '/admin/recommend', icon: Bot, label: 'AI Recommend', tooltip: 'AI Agent Recommendations' },
    { href: '/admin/users', icon: Users, label: 'Manage Users', tooltip: 'Users' },
    { href: '/admin/support', icon: Ticket, label: 'All Tickets', tooltip: 'Support' },
  ],
};

function getRole(userProfile: UserProfile | null): keyof typeof navItems {
    if (!userProfile) return 'shopper'; // Default role
    return userProfile.role.toLowerCase() as keyof typeof navItems;
}


function getPageTitle(pathname: string, role: string): string {
    if (pathname.includes('/profile')) return 'My Profile';

    const allNavItems = Object.values(navItems).flat();
    const item = allNavItems.find(it => pathname.startsWith(it.href));

    if (item) return item.label;

    // Fallback title
    const roleCapitalized = role.charAt(0).toUpperCase() + role.slice(1);
    return `${roleCapitalized} Dashboard`;
}


function ThemeToggle() {
    const { setTheme, theme } = useTheme();

    return (
        <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
            aria-label="Toggle theme"
        >
            <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
        </Button>
    )
}


export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, userProfile, loading, logout } = useAuth();

  // This hook ensures the user is on the correct dashboard for their role.
  React.useEffect(() => {
    if (loading) {
      return; // Wait until authentication state is resolved
    }

    if (!userProfile) {
      // If loading is done and there's no user, redirect to login
      router.push('/login');
      return;
    }

    const rolePath = `/${userProfile.role.toLowerCase()}`;
    
    // If the user is on a dashboard path that doesn't match their role, redirect them.
    // The profile page is a shared exception.
    if (!pathname.startsWith(rolePath) && !pathname.startsWith('/profile')) {
      router.push(rolePath);
    }
  }, [userProfile, loading, pathname, router]);

  if (loading || !user || !userProfile) {
    return (
        <div className="flex items-center justify-center min-h-screen">
             <div className="p-4 w-full max-w-7xl mx-auto">
                <div className="flex gap-4">
                    <Skeleton className="h-[95vh] w-16 rounded-lg" />
                    <div className="flex-1 space-y-4">
                        <Skeleton className="h-14 w-full rounded-lg" />
                        <Skeleton className="h-[85vh] w-full rounded-lg" />
                    </div>
                </div>
            </div>
        </div>
    )
  }
  
  const role = getRole(userProfile);
  const currentNavItems = navItems[role] || navItems.shopper;
  const pageTitle = getPageTitle(pathname, role);


  const handleLogout = async () => {
    await logout();
    router.push('/login');
  }

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader className="p-2 justify-center">
            <div className="group-data-[collapsible=icon]:hidden">
                <DiBuyLogo />
            </div>
            <div className="hidden group-data-[collapsible=icon]:block">
                 <svg
                    role="img"
                    aria-label="DiBuy Logo"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-primary"
                >
                    <path d="M7 2h10l4 8-8 8-8-8z"></path>
                    <path d="M7 2L3 10l8 8 8-8-4-8"></path>
                    <path d="M12 22L7 10"></path>
                </svg>
            </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            {currentNavItems.map((item) => (
              <SidebarMenuItem key={`${item.href}-${item.label}`}>
                <Link href={item.href} passHref>
                  <SidebarMenuButton
                    isActive={pathname.startsWith(item.href)}
                    tooltip={{ children: item.tooltip }}
                  >
                    <item.icon />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </Link>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter>
             <SidebarMenuButton onClick={handleLogout} tooltip={{ children: "Log Out" }}>
                <LogOut />
                <span>Log Out</span>
            </SidebarMenuButton>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="flex items-center justify-between p-4 border-b">
            <div className="flex items-center gap-4">
                <SidebarTrigger className="md:hidden" />
                <h1 className="text-2xl font-headline font-semibold tracking-tight">{pageTitle}</h1>
            </div>
            <div className="flex items-center gap-4">
                <ThemeToggle />
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={user.photoURL ?? `https://i.pravatar.cc/40?u=${user.uid}`} alt={user.displayName ?? 'User'} />
                        <AvatarFallback>{user.email?.[0].toUpperCase()}</AvatarFallback>
                      </Avatar>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-56" align="end" forceMount>
                    <DropdownMenuLabel className="font-normal">
                      <div className="flex flex-col space-y-1">
                        <p className="text-sm font-medium leading-none">{user.displayName ?? 'User'}</p>
                        <p className="text-xs leading-none text-muted-foreground">
                          {user.email}
                        </p>
                      </div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                     <DropdownMenuItem asChild>
                      <Link href="/profile">
                        <UserIcon className="mr-2 h-4 w-4" />
                        <span>Profile</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={handleLogout}>
                      <LogOut className="mr-2 h-4 w-4" />
                      <span>Log out</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </header>
        <main className="flex-1 p-4 md:p-6 lg:p-8">
            {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
