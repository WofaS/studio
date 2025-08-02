

import type { Timestamp } from "firebase/firestore";

export type ShoppingListItem = {
  id: string;
  name: string;
  description?: string;
  quantity: number;
  price: number;
};

// Agent's payment details provided during a request
export type AgentPaymentDetails = {
  momoNumber: string;
  network: 'MTN' | 'Telecel' | 'AT' | 'G-Money';
  accountName: string; // The agent's name for confirmation
};

// Shopper's proof of payment
export type ShopperPaymentProof = {
  type: 'image' | 'transaction_id' | 'message';
  value: string; // URL for image, or the string for ID/message
};

// Represents one full payment lifecycle (e.g., for budget or commission)
export type PaymentLifecycle = {
  requested: boolean; // Agent has requested
  agentPaymentDetails?: AgentPaymentDetails; // Details provided by agent
  paid: boolean; // Shopper has submitted proof
  shopperProof?: ShopperPaymentProof; // The proof submitted by shopper
  confirmed: boolean; // Agent has confirmed receipt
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

  // New structured payment flow
  budgetPayment?: PaymentLifecycle;
  commissionPayment?: PaymentLifecycle;

  // Legacy fields for compatibility - will be phased out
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
