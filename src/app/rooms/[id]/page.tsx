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

export default function RoomDetailsPage({ params }: { params: { id: string } }) {
  return (
    <div className="container mx-auto max-w-5xl px-4 py-8">
      <div className="flex flex-col items-center justify-center rounded-lg border bg-card p-12 text-center">
        <h1 className="text-4xl font-extrabold tracking-tight">
          This is the Room Details Page
        </h1>
        <p className="mt-4 text-lg text-muted-foreground">
          You are currently viewing the page for Room ID:
        </p>
        <div className="mt-6 rounded-md bg-primary/10 px-6 py-3">
          <span className="font-mono text-2xl font-bold tracking-wider text-primary">
            {params.id}
          </span>
        </div>
      </div>
    </div>
  );
}

    