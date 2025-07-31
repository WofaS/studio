export type Transaction = {
  id: string;
  item: string;
  shopper: string;
  agent: string;
  amount: number;
  status: 'Pending' | 'In Progress' | 'Completed' | 'Cancelled';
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

export type ChatMessage = {
    name: string;
    message: string;
    time: string;
    isSender: boolean;
    avatar: string;
}
