'use client';
import { notFound, useRouter } from 'next/navigation';
import React, { useMemo, useState, useEffect } from 'react';
import { 
  Swords, 
  Users, 
  User, 
  MapPin, 
  BarChart3, 
  Clock, 
  ShieldCheck, 
  Crown,
  KeyRound,
  MessageSquare,
  ClipboardCopy,
  UserCheck,
  Send,
  Trash2,
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { collection, doc, query, where, serverTimestamp, arrayUnion, Timestamp, orderBy } from 'firebase/firestore';

import type { RoomMatch, User as UserType, JoinRequest, ChatMessage } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import ReputationAssessment from './reputation-assessment';
import { useDoc, useCollection, useUser, useFirestore, useMemoFirebase, addDocumentNonBlocking, updateDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

function MatchTypeIcon({ type, className }: { type: RoomMatch['matchType'], className?: string }) {
  const props = { className: cn("h-4 w-4", className) };
  if (type === 'Solo') return <User {...props} />;
  if (type === 'Duo') return <Users {...props} />;
  if (type === 'Squad') return <Users {...props} />;
  return <Swords {...props} />;
}

function ParticipantList({ participantIds }: { participantIds: string[] }) {
    const firestore = useFirestore();
    
    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center"><Users className="mr-2" /> Participants ({participantIds.length})</CardTitle>
            </CardHeader>
            <CardContent>
                <ScrollArea className="h-48">
                    <div className="space-y-4">
                        {participantIds.map(id => <ParticipantItem key={id} userId={id} />)}
                    </div>
                </ScrollArea>
            </CardContent>
        </Card>
    );
}

function ParticipantItem({ userId }: { userId: string }) {
    const firestore = useFirestore();
    const userRef = useMemoFirebase(() => firestore ? doc(firestore, 'users', userId) : null, [firestore, userId]);
    const {data: user, isLoading} = useDoc<UserType>(userRef);

    if (isLoading || !user) return <Skeleton className="h-12 w-full" />;

    return (
        <div className="flex items-center gap-3">
            <Avatar>
                <AvatarImage src={user.avatarUrl} />
                <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
            </Avatar>
            <span className="font-medium">{user.name}</span>
            {user.isVerified && <ShieldCheck className="h-4 w-4 text-accent-foreground fill-accent" />}
        </div>
    );
}

function ChatBox({ room, user, owner, participants }: { room: RoomMatch, user: any, owner: UserType, participants: UserType[] }) {
    const firestore = useFirestore();
    const [message, setMessage] = useState('');
    const scrollAreaRef = useMemo(() => React.createRef<HTMLDivElement>(), []);

    const messagesQuery = useMemoFirebase(() => {
        if (!firestore || !room?.id) return null;
        return query(collection(firestore, 'chatMessages'), where('roomMatchId', '==', room.id), orderBy('timestamp', 'asc'));
    }, [firestore, room?.id]);

    const { data: messages, isLoading } = useCollection<ChatMessage>(messagesQuery);
    
    const allUsers = useMemo(() => {
        const usersMap: Record<string, UserType> = {};
        if (owner) usersMap[owner.id] = owner;
        if (participants) {
            participants.forEach(p => {
                if(p) usersMap[p.id] = p;
            });
        }
        if (user) {
            usersMap[user.uid] = {
                id: user.uid,
                name: user.displayName || 'You',
                email: user.email || '',
                avatarUrl: user.photoURL || `https://api.dicebear.com/8.x/bottts/svg?seed=${user.displayName}`,
                isVerified: false,
                reputationScore: 0,
                region: 'Global',
                inGameId: '',
            }
        }
        return usersMap;
    }, [owner, participants, user]);

    useEffect(() => {
        if (scrollAreaRef.current) {
            scrollAreaRef.current.scrollTo({ top: scrollAreaRef.current.scrollHeight, behavior: 'smooth' });
        }
    }, [messages, scrollAreaRef]);

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!firestore || !user || !message.trim()) return;
        addDocumentNonBlocking(collection(firestore, 'chatMessages'), {
            roomMatchId: room.id,
            userId: user.uid,
            message: message.trim(),
            timestamp: serverTimestamp(),
        });
        setMessage('');
    }

    return (
        <Card className="flex flex-col">
            <CardHeader>
                <CardTitle className="flex items-center"><MessageSquare className="mr-2" /> Room Chat</CardTitle>
            </CardHeader>
            <CardContent className="flex-grow">
                 <ScrollArea className="h-72 pr-4" ref={scrollAreaRef}>
                    <div className="space-y-4">
                        {isLoading && <Skeleton className="h-16 w-full" />}
                        {messages?.map(msg => {
                            const sender = allUsers[msg.userId];
                            const isCurrentUser = msg.userId === user.uid;
                            if (!sender) return null;
                            return (
                                <div key={msg.id} className={cn("flex items-end gap-2", isCurrentUser ? "justify-end" : "justify-start")}>
                                     {!isCurrentUser && (
                                        <Avatar className="h-8 w-8">
                                            <AvatarImage src={sender.avatarUrl} />
                                            <AvatarFallback>{sender.name.charAt(0)}</AvatarFallback>
                                        </Avatar>
                                    )}
                                    <div className={cn("max-w-[75%] rounded-lg p-3 text-sm", isCurrentUser ? "bg-primary text-primary-foreground" : "bg-muted")}>
                                        {!isCurrentUser && <div className="font-semibold text-xs mb-1">{sender.name}</div>}
                                        <p>{msg.message}</p>
                                        <p className={cn("text-xs mt-1", isCurrentUser ? "text-primary-foreground/70" : "text-muted-foreground/70")}>
                                            {msg.timestamp ? formatDistanceToNow(new Date((msg.timestamp as Timestamp).seconds * 1000), { addSuffix: true }) : "sending..."}
                                        </p>
                                    </div>
                                    {isCurrentUser && (
                                        <Avatar className="h-8 w-8">
                                            <AvatarImage src={user.photoURL || undefined} />
                                            <AvatarFallback>{(user.displayName || 'U').charAt(0)}</AvatarFallback>
                                        </Avatar>
                                    )}
                                </div>
                            )
                        })}
                    </div>
                </ScrollArea>
            </CardContent>
            <CardFooter>
                 <form onSubmit={handleSendMessage} className="flex w-full items-center space-x-2">
                    <Input value={message} onChange={e => setMessage(e.target.value)} placeholder="Type a message..." autoComplete="off" />
                    <Button type="submit" size="icon" disabled={!message.trim()}><Send className="h-4 w-4" /></Button>
                </form>
            </CardFooter>
        </Card>
    )
}

