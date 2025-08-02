
import type { Timestamp } from "firebase/firestore";

export type ShoppingListItem = {
  id: string;
  name: string;
  description?: string;
  quantity: number;
  price: number;
};

export type AgentPaymentDetails = {
  momoNumber: string;
  network: 'MTN' | 'Telecel' | 'AT' | 'G-Money';
  accountName: string;
};

export type ShopperPaymentProof = {
  type: 'image' | 'transaction_id' | 'message';
  value: string; // URL for image, or the string for ID/message
  createdAt?: Timestamp;
};

export type PaymentLifecycle = {
  requested: boolean;
  agentPaymentDetails?: AgentPaymentDetails;
  paid: boolean;
  shopperProof?: ShopperPaymentProof;
  confirmed: boolean;
};

export type DisputeMessage = {
  id: string;
  senderId: string;
  senderName: string;
  message: string;
  createdAt: Timestamp;
  senderRole?: 'Admin' | 'Shopper' | 'Agent';
};

export type Dispute = {
  raisedBy: 'Shopper' | 'Agent';
  reason: string;
  status: 'Negotiating' | 'Awaiting Admin' | 'Resolved';
  createdAt: Timestamp;
  resolvedAt?: Timestamp;
  history: {
    status: Dispute['status'];
    updatedAt: Timestamp;
    updatedBy: string; // User ID or 'system'
  }[];
  resolution?: string;
};

export type Rating = {
  rating: number;
  comment?: string;
  from: 'Shopper' | 'Agent';
  createdAt: Timestamp;
}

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
  commissionRate: number;

  budgetPayment?: PaymentLifecycle;
  commissionPayment?: PaymentLifecycle;
  
  disputeOpen: boolean; // Keep for legacy queries and simple filtering
  dispute?: Dispute;

  shopperHasRated?: boolean;
  agentHasRated?: boolean;

  // Legacy fields for compatibility - will be phased out
  budgetPaid: boolean;
  commissionPaid: boolean;
};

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

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  phone: string | null;
  role: 'Shopper' | 'Agent' | 'Admin';
  verified: boolean;
  createdAt: Timestamp;
  rating?: {
    average: number;
    count: number;
  };
}

export type Notification = {
    id: string;
    recipientId: string;
    message: string;
    link: string;
    read: boolean;
    createdAt: Timestamp;
}

export type AppSettings = {
    commission: {
        defaultRate: number; // e.g. 10 for 10%
        agentSplit: number; // e.g. 75 for 75%
    }
}
