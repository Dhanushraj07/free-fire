'use client';
import { useState, useMemo } from 'react';
import { Shield, UserCheck, UserX, Sparkles } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { collection, doc, where, query, arrayUnion } from 'firebase/firestore';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { assessPlayerReputation, AssessPlayerReputationOutput } from '@/ai/flows/matchmaking-reputation-tool';
import type { JoinRequest, RoomMatch, User } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { useCollection, useFirestore, useMemoFirebase, updateDocumentNonBlocking } from '@/firebase';

function RequestItem({ request, user, onAssess, onAccept, onReject }: { request: JoinRequest; user: User | undefined, onAssess: (user: User) => void, onAccept: (request: JoinRequest, user: User) => void, onReject: (request: JoinRequest, user: User) => void }) {

  if (!user) {
    return <Skeleton className="h-16 w-full" />;
  }

  return (
    <li className="flex flex-col sm:flex-row items-start sm:items-center gap-4 py-3">
      <div className="flex items-center flex-grow">
        <Avatar className="h-10 w-10 mr-3">
          <AvatarImage src={user.avatarUrl} />
          <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
        </Avatar>
        <div>
          <div className="font-semibold">{user.name}</div>
          <div className="text-xs text-muted-foreground">
            Sent {formatDistanceToNow(new Date(request.requestTime), { addSuffix: true })}
          </div>
        </div>
      </div>
      <div className="flex gap-2 self-end sm:self-center">
        <Button variant="outline" size="sm" onClick={() => onAssess(user)}><Sparkles className="h-4 w-4 mr-1" /> Assess</Button>
        <Button variant="ghost" size="icon" className="h-9 w-9 text-green-600 hover:bg-green-100 hover:text-green-700" onClick={() => onAccept(request, user)}><UserCheck /></Button>
        <Button variant="ghost" size="icon" className="h-9 w-9 text-red-600 hover:bg-red-100 hover:text-red-700" onClick={() => onReject(request, user)}><UserX /></Button>
      </div>
    </li>
  );
}

function AssessmentDialog({ user, result, isLoading, open, onOpenChange }: { user: User | null; result: AssessPlayerReputationOutput | null; isLoading: boolean; open: boolean; onOpenChange: (open: boolean) => void; }) {
  if (!user) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Sparkles /> AI Reputation Assessment</DialogTitle>
          <DialogDescription>
            AI-powered risk analysis for {user.name}.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 space-y-4">
          {isLoading ? (
            <div className="space-y-4">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-12 w-full" />
            </div>
          ) : result ? (
            <>
              <div>
                <h4 className="font-semibold mb-1">Risk Assessment</h4>
                <p className="text-sm text-muted-foreground">{result.riskAssessment}</p>
              </div>
              <div>
                <h4 className="font-semibold mb-1">Recommendation</h4>
                <p className="text-sm text-muted-foreground">{result.recommendation}</p>
              </div>
            </>
          ) : <p>Could not load assessment.</p>}
        </div>
        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function ReputationAssessment({ requests, room }: { requests: JoinRequest[], room: RoomMatch }) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [assessmentResult, setAssessmentResult] = useState<AssessPlayerReputationOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const firestore = useFirestore();

  const userIds = useMemo(() => requests.map(r => r.userId), [requests]);
  const usersQuery = useMemoFirebase(() => {
    if (!firestore || userIds.length === 0) return null;
    return query(collection(firestore, 'users'), where('id', 'in', userIds));
  }, [firestore, userIds]);
  const { data: users, isLoading: isLoadingUsers } = useCollection<User>(usersQuery);

  const usersById = useMemo(() => {
    if (!users) return {};
    return users.reduce((acc, user) => ({...acc, [user.id]: user}), {} as Record<string, User>);
  }, [users]);
  
  const handleAccept = (request: JoinRequest, user: User) => {
    if (!firestore) return;
    
    // Check if room is full
    const maxParticipants = room.matchType === 'Solo' ? 1 : room.matchType === 'Duo' ? 2 : 4;
    if (room.participants.length >= maxParticipants) {
        toast({
            title: 'Room is Full',
            description: 'Cannot accept more participants.',
            variant: 'destructive',
        });
        return;
    }

    const requestRef = doc(firestore, 'requests', request.id);
    updateDocumentNonBlocking(requestRef, { status: 'Accepted' });
    
    const roomRef = doc(firestore, 'roomMatches', request.roomMatchId);
    updateDocumentNonBlocking(roomRef, { participants: arrayUnion(user.id) });
    
    toast({
      title: 'Request Accepted',
      description: `${user.name} has been added to the room.`,
    });
  };

  const handleReject = (request: JoinRequest, user: User) => {
    if (!firestore) return;
    const requestRef = doc(firestore, 'requests', request.id);
    updateDocumentNonBlocking(requestRef, { status: 'Rejected' });
    toast({
      title: 'Request Rejected',
      description: `${user.name}'s request has been rejected.`,
      variant: 'destructive',
    });
  };


  const handleAssess = async (user: User) => {
    setSelectedUser(user);
    setIsDialogOpen(true);
    setIsLoading(true);
    setAssessmentResult(null);

    const playerProfileDetails = `
      Player Name: ${user.name}
      Reputation Score: ${user.reputationScore}/100
      Verification Status: ${user.isVerified ? 'Verified' : 'Not Verified'}
      Region: ${user.region}
    `;

    try {
      const result = await assessPlayerReputation({ playerProfileDetails });
      setAssessmentResult(result);
    } catch (error) {
      console.error('Error assessing reputation:', error);
       toast({
        title: 'Assessment Failed',
        description: 'The AI assessment could not be completed at this time.',
        variant: 'destructive'
      });
      setIsDialogOpen(false);
    } finally {
      setIsLoading(false);
    }
  };

  const pendingRequests = requests.filter(r => r.status === 'Pending');

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Shield className="mr-2 h-6 w-6" />
            Join Requests ({pendingRequests.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {pendingRequests.length > 0 ? (
            <ScrollArea className="h-[250px] pr-3">
              <ul className="divide-y">
                {pendingRequests.map(req => (
                  <RequestItem key={req.id} request={req} user={usersById[req.userId]} onAssess={handleAssess} onAccept={handleAccept} onReject={handleReject} />
                ))}
                {isLoadingUsers && <Skeleton className="h-16 w-full" />}
              </ul>
            </ScrollArea>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-8">No pending join requests.</p>
          )}
        </CardContent>
      </Card>
      <AssessmentDialog
        user={selectedUser}
        result={assessmentResult}
        isLoading={isLoading}
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
      />
    </>
  );
}
