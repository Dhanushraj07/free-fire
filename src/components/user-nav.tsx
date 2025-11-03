'use client';

import Link from 'next/link';
import {
  CreditCard,
  LogOut,
  Mail,
  Settings,
  User,
  LogIn
} from 'lucide-react';
import { getAuth, signOut } from 'firebase/auth';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from './ui/button';
import { useUser, useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { Badge } from './ui/badge';
import { collection, query, where } from 'firebase/firestore';
import type { JoinRequest } from '@/lib/types';


export function UserNav() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const receivedRequestsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'requests'), where('roomOwnerId', '==', user.uid), where('status', '==', 'Pending'));
  }, [firestore, user]);
  const { data: receivedRequests } = useCollection<JoinRequest>(receivedRequestsQuery);
  
  const unreadNotifications = receivedRequests?.length || 0;

  const handleLogout = () => {
    const auth = getAuth();
    signOut(auth);
  };
  
  if (isUserLoading) {
    return <div className="h-8 w-8 rounded-full bg-muted animate-pulse" />
  }

  if (!user) {
    return (
      <Link href="/login">
        <Button variant="outline">
          <LogIn className="mr-2 h-4 w-4" />
          Login
        </Button>
      </Link>
    )
  }
  
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative h-8 w-8 rounded-full">
          <Avatar className="h-9 w-9">
            <AvatarImage
              src={user.photoURL || undefined}
              alt={user.displayName || ''}
            />
            <AvatarFallback>{user.displayName ? user.displayName.charAt(0) : user.email?.charAt(0)}</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" align="end" forceMount>
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium leading-none">{user.displayName || 'User'}</p>
            <p className="text-xs leading-none text-muted-foreground">
              {user.email}
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem asChild>
            <Link href="/profile">
              <User className="mr-2 h-4 w-4" />
              <span>Profile</span>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href="/requests">
              <Mail className="mr-2 h-4 w-4" />
              <span>Requests</span>
              {unreadNotifications > 0 && <Badge variant="destructive" className="ml-auto">{unreadNotifications}</Badge>}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem>
            <Settings className="mr-2 h-4 w-4" />
            <span>Settings</span>
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleLogout}>
          <LogOut className="mr-2 h-4 w-4" />
          <span>Log out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
