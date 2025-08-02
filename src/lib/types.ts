

import type { Timestamp } from "firebase/firestore";

export type ShoppingListItem = {
  id: string;
  name: string;
  description?: string;
  quantity: number;
  price: number;
};

export type ShoppingList = {
  id: string;
  listName: string;
  items: ShoppingListItem[];
  shopperId: string;
  shopperName: string;
  agentId?: string;
  agentName?: string;
  budget: number;
  status: 'Pending' | 'Assigned' | 'In Progress' | 'Completed' | 'Cancelled';
  createdAt: Timestamp | number;
  commissionRate: number; // e.g., 25 for 25%

  // Payment Flow States
  budgetPayment?: {
    requested: boolean;
    paid: boolean;
    proofUrl?: string;
    confirmed: boolean;
  };
  commissionPayment?: {
    requested: boolean;
    paid: boolean;
    proofUrl?: string;
    confirmed: boolean;
  };

  // Legacy fields - will be deprecated but kept for compatibility
  budgetPaid: boolean;
  commissionPaid: boolean;
  disputeOpen: boolean;
};


// This can be used for the agent and admin transaction views later
export type Transaction = {
  id:string;
  item: string;
  shopper: string;
  agent: string;
  amount: number;
  status: 'Completed' | 'In Progress' | 'Cancelled';
  date: string;
};


export type User = {
    id: string;
    name: string;
    email: string;
    role: 'Shopper' | 'Agent';
    joined: string;
    avatar: string;
};

// Kept for backwards compatibility if needed, but UserProfile in use-auth is primary
export type Ticket = {
    id: string;
    subject: string;
    user: string;
    status: 'Open' | 'In Progress' | 'Closed';
    lastUpdate: string;
}

export type TicketResponse = {
    senderId: string;
    senderName: string;
    senderRole?: 'Admin' | 'Shopper' | 'Agent';
    message: string;
    createdAt: Timestamp | number;
    mediaUrls?: string[];
}

export type SupportTicket = {
  id: string;
  userId: string;
  subject: string;
  message: string;
  status: 'Open' | 'In Progress' | 'Closed';
  createdAt: Timestamp | number;
  responses?: TicketResponse[];
  mediaUrls?: string[];
  userRole?: 'Shopper' | 'Agent';
}


export type ChatMessage = {
    id: string;
    text: string;
    senderId: string;
    senderName: string;
    photoURL: string;
    timestamp: Timestamp | null;
}

// This is the source of truth for the User Profile shape.
export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  phone: string | null;
  role: 'Shopper' | 'Agent' | 'Admin';
  verified: boolean;
  createdAt: Timestamp;
}

export type Notification = {
    id: string;
    recipientId: string;
    message: string;
    link: string;
    read: boolean;
    createdAt: Timestamp;
}
