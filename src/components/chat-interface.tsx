
"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Send } from "lucide-react"
import type { ChatMessage as ChatMessageType, ShoppingList } from "@/lib/types"
import { cn } from "@/lib/utils"
import { useAuth } from "@/hooks/use-auth";
import { useState, useEffect, useRef } from "react";
import { getChatMessages, sendChatMessage } from "@/lib/firebase/firestore";
import { Unsubscribe } from "firebase/firestore";
import { formatRelative } from "date-fns";
import { Skeleton } from "./ui/skeleton";

type ChatInterfaceProps = {
    activeList: ShoppingList | null;
}

export function ChatInterface({ activeList }: ChatInterfaceProps) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessageType[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);


  useEffect(() => {
    let unsubscribe: Unsubscribe | undefined;
    if (activeList && activeList.id) {
        setLoading(true);
        unsubscribe = getChatMessages(activeList.id, (newMessages) => {
            setMessages(newMessages);
            setLoading(false);
        });
    } else {
        setMessages([]);
    }

    return () => {
        if (unsubscribe) {
            unsubscribe();
        }
    }
  }, [activeList]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !user || !activeList) return;

    const messageData = {
        text: newMessage,
        senderId: user.uid,
        senderName: user.displayName || "User",
        photoURL: user.photoURL || `https://i.pravatar.cc/40?u=${user.uid}`,
    }
    
    try {
        await sendChatMessage(activeList.id, messageData);
        setNewMessage("");
    } catch(err) {
        console.error("Failed to send message", err);
    }
  }
  
  const canChat = activeList && activeList.status !== 'Pending' && activeList.status !== 'Cancelled';

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline">Chat with {activeList?.agentName ? 'Agent' : 'Agent'}</CardTitle>
        <CardDescription>
          {canChat ? `Chat for: ${activeList.listName}` : 'Select an active list to start chatting.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="space-y-6 h-80 overflow-y-auto p-4 border rounded-md bg-muted/50 flex flex-col">
            {loading ? (
                <div className="flex flex-col gap-4">
                    <Skeleton className="h-12 w-3/4 self-end" />
                    <Skeleton className="h-16 w-3/4 self-start" />
                    <Skeleton className="h-8 w-1/2 self-end" />
                </div>
            ) : messages.length === 0 ? (
                <div className="text-center text-muted-foreground h-full flex items-center justify-center">
                    {canChat ? "No messages yet. Say hello!" : "No active chat."}
                </div>
            ): messages.map((msg) => (
              <ChatMessage key={msg.id} {...msg} isSender={msg.senderId === user?.uid} />
            ))}
            <div ref={messagesEndRef} />
          </div>
          <form onSubmit={handleSendMessage} className="flex items-center space-x-2">
            <Input
              type="text"
              placeholder="Type your message..."
              className="flex-1"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              disabled={!canChat}
            />
            <Button type="submit" size="icon" disabled={!canChat || !newMessage.trim()}>
              <Send className="h-4 w-4" />
              <span className="sr-only">Send</span>
            </Button>
          </form>
        </div>
      </CardContent>
    </Card>
  )
}

function ChatMessage({ senderName, text, timestamp, isSender, photoURL }: ChatMessageType & { isSender: boolean}) {
    const time = timestamp ? formatRelative(new Date(timestamp.seconds * 1000), new Date()) : '...';

    return (
        <div className={cn("flex items-start gap-4", isSender && "justify-end")}>
            {!isSender && (
                <Avatar className="h-8 w-8">
                    <AvatarImage src={photoURL} />
                    <AvatarFallback>{senderName?.charAt(0)}</AvatarFallback>
                </Avatar>
            )}
             <div className={cn(
                "flex flex-col gap-1 items-start max-w-xs",
                isSender && "items-end"
             )}>
                <div
                    className={cn(
                    "rounded-lg p-3",
                    isSender
                        ? "bg-primary text-primary-foreground"
                        : "bg-card"
                    )}
                >
                    <p className="text-sm break-words">{text}</p>
                </div>
                 <span className="text-xs text-muted-foreground">{time}</span>
            </div>
            {isSender && (
                <Avatar className="h-8 w-8">
                    <AvatarImage src={photoURL} />
                    <AvatarFallback>You</AvatarFallback>
                </Avatar>
            )}
        </div>
    )
}
