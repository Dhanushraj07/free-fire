'use client';

import { useState } from 'react';
import Link from 'next/link';
import { UserCheck, UserX, Shield, Sparkles, Mail, MapPin, Award, Gamepad2 } from 'lucide-react';
import { doc } from 'firebase/firestore';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { assessPlayerReputation, AssessPlayerReputationOutput } from '@/ai/flows/matchmaking-reputation-tool';
import type { JoinRequest, User } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';

function AssessmentSection({ user, onAssess }: { user: User; onAssess: (details: string) => void }) {
  const playerProfileDetails = `
    Player Name: ${user.name}
    In-Game ID: ${user.inGameId}
    Reputation Score: ${user.reputationScore}/100
    Verification Status: ${user.isVerified ? 'Verified' : 'Not Verified'}
    Region: ${user.region}
  `;
  
  return (
    <div className="mt-4 rounded-lg border border-dashed p-4">
        <div className="flex items-center justify-between">
            <div>
                <h4 className="font-semibold flex items-center gap-2"><Sparkles className="h-4 w-4 text-primary" /> AI Reputation Check</h4>
                <p className="text-xs text-muted-foreground">Get an AI-powered risk analysis.</p>
            </div>
            <Button size="sm" variant="outline" onClick={() => onAssess(playerProfileDetails)}>
                Assess Player
            </Button>
        </div>
    </div>
  );
}

function AssessmentResult({ result, isLoading }: { result: AssessPlayerReputationOutput | null; isLoading: boolean }) {
  if (isLoading) {
    return (
        <div className="space-y-4 pt-4">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-12 w-full" />
        </div>
    );
  }
  
  if (!result) return null;

  return (
    <div className="pt-4 space-y-4">
      <div>
        <h4 className="font-semibold mb-1">Risk Assessment</h4>
        <p className="text-sm text-muted-foreground">{result.riskAssessment}</p>
      </div>
      <div>
        <h4 className="font-semibold mb-1">Recommendation</h4>
        <p className="text-sm text-muted-foreground">{result.recommendation}</p>
      </div>
    </div>
  );
}


export function RequestDetailsModal({ 
    request, 
    open, 
    onOpenChange, 
    onAccept, 
    onReject 
}: { 
    request: JoinRequest | null;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onAccept: () => void;
    onReject: () => void;
}) {
  const firestore = useFirestore();
  const { toast } = useToast();
  const [assessmentResult, setAssessmentResult] = useState<AssessPlayerReputationOutput | null>(null);
  const [isAssessing, setIsAssessing] = useState(false);
  
  const userRef = useMemoFirebase(() => {
      if (!firestore || !request) return null;
      return doc(firestore, 'users', request.userId);
  }, [firestore, request]);
  const { data: user, isLoading: isUserLoading } = useDoc<User>(userRef);

  const handleAssess = async (playerProfileDetails: string) => {
    setIsAssessing(true);
    setAssessmentResult(null);
    try {
      const result = await assessPlayerReputation({ playerProfileDetails });
      setAssessmentResult(result);
    } catch (error) {
      console.error("Error assessing reputation:", error);
      toast({
        title: 'Assessment Failed',
        description: 'The AI assessment could not be completed at this time.',
        variant: 'destructive',
      });
    } finally {
      setIsAssessing(false);
    }
  };
  
  const handleClose = () => {
    onOpenChange(false);
    // Reset state after a short delay to allow animation to finish
    setTimeout(() => {
      setAssessmentResult(null);
      setIsAssessing(false);
    }, 300);
  }

  if (!request) return null;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Join Request</DialogTitle>
          <DialogDescription>Review the player's details and decide.</DialogDescription>
        </DialogHeader>
        
        {isUserLoading || !user ? (
            <div className="py-4 space-y-4">
                <div className="flex items-center gap-4">
                    <Skeleton className="h-16 w-16 rounded-full" />
                    <div className="space-y-2">
                        <Skeleton className="h-6 w-32" />
                        <Skeleton className="h-4 w-48" />
                    </div>
                </div>
                <Skeleton className="h-24 w-full" />
            </div>
        ) : (
          <div className="py-4">
            <div className="flex items-center gap-4">
                <Avatar className="h-16 w-16">
                    <AvatarImage src={user.avatarUrl} alt={user.name} />
                    <AvatarFallback className="text-2xl">{user.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                    <h3 className="text-xl font-bold">{user.name}</h3>
                    <p className="text-sm text-muted-foreground">{user.email}</p>
                </div>
            </div>

            <Separator className="my-4" />

            <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                    <span className="text-muted-foreground flex items-center gap-2"><Gamepad2 className="h-4 w-4" /> In-Game ID</span>
                    <span className="font-medium font-mono">{user.inGameId}</span>
                </div>
                <div className="flex justify-between">
                    <span className="text-muted-foreground flex items-center gap-2"><MapPin className="h-4 w-4" /> Region</span>
                    <span className="font-medium">{user.region}</span>
                </div>
                 <div className="flex justify-between items-center">
                    <span className="text-muted-foreground flex items-center gap-2"><Shield className="h-4 w-4" /> Reputation</span>
                    <div className="flex items-center gap-2">
                        <Progress value={user.reputationScore} className="w-24 h-2" />
                        <span className="font-medium">{user.reputationScore} / 100</span>
                    </div>
                </div>
                <div className="flex justify-between">
                    <span className="text-muted-foreground flex items-center gap-2"><Award className="h-4 w-4" /> Verified</span>
                    <span className="font-medium">{user.isVerified ? 'Yes' : 'No'}</span>
                </div>
            </div>
            
            <AssessmentSection user={user} onAssess={handleAssess} />
            
            <AssessmentResult result={assessmentResult} isLoading={isAssessing} />

          </div>
        )}
        
        {request.status === 'Pending' && !isUserLoading && (
            <DialogFooter className="grid grid-cols-2 gap-2">
                <Button variant="outline" className="text-red-600 hover:bg-red-50 hover:text-red-700" onClick={onReject}>
                    <UserX className="mr-2 h-4 w-4" /> Reject
                </Button>
                <Button className="bg-green-600 hover:bg-green-700" onClick={onAccept}>
                    <UserCheck className="mr-2 h-4 w-4" /> Accept
                </Button>
            </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}
