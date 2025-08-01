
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
  createdAt: {
    seconds: number;
    nanoseconds: number;
  } | number;
};

// This can be used for the agent and admin transaction views later
export type Transaction = {
  id: string;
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

export type ChatMessage = {
    name: string;
    message: string;
    time: string;
    isSender: boolean;
    avatar: string;
}
