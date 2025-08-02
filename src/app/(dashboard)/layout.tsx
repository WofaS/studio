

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
  ShieldAlert,
  Bell,
  BellRing,
  Cog,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { useAuth } from '@/hooks/use-auth';
import { Skeleton } from '@/components/ui/skeleton';
import type { UserProfile } from '@/hooks/use-auth';
import type { Notification } from '@/lib/types';
import { getNotificationsForUser, markNotificationsAsRead } from '@/lib/firebase/firestore';
import { Badge } from '@/components/ui/badge';
import { formatRelative } from 'date-fns';

type NavItem = {
  href: string;
  icon: React.ElementType;
  label: string;
  tooltip: string;
};

const navItems: Record<UserProfile['role'], NavItem[]> = {
  Shopper: [
    { href: '/shopper', icon: LayoutDashboard, label: 'Dashboard', tooltip: 'Dashboard' },
    { href: '/shopper/chat', icon: MessageSquare, label: 'Chat', tooltip: 'Chat' },
    { href: '/shopper/support', icon: Ticket, label: 'Support Tickets', tooltip: 'Support' },
  ],
  Agent: [
    { href: '/agent', icon: LayoutDashboard, label: 'Dashboard', tooltip: 'Dashboard' },
    { href: '/agent/jobs', icon: Briefcase, label: 'Available Jobs', tooltip: 'Jobs' },
    { href: '/agent/transactions', icon: Repeat, label: 'My Transactions', tooltip: 'Transactions' },
    { href: '/agent/chat', icon: MessageSquare, label: 'Chat', tooltip: 'Chat' },
    { href: '/agent/support', icon: Ticket, label: 'Support Tickets', tooltip: 'Support' },
  ],
  Admin: [
    { href: '/admin', icon: LayoutDashboard, label: 'Dashboard', tooltip: 'Dashboard' },
    { href: '/admin/recommend', icon: Bot, label: 'AI Recommend', tooltip: 'AI Agent Recommendations' },
    { href: '/admin/users', icon: Users, label: 'Manage Users', tooltip: 'Users' },
    { href: '/admin/support', icon: Ticket, label: 'All Tickets', tooltip: 'Support' },
    { href: '/admin/disputes', icon: ShieldAlert, label: 'Disputes', tooltip: 'Disputes' },
    { href: '/admin/settings', icon: Cog, label: 'Settings', tooltip: 'Platform Settings' },
  ],
};


function getPageTitle(pathname: string, role: UserProfile['role']): string {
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

function NotificationBell() {
    const { user } = useAuth();
    const router = useRouter();
    const [notifications, setNotifications] = React.useState<Notification[]>([]);
    const [unreadCount, setUnreadCount] = React.useState(0);

    React.useEffect(() => {
        if (!user) return;
        const unsubscribe = getNotificationsForUser(user.uid, (newNotifications) => {
            setNotifications(newNotifications);
            setUnreadCount(newNotifications.filter(n => !n.read).length);
        }, console.error);

        return () => unsubscribe();
    }, [user]);
    
    const handleOpenChange = (isOpen: boolean) => {
        if (!isOpen && unreadCount > 0 && user) {
            markNotificationsAsRead(user.uid);
        }
    }
    
    const handleNotificationClick = (notification: Notification) => {
        router.push(notification.link);
    };

    return (
        <DropdownMenu onOpenChange={handleOpenChange}>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                    <Bell className="h-5 w-5" />
                    {unreadCount > 0 && (
                        <Badge className="absolute -top-1 -right-1 h-4 w-4 justify-center p-0 text-xs" variant="destructive">
                            {unreadCount}
                        </Badge>
                    )}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-80" align="end">
                <DropdownMenuLabel>Notifications</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {notifications.length === 0 ? (
                    <DropdownMenuItem disabled>No new notifications</DropdownMenuItem>
                ) : (
                    notifications.map(notif => (
                        <DropdownMenuItem key={notif.id} className="flex flex-col items-start gap-1 whitespace-normal" onClick={() => handleNotificationClick(notif)}>
                            <div className="flex items-center w-full">
                                {!notif.read && <span className="h-2 w-2 rounded-full bg-primary mr-2"></span>}
                                <p className="flex-1 text-sm">{notif.message}</p>
                            </div>
                            <p className="text-xs text-muted-foreground self-end">
                                {formatRelative(new Date((notif.createdAt as any).seconds * 1000), new Date())}
                            </p>
                        </DropdownMenuItem>
                    ))
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}


export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, userProfile, loading, logout } = useAuth();

  React.useEffect(() => {
    if (loading) {
      return; // Wait until authentication state is resolved
    }

    if (!user) {
      router.push('/login');
      return;
    }

    // This is the safety net redirect logic.
    if (userProfile) {
      const rolePath = `/${userProfile.role.toLowerCase()}`;
      // Allow access to the shared profile page.
      if (pathname.startsWith('/profile')) {
        return;
      }
      // If user is not on a path for their designated dashboard, redirect them.
      if (!pathname.startsWith(rolePath)) {
        router.push(rolePath);
      }
    }
  }, [user, userProfile, loading, pathname, router]);


  if (loading || !user || !userProfile) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-muted/50">
        <div className="p-4 w-full max-w-7xl mx-auto">
          <div className="flex gap-4">
            <Skeleton className="h-[95vh] w-16 rounded-lg bg-card" />
            <div className="flex-1 space-y-4">
              <Skeleton className="h-14 w-full rounded-lg bg-card" />
              <Skeleton className="h-[85vh] w-full rounded-lg bg-card" />
            </div>
          </div>
        </div>
      </div>
    );
  }
  
  const role = userProfile.role;
  const currentNavItems = navItems[role];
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
            <div className="flex items-center gap-2">
                <NotificationBell />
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
