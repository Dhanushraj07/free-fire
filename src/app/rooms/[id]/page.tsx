import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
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

import { roomMatches, currentUser, chatMessages } from '@/lib/data';
import type { RoomMatch } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import ReputationAssessment from './reputation-assessment';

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

// NOTE: This is a simulation. In a real app, user role would come from session/DB.
type UserRole = 'owner' | 'participant' | 'requester' | 'visitor';

export default function RoomDetailsPage({ params, searchParams }: { params: { id: string }, searchParams: { role?: UserRole } }) {
  const room = roomMatches.find(r => r.id === params.id);

  if (!room) {
    notFound();
  }

  // Simulate user role. Default to visitor.
  let userRole: UserRole = 'visitor';
  if (room.owner.id === currentUser.id) {
    userRole = 'owner';
  } else if (room.participants.some(p => p.id === currentUser.id)) {
    userRole = 'participant';
  } else if (room.requests.some(r => r.user.id === currentUser.id)) {
    userRole = 'requester';
  }
  
  const showPassword = userRole === 'owner' || userRole === 'participant';

  return (
    <div className="container mx-auto max-w-5xl px-4 py-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        
        {/* Left Column */}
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
                  <InfoPill icon={Clock} label={`Starts ${format(room.startTime, 'MMM d, h:mm a')}`} />
              </div>

              <Separator className="my-6" />

              <div className="space-y-4">
                <h3 className="font-semibold text-lg">Room Owner</h3>
                <div className="flex items-center justify-between rounded-lg border p-3">
                    <div className="flex items-center">
                        <Avatar className="h-10 w-10 mr-4">
                            <AvatarImage src={room.owner.avatarUrl} alt={room.owner.name} />
                            <AvatarFallback>{room.owner.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div>
                            <div className="font-bold flex items-center">{room.owner.name} {room.owner.isVerified && <ShieldCheck className="h-4 w-4 ml-1.5 text-accent-foreground fill-accent" />}</div>
                            <div className="text-sm text-muted-foreground">{room.owner.inGameId}</div>
                        </div>
                    </div>
                    <Crown className="h-6 w-6 text-yellow-500" />
                </div>
              </div>
              
              {showPassword && (
                <div className="mt-6">
                  <h3 className="font-semibold text-lg mb-2">Room Password</h3>
                  <div className="flex items-center gap-3 rounded-lg border border-dashed border-primary/50 bg-primary/10 p-4">
                    <KeyRound className="h-6 w-6 text-primary" />
                    <span className="text-xl font-mono tracking-wider text-primary">{room.roomPassword}</span>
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
                        {chatMessages.map(msg => (
                            <div key={msg.id} className={`flex items-end gap-2 ${msg.user.id === currentUser.id ? 'justify-end' : ''}`}>
                                {msg.user.id !== currentUser.id && <Avatar className="h-8 w-8"><AvatarImage src={msg.user.avatarUrl} /><AvatarFallback>{msg.user.name.charAt(0)}</AvatarFallback></Avatar>}
                                <div className={`max-w-xs rounded-lg px-3 py-2 ${msg.user.id === currentUser.id ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                                    <p className="text-sm">{msg.message}</p>
                                    <p className={`text-xs mt-1 ${msg.user.id === currentUser.id ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>{formatDistanceToNow(msg.timestamp, { addSuffix: true })}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </ScrollArea>
                <div className="mt-4 flex gap-2">
                    <Input placeholder="Type a message..." />
                    <Button>Send</Button>
                </div>
              </CardContent>
            </Card>
          )}

        </div>

        {/* Right Column */}
        <div className="space-y-6">
            <Card>
              <CardHeader>
                  <CardTitle>Participants ({room.participants.length})</CardTitle>
              </CardHeader>
              <CardContent>
                  <ul className="space-y-3">
                      {room.participants.map(p => (
                          <li key={p.id} className="flex items-center">
                              <Avatar className="h-8 w-8 mr-3"><AvatarImage src={p.avatarUrl} /><AvatarFallback>{p.name.charAt(0)}</AvatarFallback></Avatar>
                              <span className="font-medium">{p.name}</span>
                              {p.isVerified && <ShieldCheck className="h-4 w-4 ml-2 text-accent-foreground fill-accent" />}
                          </li>
                      ))}
                  </ul>
              </CardContent>
            </Card>

            {userRole === 'owner' && <ReputationAssessment requests={room.requests} />}

            {userRole === 'visitor' && (
                <Card className="bg-primary/10 border-primary/20">
                    <CardHeader>
                        <CardTitle className="text-primary">Ready to Join?</CardTitle>
                    </CardHeader>
                    <CardContent className="text-center">
                        <p className="mb-4 text-primary/80">Send a request to the room owner to join the match.</p>
                        <Button className="w-full" size="lg">Request to Join</Button>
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

        </div>

      </div>
    </div>
  );
}
