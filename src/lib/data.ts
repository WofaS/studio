export type Transaction = {
  id: string;
  item: string;
  shopper: string;
  agent: string;
  amount: number;
  status: 'Pending' | 'In Progress' | 'Completed' | 'Cancelled';
  date: string;
};

export const transactions: Transaction[] = [];

export type User = {
    id: string;
    name: string;
    email: string;
    role: 'Shopper' | 'Agent';
    joined: string;
    avatar: string;
};

export const users: User[] = [];

export type Ticket = {
    id: string;
    subject: string;
    user: string;
    status: 'Open' | 'In Progress' | 'Closed';
    lastUpdate: string;
}

export const tickets: Ticket[] = [];

export type ChatMessage = {
    name: string;
    message: string;
    time: string;
    isSender: boolean;
    avatar: string;
}

export const chatMessages: ChatMessage[] = []
