'use client';

import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { ArrowUpRight, ArrowDownLeft, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { collection, query, where, doc, Timestamp } from 'firebase/firestore';

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import type { JoinRequestStatus, JoinRequest, RoomMatch, User as UserType } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { useMemo } from 'react';
import { useRouter } from 'next/navigation';

function StatusBadge({ status }: { status: JoinRequestStatus }) {
  if (status === 'Accepted') {
    return <Badge className="bg-green-100 text-green-800 hover:bg-green-200"><CheckCircle2 className="mr-1 h-3 w-3" /> Accepted</Badge>;
  }
  if (status === 'Rejected') {
    return <Badge variant="destructive"><XCircle className="mr-1 h-3 w-3" /> Rejected</Badge>;
  }
  return <Badge variant="secondary"><Clock className="mr-1 h-3 w-3" /> Pending</Badge>;
}

function SentRequestItem({ request }: { request: JoinRequest }) {
  const firestore = useFirestore();
  const roomRef = useMemoFirebase(() => firestore ? doc(firestore, 'roomMatches', request.roomMatchId) : null, [firestore, request.roomMatchId]);
  const { data: room, isLoading: isLoadingRoom } = useDoc<RoomMatch>(roomRef);

  const ownerRef = useMemoFirebase(() => (firestore && room) ? doc(firestore, 'users', room.userId) : null, [firestore, room]);
  const { data: owner, isLoading: isLoadingOwner } = useDoc<UserType>(ownerRef);
  
  const requestTime = request.requestTime ? (request.requestTime as Timestamp).seconds * 1000 : Date.now();

  if (isLoadingRoom || isLoadingOwner || !room || !owner) {
    return <Skeleton className="h-20 w-full" />;
  }

  return (
    <Link href={`/rooms/${room.id}`} className="block border p-4 rounded-lg hover:bg-muted/50 transition-colors">
       <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
          <div>
              <p>Request to join <span className="font-semibold">{room.gameName}: {room.roomId}</span></p>
              <p className="text-sm text-muted-foreground">Owner: {owner.name} · Sent {formatDistanceToNow(new Date(requestTime), { addSuffix: true })}</p>
          </div>
          <StatusBadge status={request.status} />
       </div>
    </Link>
  );
}

function ReceivedRequestItem({ request }: { request: JoinRequest }) {
    const firestore = useFirestore();
    const roomRef = useMemoFirebase(() => firestore ? doc(firestore, 'roomMatches', request.roomMatchId) : null, [firestore, request.roomMatchId]);
    const { data: room, isLoading: isLoadingRoom } = useDoc<RoomMatch>(roomRef);

    const userRef = useMemoFirebase(() => firestore ? doc(firestore, 'users', request.userId) : null, [firestore, request.userId]);
    const { data: user, isLoading: isLoadingUser } = useDoc<UserType>(userRef);

    if (isLoadingRoom || isLoadingUser || !room || !user) {
        return <Skeleton className="h-20 w-full" />;
    }
    
    const requestTime = request.requestTime ? (request.requestTime as Timestamp).seconds * 1000 : Date.now();

    return (
        <Link href={`/rooms/${request.roomMatchId}`} className="block border p-4 rounded-lg hover:bg-muted/50 transition-colors">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                <div className="flex items-center">
                    <Avatar className="h-10 w-10 mr-4">
                        <AvatarImage src={user.avatarUrl} alt={user.name} />
                        <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div>
                        <p><span className="font-semibold">{user.name}</span> wants to join <span className="font-semibold">{room.gameName}: {room.roomId}</span></p>
                        <p className="text-sm text-muted-foreground">{formatDistanceToNow(new Date(requestTime), { addSuffix: true })}</p>
                    </div>
                </div>
                <StatusBadge status={request.status} />
            </div>
        </Link>
    );
}

export default function RequestsPage() {
  const { user: authUser, isUserLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();

  const sentRequestsQuery = useMemoFirebase(() => {
    if (!firestore || !authUser) return null;
    return query(collection(firestore, 'requests'), where('userId', '==', authUser.uid));
  }, [firestore, authUser]);
  const { data: sentRequests, isLoading: isLoadingSent } = useCollection<JoinRequest>(sentRequestsQuery);
  
  const receivedRequestsQuery = useMemoFirebase(() => {
    if (!firestore || !authUser) return null;
    return query(collection(firestore, 'requests'), where('roomOwnerId', '==', authUser.uid));
  }, [firestore, authUser]);
  const { data: receivedRequests, isLoading: isLoadingReceived } = useCollection<JoinRequest>(receivedRequestsQuery);

  const isLoading = isUserLoading || isLoadingSent || isLoadingReceived;
  
  if (!isUserLoading && !authUser) {
    router.push('/login');
    return null;
  }

  return (
    <div className="container mx-auto max-w-4xl px-4 py-12">
      <div className="mb-8">
        <h1 className="text-4xl font-bold tracking-tight text-foreground">Your Requests</h1>
        <p className="mt-2 text-muted-foreground">Manage your incoming and outgoing room match requests.</p>
      </div>

      <Tabs defaultValue="received" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="received">
            <ArrowDownLeft className="mr-2 h-4 w-4" />
            Received ({receivedRequests?.filter(r => r.status === 'Pending').length ?? 0})
          </TabsTrigger>
          <TabsTrigger value="sent">
            <ArrowUpRight className="mr-2 h-4 w-4" />
            Sent ({sentRequests?.length ?? 0})
          </TabsTrigger>
        </TabsList>
        <TabsContent value="received">
          <Card>
            <CardHeader>
              <CardTitle>Received Requests</CardTitle>
              <CardDescription>Requests from players who want to join your rooms.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {isLoading ? <Skeleton className="h-24 w-full" /> :
               receivedRequests && receivedRequests.length > 0 ? receivedRequests.map(req => (
                  <ReceivedRequestItem key={req.id} request={req} />
                )) : <p className="text-center text-muted-foreground py-8">No requests received yet.</p>}
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="sent">
          <Card>
            <CardHeader>
              <CardTitle>Sent Requests</CardTitle>
              <CardDescription>Requests you've sent to join other players' rooms.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
            {isLoading ? <Skeleton className="h-24 w-full" /> :
              sentRequests && sentRequests.length > 0 ? sentRequests.map(req => (
                <SentRequestItem key={req.id} request={req} />
              )) : <p className="text-center text-muted-foreground py-8">You haven't sent any requests.</p>}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
