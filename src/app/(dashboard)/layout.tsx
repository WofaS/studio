'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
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
  Repeat,
  Bot,
  ShoppingCart,
  Ticket,
  Users,
  Briefcase,
} from 'lucide-react';

type NavItem = {
  href: string;
  icon: React.ElementType;
  label: string;
  tooltip: string;
};

const navItems: Record<string, NavItem[]> = {
  shopper: [
    { href: '/shopper', icon: LayoutDashboard, label: 'Dashboard', tooltip: 'Dashboard' },
    { href: '#', icon: MessageSquare, label: 'Chat', tooltip: 'Chat' },
    { href: '#', icon: Ticket, label: 'Support Tickets', tooltip: 'Support' },
  ],
  agent: [
    { href: '/agent', icon: LayoutDashboard, label: 'Dashboard', tooltip: 'Dashboard' },
    { href: '#', icon: Briefcase, label: 'Available Jobs', tooltip: 'Jobs' },
    { href: '#', icon: Repeat, label: 'My Transactions', tooltip: 'Transactions' },
    { href: '#', icon: Ticket, label: 'Support Tickets', tooltip: 'Support' },
  ],
  admin: [
    { href: '/admin', icon: LayoutDashboard, label: 'Dashboard', tooltip: 'Dashboard' },
    { href: '/admin/recommend', icon: Bot, label: 'AI Recommend', tooltip: 'AI Agent Recommendations' },
    { href: '#', icon: Users, label: 'Manage Users', tooltip: 'Users' },
    { href: '#', icon: Ticket, label: 'All Tickets', tooltip: 'Support' },
  ],
};

function getRoleFromPath(pathname: string): keyof typeof navItems {
  if (pathname.startsWith('/admin')) return 'admin';
  if (pathname.startsWith('/agent')) return 'agent';
  return 'shopper';
}

function getPageTitle(pathname: string, role: string): string {
  const allNavItems = [...navItems.shopper, ...navItems.agent, ...navItems.admin];
  const item = allNavItems.find(it => it.href === pathname);
  if (item) return item.label;

  const roleCapitalized = role.charAt(0).toUpperCase() + role.slice(1);
  return `${roleCapitalized} Dashboard`;
}


export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const role = getRoleFromPath(pathname);
  const currentNavItems = navItems[role];
  const pageTitle = getPageTitle(pathname, role);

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
              <SidebarMenuItem key={item.href}>
                <Link href={item.href} passHref>
                  <SidebarMenuButton
                    isActive={pathname === item.href}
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
             <Link href="/" passHref>
                <SidebarMenuButton tooltip