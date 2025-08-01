export type ShoppingRequest = {
  id: string;
  item: string;
  shopperId: string;
  shopperName: string;
  agentId?: string;
  agentName?: string;
  description: string;
  budget: number;
  status: 'Pending' | 'Assigned' | 'In Progress' | 'Completed' | 'Cancelled';
  createdAt: number; // Unix timestamp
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

export type ChatMessage = {
    name: string;
    message: string;
    time: string;
    isSender: boolean;
    avatar: string;
}
