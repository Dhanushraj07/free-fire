'use client';

import { useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ShieldCheck } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { doc } from 'firebase/firestore';
import type { User as UserType } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { notFound } from 'next/navigation';

export default function PublicProfilePage({ params }: { params: { id: string } }) {
    const { id } = params;
    const firestore = useFirestore();

    const userDocRef = useMemoFirebase(() => {
        if (!firestore || !id) return null;
        return doc(firestore, 'users', id);
    }, [firestore, id]);
    const { data: user, isLoading: isUserDataLoading } = useDoc<UserType>(userDocRef);

    if (isUserDataLoading) {
        return (
            <div className="container mx-auto max-w-4xl px-4 py-12">
                <Skeleton className="h-48 w-full" />
                <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <Skeleton className="h-32 w-full" />
                    <Skeleton className="h-32 w-full" />
                </div>
            </div>
        );
    }

    if (!user) {
        return notFound();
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
                        <p className="text-sm text-muted-foreground">Reputation</p>
                        <p className="font-semibold text-lg">{user.reputationScore} / 100</p>
                    </div>
                    <div>
                        <p className="text-sm text-muted-foreground">In-Game ID</p>
                        <p className="font-semibold text-lg font-mono">{user.inGameId}</p>
                    </div>
                </div>
            </Card>

            <div className="grid grid-cols-1 gap-8 mt-8">
                 <Card>
                    <CardHeader>
                        <CardTitle>Reputation</CardTitle>
                        <CardDescription>This player's community standing.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-center justify-between">
                            <span className="font-medium">Reputation Score</span>
                            <span className="font-bold text-2xl text-primary">{user.reputationScore} <span className="text-sm text-muted-foreground">/ 100</span></span>
                        </div>
                        <Progress value={user.reputationScore} className="h-3" />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
