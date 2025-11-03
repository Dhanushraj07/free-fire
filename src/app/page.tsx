'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import { PlusCircle, Users, User, Swords, MapPin, BarChart3, Clock, ShieldCheck, Search } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { collection, query, where } from 'firebase/firestore';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { useCollection, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import type { RoomMatch, Region, SkillLevel, User as UserType } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';

function MatchTypeIcon({ type, className }: { type: RoomMatch['matchType'], className?: string }) {
  const props = { className: cn("mr-2 h-4 w-4", className) };
  if (type === 'Solo') return <User {...props} />;
  if (type === 'Duo') return <Users {...props} />;
  if (type === 'Squad') return <Users {...props} />;
  return <Swords {...props} />;
}

function RoomCard({ room, owner }: { room: RoomMatch, owner: UserType | undefined }) {
  if (!owner) {
    return <Skeleton className="h-[300px] w-full" />;
  }
  return (
    <Card className="flex flex-col overflow-hidden transition-all hover:shadow-lg hover:-translate-y-1">
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                <CardTitle className="text-xl font-bold tracking-tight">{room.gameName}</CardTitle>
                <CardDescription className="flex items-center pt-1">
                    <Swords className="h-4 w-4 mr-1.5" /> Room ID: {room.roomId}
                </CardDescription>
            </div>
            <Badge variant={room.matchType === 'Solo' ? 'secondary' : 'default'} className="whitespace-nowrap">
                <MatchTypeIcon type={room.matchType} />
                {room.matchType}
            </Badge>
        </div>
      </CardHeader>
      <CardContent className="flex-grow space-y-4">
        <div className="flex items-center text-sm text-muted-foreground">
            <MapPin className="h-4 w-4 mr-2" />
            <span>{room.region}</span>
        </div>
        <div className="flex items-center text-sm text-muted-foreground">
            <BarChart3 className="h-4 w-4 mr-2" />
            <span>{room.skillLevel} Skill</span>
        </div>
        <div className="flex items-center text-sm text-muted-foreground">
            <Clock className="h-4 w-4 mr-2" />
            <span>Starts {formatDistanceToNow(new Date(room.startTime), { addSuffix: true })}</span>
        </div>
      </CardContent>
      <CardFooter className="flex-col items-start space-y-4 bg-muted/50 p-4">
        <div className="flex items-center w-full justify-between">
            <div className="flex items-center">
                <Avatar className="h-8 w-8 mr-2">
                    <AvatarImage src={owner.avatarUrl} alt={owner.name} />
                    <AvatarFallback>{owner.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div className="text-sm font-medium flex items-center">
                    {owner.name}
                    {owner.isVerified && <ShieldCheck className="h-4 w-4 ml-1.5 text-accent-foreground fill-accent" />}
                </div>
            </div>
            <Link href={`/rooms/${room.id}`} passHref>
              <Button size="sm">View Details</Button>
            </Link>
        </div>
      </CardFooter>
    </Card>
  );
}

export default function HomePage() {
  const [regionFilter, setRegionFilter] = useState<Region | 'All'>('All');
  const [skillFilter, setSkillFilter] = useState<SkillLevel | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const { user } = useUser();
  const firestore = useFirestore();

  const roomMatchesQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    let q = query(collection(firestore, 'roomMatches'));
    if (regionFilter !== 'All') {
      q = query(q, where('region', '==', regionFilter));
    }
    if (skillFilter !== 'All') {
      q = query(q, where('skillLevel', '==', skillFilter));
    }
    return q;
  }, [firestore, regionFilter, skillFilter]);

  const { data: roomMatches, isLoading: isLoadingRooms } = useCollection<RoomMatch>(roomMatchesQuery);
  const { data: users, isLoading: isLoadingUsers } = useCollection<UserType>(useMemoFirebase(() => firestore ? collection(firestore, 'users') : null, [firestore]));

  const usersById = useMemo(() => {
    if (!users) return {};
    return users.reduce((acc, user) => {
      acc[user.id] = user;
      return acc;
    }, {} as Record<string, UserType>);
  }, [users]);
  
  const filteredMatches = useMemo(() => {
    if (!roomMatches) return [];
    return roomMatches.filter(match => {
        const owner = usersById[match.userId];
        const searchMatch = 
            match.gameName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            match.roomId.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (owner && owner.name.toLowerCase().includes(searchQuery.toLowerCase()));
        return searchMatch;
    });
  }, [roomMatches, searchQuery, usersById]);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col sm:flex-row justify-between items-center mb-8 gap-4">
        <div className="text-center sm:text-left">
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Available Rooms</h1>
            <p className="text-muted-foreground">Find your next match and dominate the arena.</p>
        </div>
        {user ? (
          <Link href="/rooms/create">
            <Button>
              <PlusCircle className="mr-2 h-4 w-4" />
              Create Room
            </Button>
          </Link>
        ) : (
          <Link href="/login">
            <Button>Login to Create Room</Button>
          </Link>
        )}
      </div>

      <div className="mb-6 p-4 border rounded-lg bg-card">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div className='md:col-span-2'>
              <label htmlFor="search" className="text-sm font-medium text-muted-foreground">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder="Search by game, room ID, or owner..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <div>
              <label htmlFor="region" className="text-sm font-medium text-muted-foreground">Region</label>
              <Select value={regionFilter} onValueChange={(value) => setRegionFilter(value as Region | 'All')}>
                <SelectTrigger id="region">
                  <SelectValue placeholder="Filter by region" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Regions</SelectItem>
                  <SelectItem value="North America">North America</SelectItem>
                  <SelectItem value="Europe">Europe</SelectItem>
                  <SelectItem value="Asia">Asia</SelectItem>
                  <SelectItem value="South America">South America</SelectItem>
                  <SelectItem value="Oceania">Oceania</SelectItem>
                  <SelectItem value="Global">Global</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label htmlFor="skill" className="text-sm font-medium text-muted-foreground">Skill Level</label>
              <Select value={skillFilter} onValueChange={(value) => setSkillFilter(value as SkillLevel | 'All')}>
                <SelectTrigger id="skill">
                  <SelectValue placeholder="Filter by skill level" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Skill Levels</SelectItem>
                  <SelectItem value="Beginner">Beginner</SelectItem>
                  <SelectItem value="Intermediate">Intermediate</SelectItem>
                  <SelectItem value="Advanced">Advanced</SelectItem>
                  <SelectItem value="Pro">Pro</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
      </div>
      
      {(isLoadingRooms || isLoadingUsers) && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-[300px] w-full" />)}
        </div>
      )}

      {!isLoadingRooms && !isLoadingUsers && filteredMatches.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMatches.map(room => (
            <RoomCard key={room.id} room={room} owner={usersById[room.userId]} />
          ))}
        </div>
      ) : (
        !isLoadingRooms && !isLoadingUsers && (
          <div className="text-center py-20 bg-card rounded-lg">
              <h2 className="text-2xl font-semibold">No Rooms Found</h2>
              <p className="mt-2 text-muted-foreground">Try adjusting your filters or create a new room!</p>
          </div>
        )
      )}
    </div>
  );
}