export default function RoomDetailsPage({ params }: { params: { id: string } }) {
  const { id } = params;
  
  const firestore = useFirestore();
  const { user: authUser, isUserLoading } = useUser();
  const router = useRouter();
  const { toast } = useToast();

  const roomRef = useMemoFirebase(() => {
    if (!firestore || !id) return null;
    return doc(firestore, 'roomMatches', id);
  }, [firestore, id]);
  const { data: room, isLoading: isLoadingRoom } = useDoc<RoomMatch>(roomRef);

  const ownerRef = useMemoFirebase(() => {
    if (!firestore || !room) return null;
    return doc(firestore, 'users', room.userId);
  }, [firestore, room]);
  const { data: owner, isLoading: isLoadingOwner } = useDoc<UserType>(ownerRef);
  
  const requestsRef = useMemoFirebase(() => {
      if (!firestore || !id) return null;
      return query(collection(firestore, 'requests'), where('roomMatchId', '==', id));
  }, [firestore, id]);
  const { data: requests, isLoading: isLoadingRequests } = useCollection<JoinRequest>(requestsRef);
  
  const participantUsersQuery = useMemoFirebase(() => {
      if (!firestore || !room || !room.participants || room.participants.length === 0) return null;
      return query(collection(firestore, 'users'), where('id', 'in', room.participants));
  }, [firestore, room]);
  const { data: participants, isLoading: isLoadingParticipants } = useCollection<UserType>(participantUsersQuery);


  const userRole = useMemo(() => {
      if (!authUser || !room) return 'visitor';
      if (authUser.uid === room.userId) return 'owner';
      if (room.participants.includes(authUser.uid)) return 'participant';
      if (requests?.some(r => r.userId === authUser.uid)) return 'requester';
      return 'visitor';
  }, [authUser, room, requests]);
  

  if (isLoadingRoom || isUserLoading || (room && isLoadingOwner) || isLoadingRequests || (room && room.participants.length > 0 && isLoadingParticipants)) {
    return (
      <div className="container mx-auto max-w-5xl px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="md:col-span-2 space-y-6">
                <Skeleton className="h-64 w-full" />
                <Skeleton className="h-96 w-full" />
            </div>
            <div className="space-y-6">
                <Skeleton className="h-48 w-full" />
                <Skeleton className="h-64 w-full" />
            </div>
        </div>
      </div>
    );
  }
  
  if (!room || !owner) {
    notFound();
  }

  const handleRequestToJoin = async () => {
      if (!firestore || !authUser) return;
      
      const requestData = {
          userId: authUser.uid,
          roomMatchId: room.id,
          roomOwnerId: room.userId,
          status: 'Pending' as const,
          requestTime: serverTimestamp(),
      };
      
      await addDocumentNonBlocking(collection(firestore, 'requests'), requestData);

      toast({
          title: 'Request Sent!',
          description: 'The room owner has been notified of your request to join.',
      });
  };

  const handleUpdateRequest = (request: JoinRequest, status: 'Accepted' | 'Rejected') => {
      if (!firestore) return;
      const requestRef = doc(firestore, 'requests', request.id);
      updateDocumentNonBlocking(requestRef, { status });

      if (status === 'Accepted') {
          const roomDocRef = doc(firestore, 'roomMatches', room.id);
          updateDocumentNonBlocking(roomDocRef, {
              participants: arrayUnion(request.userId)
          });
      }
  };

  const handleDeleteRoom = () => {
    if (!firestore || !roomRef) return;
    deleteDocumentNonBlocking(roomRef);
    toast({
      title: 'Room Deleted',
      description: 'Your room has been successfully deleted.',
    });
    router.push('/');
  }

  const copyPassword = () => {
    if(room.password) {
      navigator.clipboard.writeText(room.password);
      toast({ title: 'Password Copied!', description: 'Room password has been copied to your clipboard.' });
    }
  }
  
  const renderActionForUser = () => {
      if (!authUser) return <Button onClick={() => router.push('/login')} className="w-full">Login to Join</Button>;
      
      switch (userRole) {
          case 'owner':
              return (
                <div className="flex flex-col space-y-2">
                    <div className="flex items-center justify-center gap-2 text-primary font-semibold"><Crown className="h-5 w-5" /> You are the owner</div>
                     <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" className="w-full">
                          <Trash2 className="mr-2 h-4 w-4" /> Delete Room
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This action cannot be undone. This will permanently delete your room
                            and remove all participants.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={handleDeleteRoom}>Continue</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                </div>
              );
          case 'participant':
              return <div className="flex items-center justify-center gap-2 text-green-600 font-semibold"><UserCheck className="h-5 w-5" /> You are in this room</div>;
          case 'requester':
              return <Button className="w-full" disabled>Request Pending</Button>;
          case 'visitor':
              return <Button onClick={handleRequestToJoin} className="w-full"><Send className="mr-2 h-4 w-4" /> Request to Join</Button>;
          default:
              return null;
      }
  }


  return (
    <>
    <div className="container mx-auto max-w-5xl px-4 py-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        
        <div className="md:col-span-2 space-y-6">
            <Card>
                <CardHeader>
                    <div className="flex justify-between items-start">
                        <div>
                            <CardTitle className="text-3xl font-bold tracking-tighter">{room.gameName}</CardTitle>
                            <CardDescription className="flex items-center pt-2 text-base">
                                <Swords className="h-5 w-5 mr-2" /> Room ID: <span className="font-mono ml-2 bg-muted px-2 py-1 rounded-md">{room.roomId}</span>
                            </CardDescription>
                        </div>
                        <Badge variant={room.matchType === 'Solo' ? 'secondary' : 'default'} className="whitespace-nowrap text-lg py-2 px-4">
                            <MatchTypeIcon type={room.matchType} className="h-5 w-5 mr-2" />
                            {room.matchType}
                        </Badge>
                    </div>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-x-6 gap-y-4 text-lg">
                     <div className="flex items-center text-muted-foreground"><MapPin className="h-5 w-5 mr-3 text-primary" /> {room.region}</div>
                     <div className="flex items-center text-muted-foreground"><BarChart3 className="h-5 w-5 mr-3 text-primary" /> {room.skillLevel}</div>
                     <div className="flex items-center text-muted-foreground col-span-2"><Clock className="h-5 w-5 mr-3 text-primary" /> {format(new Date(room.startTime), "PPP 'at' h:mm a")}</div>
                </CardContent>
                {['owner', 'participant'].includes(userRole) && room.password && (
                    <CardFooter className="bg-muted/50 p-4 flex items-center justify-between">
                       <div className="flex items-center">
                         <KeyRound className="h-5 w-5 mr-3 text-primary" />
                         <span className="text-sm font-medium">Room Password:</span>
                         <span className="font-mono text-lg ml-3 bg-background px-3 py-1 rounded-md tracking-widest">{room.password}</span>
                       </div>
                       <Button onClick={copyPassword} variant="ghost" size="icon"><ClipboardCopy className="h-5 w-5"/></Button>
                    </CardFooter>
                )}
            </Card>

            { authUser && participants && ['owner', 'participant'].includes(userRole) && <ChatBox room={room} user={authUser} owner={owner} participants={participants} />}
        </div>
        
        <div className="space-y-6">
            <Card>
                <CardHeader className="flex flex-row items-center gap-4">
                    <Avatar className="h-16 w-16">
                        <AvatarImage src={owner.avatarUrl} />
                        <AvatarFallback className="text-2xl">{owner.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div>
                        <div className="text-xs text-muted-foreground">ROOM OWNER</div>
                        <div className="text-xl font-bold flex items-center">{owner.name} {owner.isVerified && <ShieldCheck className="ml-2 h-5 w-5 text-accent-foreground fill-accent" />}</div>
                    </div>
                </CardHeader>
                <CardContent>
                    {renderActionForUser()}
                </CardContent>
            </Card>

            {participants && <ParticipantList participantIds={room.participants} />}
            
            {userRole === 'owner' && requests && (
                <ReputationAssessment 
                    requests={requests} 
                    room={room} 
                    onAccept={(req) => handleUpdateRequest(req, 'Accepted')} 
                    onReject={(req) => handleUpdateRequest(req, 'Rejected')} 
                />
            )}
        </div>

      </div>
    </div>
    </>
  );
}
