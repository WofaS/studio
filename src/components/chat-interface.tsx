"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Send } from "lucide-react"
import type { ChatMessage as ChatMessageType } from "@/lib/types"
import { cn } from "@/lib/utils";

// NOTE: This will be replaced with actual data fetching from Firestore.
const chatMessages: ChatMessageType[] = []

export function ChatInterface() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline">Chat with Agent</CardTitle>
        <CardDescription>
          No active chat. Start a new request to begin.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="space-y-6 h-80 overflow-y-auto p-4 border rounded-md bg-muted/50">
            {chatMessages.length === 0 ? (
                <div className="text-center text-muted-foreground h-full flex items-center justify-center">No messages yet.</div>
            ): chatMessages.map((msg, index) => (
              <ChatMessage key={index} {...msg} />
            ))}
          </div>
          <div className="flex items-center space-x-2">
            <Input
              type="text"
              placeholder="Type your message..."
              className="flex-1"
              disabled={chatMessages.length === 0}
            />
            <Button type="submit" size="icon" disabled={chatMessages.length === 0}>
              <Send className="h-4 w-4" />
              <span className="sr-only">Send</span>
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function ChatMessage({ name, message, time, isSender, avatar }: ChatMessageType) {
    return (
        <div className={cn("flex items-start gap-4", isSender && "justify-end")}>
            {!isSender && (
                <Avatar className="h-8 w-8">
                    <AvatarImage src={`https://i.pravatar.cc/40?u=${avatar}`} />
                    <AvatarFallback>{name.charAt(0)}</AvatarFallback>
                </Avatar>
            )}
             <div className={cn(
                "flex flex-col gap-1 items-start",
                isSender && "items-end"
             )}>
                <div
                    className={cn(
                    "rounded-lg p-3 max-w-xs",
                    isSender
                        ? "bg-primary text-primary-foreground"
                        : "bg-card"
                    )}
                >
                    <p className="text-sm">{message}</p>
                </div>
                 <span className="text-xs text-muted-foreground">{time}</span>
            </div>
            {isSender && (
                <Avatar className="h-8 w-8">
                    <AvatarImage src={`https://i.pravatar.cc/40?u=${avatar}`} />
                    <AvatarFallback>You</AvatarFallback>
                </Avatar>
            )}
        </div>
    )
}