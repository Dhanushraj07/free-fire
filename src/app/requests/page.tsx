import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { ArrowUpRight, ArrowDownLeft, CheckCircle2, XCircle, Clock } from 'lucide-react';

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { joinRequests, roomMatches, currentUser } from "@/lib/data";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import type { JoinRequestStatus } from '@/lib/types';

function StatusBadge({ status }: { status: JoinRequestStatus }) {
  if (status === 'Accepted') {
    return <Badge className="bg-green-100 text-green-800 hover:bg-green-200"><CheckCircle2 className="mr-1 h-3 w-3" /> Accepted</Badge>;
  }
  if (status === 'Rejected') {
    return <Badge variant="destructive"><XCircle className="mr-1 h-3 w-3" /> Rejected</Badge>;
  }
  return <Badge variant="secondary"><Clock className="mr-1 h-3 w-3" /> Pending</Badge>;
}

export default function RequestsPage() {
  const sentRequests = joinRequests.filter(r => r.user.id === currentUser.id);
  const receivedRequests = joinRequests.filter(r => {
    const room = roomMatches.find(rm => rm.id === r.roomMatchId);
    return room?.owner.id === currentUser.id;
  });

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
            Received ({receivedRequests.length})
          </TabsTrigger>
          <TabsTrigger value="sent">
            <ArrowUpRight className="mr-2 h-4 w-4" />
            Sent ({sentRequests.length})
          </TabsTrigger>
        </TabsList>
        <TabsContent value="received">
          <Card>
            <CardHeader>
              <CardTitle>Received Requests</CardTitle>
              <CardDescription>Requests from players who want to join your rooms.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {receivedRequests.length > 0 ? receivedRequests.map(req => {
                const room = roomMatches.find(rm => rm.id === req.roomMatchId);
                if (!room) return null;
                return (
                  <Link href={`/rooms/${room.id}`} key={req.id} className="block border p-4 rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                      <div className="flex items-center">
                          <Avatar className="h-10 w-10 mr-4">
                            <AvatarImage src={req.user.avatarUrl} alt={req.user.name} />
                            <AvatarFallback>{req.user.name.charAt(0)}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p><span className="font-semibold">{req.user.name}</span> wants to join <span className="font-semibold">{room.gameName}: {room.roomId}</span></p>
                            <p className="text-sm text-muted-foreground">{formatDistanceToNow(req.createdAt, { addSuffix: true })}</p>
                          </div>
                      </div>
                      <StatusBadge status={req.status} />
                    </div>
                  </Link>
                );
              }) : <p className="text-center text-muted-foreground py-8">No requests received yet.</p>}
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
              {sentRequests.length > 0 ? sentRequests.map(req => {
                const room = roomMatches.find(rm => rm.id === req.roomMatchId);
                if (!room) return null;
                return (
                  <Link href={`/rooms/${room.id}`} key={req.id} className="block border p-4 rounded-lg hover:bg-muted/50 transition-colors">
                     <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                        <div>
                            <p>Request to join <span className="font-semibold">{room.gameName}: {room.roomId}</span></p>
                            <p className="text-sm text-muted-foreground">Owner: {room.owner.name} · Sent {formatDistanceToNow(req.createdAt, { addSuffix: true })}</p>
                        </div>
                        <StatusBadge status={req.status} />
                     </div>
                  </Link>
                );
              }) : <p className="text-center text-muted-foreground py-8">You haven't sent any requests.</p>}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
