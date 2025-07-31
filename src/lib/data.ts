export type Transaction = {
  id: string;
  item: string;
  shopper: string;
  agent: string;
  amount: number;
  status: 'Pending' | 'In Progress' | 'Completed' | 'Cancelled';
  date: string;
};

export const transactions: Transaction[] = [
  { id: 'TXN75638', item: 'Apple Macbook Pro 16"', shopper: 'Alice Johnson', agent: 'Bob Williams', amount: 2499.99, status: 'Completed', date: '2023-10-25' },
  { id: 'TXN94837', item: 'Sony WH-1000XM5 Headphones', shopper: 'Charlie Brown', agent: 'Diana Prince', amount: 399.00, status: 'In Progress', date: '2023-10-28' },
  { id: 'TXN12389', item: 'Custom Mechanical Keyboard', shopper: 'Eve Adams', agent: 'Frank Miller', amount: 250.50, status: 'In Progress', date: '2023-10-29' },
  { id: 'TXN58372', item: 'Nike Air Jordan 1', shopper: 'Grace Lee', agent: 'Bob Williams', amount: 180.00, status: 'Pending', date: '2023-10-30' },
  { id: 'TXN83940', item: 'Samsung Odyssey G9 Monitor', shopper: 'Henry Wilson', agent: 'Diana Prince', amount: 1399.00, status: 'Cancelled', date: '2023-10-26' },
];

export type User = {
    id: string;
    name: string;
    email: string;
    role: 'Shopper' | 'Agent';
    joined: string;
    avatar: string;
};

export const users: User[] = [
    { id: 'USR001', name: 'Alice Johnson', email: 'alice@example.com', role: 'Shopper', joined: '2023-01-15', avatar: '1' },
    { id: 'USR002', name: 'Bob Williams', email: 'bob@example.com', role: 'Agent', joined: '2023-02-20', avatar: '2' },
    { id: 'USR003', name: 'Charlie Brown', email: 'charlie@example.com', role: 'Shopper', joined: '2023-03-10', avatar: '3' },
    { id: 'USR004', name: 'Diana Prince', email: 'diana@example.com', role: 'Agent', joined: '2023-04-05', avatar: '4' },
    { id: 'USR005', name: 'Eve Adams', email: 'eve@example.com', role: 'Shopper', joined: '2023-05-21', avatar: '5' },
];

export type Ticket = {
    id: string;
    subject: string;
    user: string;
    status: 'Open' | 'In Progress' | 'Closed';
    lastUpdate: string;
}

export const tickets: Ticket[] = [
    { id: 'TKT-001', subject: 'Late Delivery', user: 'Alice Johnson', status: 'Open', lastUpdate: '2 hours ago' },
    { id: 'TKT-002', subject: 'Payment Issue', user: 'Charlie Brown', status: 'In Progress', lastUpdate: '1 day ago' },
    { id: 'TKT-003', subject: 'Incorrect Item Received', user: 'Eve Adams', status: 'Closed', lastUpdate: '3 days ago' },
];

export type ChatMessage = {
    name: string;
    message: string;
    time: string;
    isSender: boolean;
    avatar: string;
}

export const chatMessages: ChatMessage[] = [
    { name: 'Bob Williams', message: 'Hi Alice, I\'ve found the Macbook you were looking for. It\'s available in Space Gray. Should I proceed?', time: '10:30 AM', isSender: false, avatar: '2' },
    { name: 'You', message: 'Hi Bob! That\'s great news. Yes, please proceed with Space Gray. Thanks!', time: '10:31 AM', isSender: true, avatar: '1' },
    { name: 'Bob Williams', message: 'Perfect. I\'m making the purchase now. I\'ll update you with the tracking information shortly.', time: '10:32 AM', isSender: false, avatar: '2' },
]