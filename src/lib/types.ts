import type { Timestamp } from 'firebase/firestore';

export type User = {
  id: string;
  name: string;
  email: string;
  avatarUrl: string;
  inGameId: string;
  isVerified: boolean;
  reputationScore: number;
  region: Region;
};

export type MatchType = 'Solo' | 'Duo' | 'Squad';

export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'Pro';

export type Region = 'North America' | 'Europe' | 'Asia' | 'South America' | 'Oceania' | 'Global';

export type RoomMatch = {
  id: string;
  gameName: string;
  roomId: string;
  matchType: MatchType;
  region: Region;
  skillLevel: SkillLevel;
  startTime: string; // ISO String
  password?: string;
  userId: string;
  participants: string[];
  createdAt: Timestamp;
  maxParticipants: number;
  voiceChatEnabled: boolean;
};

export type JoinRequestStatus = 'Pending' | 'Accepted' | 'Rejected';

export type JoinRequest = {
  id: string;
  userId: string;
  roomMatchId: string;
  roomOwnerId: string;
  status: JoinRequestStatus;
  requestTime: Timestamp;
};

export type Notification = {
  id: string;
  message: string;
  read: boolean;
  createdAt: Date;
  link: string;
};

export type ChatMessage = {
  id: string;
  userId: string;
  roomMatchId: string;
  message: string;
  timestamp: Timestamp;
};
