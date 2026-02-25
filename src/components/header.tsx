import Link from 'next/link';
import { Gamepad2 } from 'lucide-react';

import { UserNav } from '@/components/user-nav';
import { Button } from '@/components/ui/button';

export function Header() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 max-w-screen-2xl items-center">
        <Link href="/" className="mr-6 flex items-center space-x-2">
          <Gamepad2 className="h-6 w-6 text-primary" />
          <span className="font-bold sm:inline-block">
            SquadMatch Arena  
          </span>
        </Link>
        <nav className="flex items-center gap-6 text-sm">
          <Link
            href="/"
            className="transition-colors hover:text-foreground/80 text-foreground/60"
          >
            Home
          </Link>
          <Link
            href="/rooms/create"
            className="transition-colors hover:text-foreground/80 text-foreground/60"
          >
            Create Room
          </Link>
          <Link
            href="/requests"
            className="transition-colors hover:text-foreground/80 text-foreground/60"
          >
            Requests
          </Link>
          <Link
            href="/profile"
            className="transition-colors hover:text-foreground/80 text-foreground/60"
          >
            Profile
          </Link>
        </nav>
        <div className="flex flex-1 items-center justify-end space-x-4">
          <UserNav />
        </div>
      </div>
    </header>
  );
}
