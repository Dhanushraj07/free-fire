'use client';

import { useUser, useFirestore, useDoc, useCollection, useMemoFirebase } from '@/firebase';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ShieldCheck, Upload, Edit } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { format } from 'date-fns';
import { collection, query, where, doc } from 'firebase/firestore';
import type { RoomMatch, User as UserType } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { useRouter } from 'next/navigation';

export default function ProfilePage() {
    const { user: authUser, isUserLoading } = useUser();
    const firestore = useFirestore();
    const router = useRouter();

    const userDocRef = useMemoFirebase(() => {
        if (!firestore || !authUser) return null;
        return doc(firestore, 'users', authUser.uid);
    }, [firestore, authUser]);
    const { data: user, isLoading: isUserDataLoading } = useDoc<UserType>(userDocRef);

    const userOwnedRoomsQuery = useMemoFirebase(() => {
        if (!firestore || !authUser) return null;
        return query(collection(firestore, 'roomMatches'), where('userId', '==', authUser.uid));
    }, [firestore, authUser]);
    const { data: userOwnedRooms, isLoading: areRoomsLoading } = useCollection<RoomMatch>(userOwnedRoomsQuery);

    if (isUserLoading || (authUser && isUserDataLoading)) {
        return (
            <div className="container mx-auto max-w-4xl px-4 py-12">
                <Skeleton className="h-48 w-full" />
                <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <Skeleton className="h-64 w-full" />
                    <Skeleton className="h-64 w-full" />
                </div>
            </div>
        );
    }

    if (!authUser) {
      router.push('/login');
      return null;
    }
    
    if (!user) {
        return <div className="container mx-auto max-w-4xl px-4 py-12 text-center">User profile not found. It might still be creating. Try refreshing.</div>
    }

    return (
        <div className="container mx-auto max-w-4xl px-4 py-12">
            <Card className="overflow-hidden">
                <div className="bg-muted/30 h-32" />
                <CardContent className="p-6 text-center -mt-20">
                    <Avatar className="mx-auto h-32 w-32 border-4 border-background ring-4 ring-primary">
                        <AvatarImage src={user.avatarUrl} alt={user.name} />
                        <AvatarFallback className="text-4xl">{user.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="mt-4">
                        <div className="flex justify-center items-center gap-2">
                            <h1 className="text-3xl font-bold">{user.name}</h1>
                            {user.isVerified && <ShieldCheck className="h-7 w-7 text-accent-foreground fill-accent" />}
                        </div>
                        <p className="text-muted-foreground">{user.email}</p>
                    </div>
                </CardContent>
                <Separator />
                <div className="p-6 grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
                    <div>
                        <p className="text-sm text-muted-foreground">Region</p>
                        <p className="font-semibold text-lg">{user.region}</p>
                    </div>
                    <div>
                        <p className="text-sm text-muted-foreground">Rooms Created</p>
                        <p className="font-semibold text-lg">{userOwnedRooms?.length ?? 0}</p>
                    </div>
                    <div>
                        <p className="text-sm text-muted-foreground">In-Game ID</p>
                        <p className="font-semibold text-lg font-mono">{user.inGameId}</p>
                    </div>
                </div>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8">
                <Card>
                    <CardHeader>
                        <CardTitle>Profile Details</CardTitle>
                        <CardDescription>Manage your in-game profile and verification status.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6">
                        <div>
                            <h4 className="font-semibold mb-2">In-Game Profile ID</h4>
                            <div className="flex items-center justify-between p-3 border rounded-md">
                                <span className="font-mono text-muted-foreground">{user.inGameId}</span>
                                <Button variant="ghost" size="icon" className="h-8 w-8"><Edit className="h-4 w-4" /></Button>
                            </div>
                        </div>
                         <div>
                            <h4 className="font-semibold mb-2">Profile Verification</h4>
                            {user.isVerified ? (
                                <div className="flex items-center gap-2 text-green-600">
                                    <ShieldCheck />
                                    <span className="font-medium">Your profile is verified.</span>
                                </div>
                            ) : (
                                <div className="p-4 border border-dashed rounded-md text-center">
                                    <p className="text-sm text-muted-foreground mb-3">Verify your profile to build trust and get more matches.</p>
                                    <Button variant="outline">
                                        <Upload className="mr-2 h-4 w-4" />
                                        Upload Verification Proof
                                    </Button>
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>

                 <Card>
                    <CardHeader>
                        <CardTitle>Reputation</CardTitle>
                        <CardDescription>Your community standing based on player reports and commendations.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-center justify-between">
                            <span className="font-medium">Reputation Score</span>
                            <span className="font-bold text-2xl text-primary">{user.reputationScore} <span className="text-sm text-muted-foreground">/ 100</span></span>
                        </div>
                        <Progress value={user.reputationScore} className="h-3" />
                        <p className="text-xs text-muted-foreground text-center pt-2">A higher score increases your chances of being accepted into rooms.</p>
                    </CardContent>
                </Card>
            </div>
            
             <Card className="mt-8">
                <CardHeader>
                    <CardTitle>Your Room History</CardTitle>
                    <CardDescription>A log of the rooms you have created.</CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                    {areRoomsLoading ? <Skeleton className="h-24 w-full" /> : 
                    userOwnedRooms && userOwnedRooms.length > 0 ? (
                        userOwnedRooms.map(room => (
                            <Link href={`/rooms/${room.id}`} key={room.id} className="block p-4 rounded-lg border hover:bg-muted/50 transition-colors">
                                <div className="flex justify-between items-center">
                                    <div>
                                        <h4 className="font-semibold">{room.gameName}: {room.roomId}</h4>
                                        <p className="text-sm text-muted-foreground">{format(new Date(room.startTime), "PPP 'at' h:mm a")}</p>
                                    </div>
                                    <div className="flex gap-2">
                                        <Badge variant="secondary">{room.matchType}</Badge>
                                        <Badge>{room.skillLevel}</Badge>
                                    </div>
                                </div>
                            </Link>
                        ))
                    ) : (
                        <p className="text-center text-muted-foreground py-8">You haven't created any rooms yet.</p>
                    )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
