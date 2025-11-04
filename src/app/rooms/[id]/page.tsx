'use client';
import { notFound, useRouter } from 'next/navigation';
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
  MessageSquare
} from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { collection, doc, query, where, serverTimestamp, arrayUnion } from 'firebase/firestore';

import type { RoomMatch, User as UserType, JoinRequest, ChatMessage } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import ReputationAssessment from './reputation-assessment';
import { useDoc, useCollection, useUser, useFirestore, useMemoFirebase, addDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase';
import { Skeleton } from '@/components/ui/skeleton';
import { useMemo, useState } from 'react';

function MatchTypeIcon({ type, className }: { type: RoomMatch['matchType'], className?: string }) {
  const props = { className };
  if (type === 'Solo') return <User {...props} />;
  if (type === 'Duo') return <Users {...props} />;
  if (type === 'Squad') return <Users {...props} />;
  return <Swords {...props} />;
}

function InfoPill({ icon: Icon, label }: { icon: React.ElementType, label: string }) {
    return (
        <div className="flex items-center rounded-full border bg-card px-3 py-1.5 text-sm">
            <Icon className="mr-2 h-4 w-4 text-muted-foreground" />
            <span>{label}</span>
        </div>
    );
}

type UserRole = 'owner' | 'participant' | 'requester' | 'visitor';

export default function RoomDetailsPage({ params }: { params: { id: string }}) {
  const firestore = useFirestore();
  const { user: authUser } = useUser();
  const router = useRouter();

  const roomRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return doc(firestore, 'roomMatches', params.id);
  }, [firestore, params.id]);
  const { data: room, isLoading: isLoadingRoom } = useDoc<RoomMatch>(roomRef);

  const ownerRef = useMemoFirebase(() => {
    if (!firestore || !room) return null;
    return doc(firestore, 'users', room.userId);
  }, [firestore, room]);
  const { data: owner, isLoading: isLoadingOwner } = useDoc<UserType>(ownerRef);

  const participantsQuery = useMemoFirebase(() => {
      if (!firestore || !room || !room.participants || room.participants.length === 0) return null;
      return query(collection(firestore, 'users'), where('id', 'in', room.participants));
  }, [firestore, room]);
  const { data: participants, isLoading: isLoadingParticipants } = useCollection<UserType>(participantsQuery);

  const requestsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'requests'), where('roomMatchId', '==', params.id));
  }, [firestore, params.id]);
  const { data: requests, isLoading: isLoadingRequests } = useCollection<JoinRequest>(requestsQuery);

  const chatQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'chatMessages'), where('roomMatchId', '==', params.id), where('timestamp', '!=', null));
  }, [firestore, params.id]);
  const { data: chatMessagesData, isLoading: isLoadingChat } = useCollection<ChatMessage>(chatQuery);
    
  const chatMessages = useMemo(() => {
    if (!chatMessagesData) return [];
    return [...chatMessagesData].sort((a, b) => a.timestamp.seconds - b.timestamp.seconds);
  }, [chatMessagesData]);

  const [chatInput, setChatInput] = useState('');

  const userRole: UserRole = useMemo(() => {
    if (!authUser || !room) return 'visitor';
    if (room.userId === authUser.uid) return 'owner';
    if (room.participants?.includes(authUser.uid)) return 'participant';
    if (requests?.some(r => r.userId === authUser.uid)) return 'requester';
    return 'visitor';
  }, [authUser, room, requests]);

  const isLoading = isLoadingRoom || isLoadingOwner || isLoadingParticipants || isLoadingRequests || isLoadingChat;

  const handleRequestToJoin = () => {
    if (!firestore || !authUser || !room) return;
    const requestData = {
      userId: authUser.uid,
      roomMatchId: room.id,
      roomOwnerId: room.userId,
      status: 'Pending',
      requestTime: serverTimestamp(),
    };
    addDocumentNonBlocking(collection(firestore, 'requests'), requestData);
  };
  
  const handleSendChatMessage = () => {
    if (!firestore || !authUser || !chatInput.trim() || !room) return;
    const chatData = {
      userId: authUser.uid,
      roomMatchId: room.id,
      message: chatInput,
      timestamp: serverTimestamp(),
    }
    addDocumentNonBlocking(collection(firestore, 'chatMessages'), chatData);
    setChatInput('');
  }

  const handleAccept = (request: JoinRequest, user: UserType) => {
    if (!firestore || !room) return;
    
    // Check if room is full
    const maxParticipants = room.matchType === 'Solo' ? 1 : room.matchType === 'Duo' ? 2 : 4;
    if ((room.participants || []).length >= maxParticipants) {
        alert('Room is Full. Cannot accept more participants.');
        return;
    }

    const requestRef = doc(firestore, 'requests', request.id);
    updateDocumentNonBlocking(requestRef, { status: 'Accepted' });
    
    const roomRefDoc = doc(firestore, 'roomMatches', request.roomMatchId);
    updateDocumentNonBlocking(roomRefDoc, { participants: arrayUnion(user.id) });
  };

  const handleReject = (request: JoinRequest) => {
    if (!firestore) return;
    const requestRef = doc(firestore, 'requests', request.id);
    updateDocumentNonBlocking(requestRef, { status: 'Rejected' });
  };

  if (isLoading) {
    return (
        <div className="container mx-auto max-w-5xl px-4 py-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="md:col-span-2 space-y-6">
                    <Skeleton className="h-64 w-full" />
                    <Skeleton className="h-80 w-full" />
                </div>
                <div className="space-y-6">
                    <Skeleton className="h-48 w-full" />
                    <Skeleton className="h-64 w-full" />
                </div>
            </div>
        </div>
    );
  }

  if (!room) {
    notFound();
    return null; // <-- FIX: Add this line to make the code path explicitly terminate for the parser.
  }

  const showPassword = userRole === 'owner' || userRole === 'participant';

  return (
    <div className="container mx-auto max-w-5xl px-4 py-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-start">
                  <div>
                      <CardTitle className="text-3xl font-extrabold tracking-tight">{room.gameName}</CardTitle>
                      <CardDescription className="flex items-center pt-2 text-base">
                          <Swords className="h-5 w-5 mr-2" /> Room ID: {room.roomId}
                      </CardDescription>
                  </div>
                  <Badge variant={room.matchType === 'Solo' ? 'secondary' : 'default'} className="whitespace-nowrap py-1 px-3 text-sm">
                      <MatchTypeIcon type={room.matchType} className="mr-2 h-5 w-5" />
                      {room.matchType}
                  </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-3 my-4">
                  <InfoPill icon={MapPin} label={room.region} />
                  <InfoPill icon={BarChart3} label={`${room.skillLevel} Skill`} />
                  <InfoPill icon={Clock} label={`Starts ${format(new Date(room.startTime), 'MMM d, h:mm a')}`} />
              </div>

              <Separator className="my-6" />

              <div className="space-y-4">
                <h3 className="font-semibold text-lg">Room Owner</h3>
                {owner && (
                  <div className="flex items-center justify-between rounded-lg border p-3">
                      <div className="flex items-center">
                          <Avatar className="h-10 w-10 mr-4">
                              <AvatarImage src={owner.avatarUrl} alt={owner.name} />
                              <AvatarFallback>{owner.name.charAt(0)}</AvatarFallback>
                          </Avatar>
                          <div>
                              <div className="font-bold flex items-center">{owner.name} {owner.isVerified && <ShieldCheck className="h-4 w-4 ml-1.5 text-accent-foreground fill-accent" />}</div>
                              <div className="text-sm text-muted-foreground">{owner.inGameId}</div>
                          </div>
                      </div>
                      <Crown className="h-6 w-6 text-yellow-500" />
                  </div>
                )}
              </div>
              
              {showPassword && (
                <div className="mt-6">
                  <h3 className="font-semibold text-lg mb-2">Room Password</h3>
                  <div className="flex items-center gap-3 rounded-lg border border-dashed border-primary/50 bg-primary/10 p-4">
                    <KeyRound className="h-6 w-6 text-primary" />
                    <span className="text-xl font-mono tracking-wider text-primary">{room.password}</span>
                  </div>
                </div>
              )}

            </CardContent>
          </Card>

          {(userRole === 'owner' || userRole === 'participant') && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                    <MessageSquare className="mr-2 h-6 w-6" />
                    Match Coordination Chat
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-64 w-full pr-4">
                    <div className="space-y-4">
                        {chatMessages?.map(msg => (
                            <div key={msg.id} className={`flex items-end gap-2 ${msg.userId === authUser?.uid ? 'justify-end' : ''}`}>
                                {msg.userId !== authUser?.uid && <Avatar className="h-8 w-8"><AvatarImage src={(participants?.find(p=>p.id === msg.userId) ?? owner)?.avatarUrl} /><AvatarFallback>{(participants?.find(p=>p.id === msg.userId) ?? owner)?.name.charAt(0)}</AvatarFallback></Avatar>}
                                <div className={`max-w-xs rounded-lg px-3 py-2 ${msg.userId === authUser?.uid ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                                    <p className="text-sm">{msg.message}</p>
                                    <p className={`text-xs mt-1 ${msg.userId === authUser?.uid ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>{msg.timestamp ? formatDistanceToNow(new Date(msg.timestamp.seconds * 1000), { addSuffix: true }) : 'sending...'}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </ScrollArea>
                <div className="mt-4 flex gap-2">
                    <Input placeholder="Type a message..." value={chatInput} onChange={(e) => setChatInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSendChatMessage()}/>
                    <Button onClick={handleSendChatMessage}>Send</Button>
                </div>
              </CardContent>
            </Card>
          )}

        </div>

        <div className="space-y-6">
            <Card>
              <CardHeader>
                  <CardTitle>Participants ({(room.participants?.length || 0)}/{room.matchType === 'Solo' ? 1 : room.matchType === 'Duo' ? 2 : 4})</CardTitle>
              </CardHeader>
              <CardContent>
                  <ul className="space-y-3">
                      {participants?.map(p => (
                          <li key={p.id} className="flex items-center">
                              <Avatar className="h-8 w-8 mr-3"><AvatarImage src={p.avatarUrl} /><AvatarFallback>{p.name.charAt(0)}</AvatarFallback></Avatar>
                              <span className="font-medium">{p.name}</span>
                              {p.isVerified && <ShieldCheck className="h-4 w-4 ml-2 text-accent-foreground fill-accent" />}
                          </li>
                      ))}
                  </ul>
              </CardContent>
            </Card>

            {userRole === 'owner' && <ReputationAssessment requests={requests || []} room={room} onAccept={handleAccept} onReject={handleReject}/>}

            {userRole === 'visitor' && (
                <Card className="bg-primary/10 border-primary/20">
                    <CardHeader>
                        <CardTitle className="text-primary">Ready to Join?</CardTitle>
                    </CardHeader>
                    <CardContent className="text-center">
                        <p className="mb-4 text-primary/80">Send a request to the room owner to join the match.</p>
                        <Button className="w-full" size="lg" onClick={handleRequestToJoin} disabled={!authUser}>
                            {authUser ? 'Request to Join' : 'Login to Request'}
                        </Button>
                    </CardContent>
                </Card>
            )}

            {userRole === 'requester' && (
                <Card className="bg-amber-500/10 border-amber-500/20">
                     <CardHeader>
                        <CardTitle className="text-amber-600">Request Sent</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-amber-700">Your request to join is pending. The room owner will review it shortly.</p>
                    </CardContent>
                </Card>
            )}

             {userRole === 'participant' && room.userId !== authUser?.uid && (
                <Card className="bg-green-500/10 border-green-500/20">
                     <CardHeader>
                        <CardTitle className="text-green-600">You're In!</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-green-700">You are a participant in this match. Good luck!</p>
                    </CardContent>
                </Card>
            )}

        </div>

      </div>
    </div>
  );
}