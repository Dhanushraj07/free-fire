'use client';
import { useState, useRef, useEffect } from 'react';
import {
  collection,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import {
  useFirestore,
  useCollection,
  useMemoFirebase,
  addDocumentNonBlocking,
} from '@/firebase';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { SendHorizonal } from 'lucide-react';
import type { RoomMatch, User, ChatMessage } from '@/lib/types';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';

type ChatDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  room: RoomMatch;
  roomOwner: User;
  currentUser: any; // Assuming firebase.User type
};

export function ChatDialog({ open, onOpenChange, room, roomOwner, currentUser }: ChatDialogProps) {
  const firestore = useFirestore();
  const [message, setMessage] = useState('');
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  // Only run the query if the dialog is open and firestore is available
  const chatMessagesQuery = useMemoFirebase(() => {
    if (!open || !firestore) return null;
    return query(
      collection(firestore, 'chatMessages'),
      where('roomMatchId', '==', room.id),
      orderBy('timestamp', 'asc')
    );
  }, [firestore, room.id, open]);

  const { data: messages, isLoading } = useCollection<ChatMessage>(chatMessagesQuery);
  
  useEffect(() => {
    // Scroll to bottom when new messages arrive
    if (open && scrollAreaRef.current) {
      setTimeout(() => {
        if(scrollAreaRef.current) {
            scrollAreaRef.current.scrollTo({ top: scrollAreaRef.current.scrollHeight, behavior: 'smooth' });
        }
      }, 100);
    }
  }, [messages, open]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firestore || message.trim() === '') return;

    const newMessage: Omit<ChatMessage, 'id' | 'timestamp'> = {
      roomMatchId: room.id,
      userId: currentUser.uid,
      message: message.trim(),
    };

    try {
      await addDocumentNonBlocking(collection(firestore, 'chatMessages'), {
          ...newMessage,
          timestamp: serverTimestamp()
      });
      setMessage('');
    } catch (error) {
      console.error('Error sending message:', error);
      // Optionally show a toast notification for the error
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Chat with {roomOwner.name}</DialogTitle>
          <DialogDescription>
            Discuss details for the room: {room.gameName} - {room.roomId}
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="h-[400px] w-full pr-4" ref={scrollAreaRef}>
          <div className="space-y-4 py-4">
            {isLoading && open && <Skeleton className="h-16 w-full" />}
            {open && messages?.map((msg) => {
              const isCurrentUser = msg.userId === currentUser.uid;
              const sender = isCurrentUser ? currentUser : roomOwner;
              const senderName = isCurrentUser ? (currentUser.displayName || 'You') : roomOwner.name;
              const senderAvatar = isCurrentUser ? currentUser.photoURL : roomOwner.avatarUrl;

              return (
                <div
                  key={msg.id}
                  className={cn(
                    'flex items-end gap-2',
                    isCurrentUser ? 'justify-end' : 'justify-start'
                  )}
                >
                  {!isCurrentUser && (
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={senderAvatar} />
                      <AvatarFallback>{senderName.charAt(0)}</AvatarFallback>
                    </Avatar>
                  )}
                  <div
                    className={cn(
                      'max-w-[75%] rounded-lg p-3 text-sm',
                      isCurrentUser
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted'
                    )}
                  >
                    <p>{msg.message}</p>
                    <p className={cn("text-xs mt-1", isCurrentUser ? "text-primary-foreground/70" : "text-muted-foreground/70")}>
                      {msg.timestamp ? formatDistanceToNow(new Date((msg.timestamp as Timestamp).seconds * 1000), { addSuffix: true }) : "sending..."}
                    </p>
                  </div>
                  {isCurrentUser && (
                     <Avatar className="h-8 w-8">
                      <AvatarImage src={senderAvatar} />
                      <AvatarFallback>{senderName.charAt(0)}</AvatarFallback>
                    </Avatar>
                  )}
                </div>
              );
            })}
             {!isLoading && open && messages?.length === 0 && (
                <div className="text-center text-muted-foreground py-16">
                    <p>No messages yet.</p>
                    <p>Start the conversation!</p>
                </div>
             )}
          </div>
        </ScrollArea>

        <DialogFooter>
          <form onSubmit={handleSendMessage} className="flex w-full items-center space-x-2">
            <Input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Type your message..."
              autoComplete="off"
            />
            <Button type="submit" size="icon" disabled={!message.trim()}>
              <SendHorizonal className="h-4 w-4" />
            </Button>
          </form>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
