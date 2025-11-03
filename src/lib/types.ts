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
  startTime: Date;
  roomPassword?: string; // Encrypted, only sent to accepted players
  owner: User;
  participants: User[];
  requests: JoinRequest[];
};

export type JoinRequestStatus = 'Pending' | 'Accepted' | 'Rejected';

export type JoinRequest = {
  id: string;
  user: User;
  roomMatchId: string;
  status: JoinRequestStatus;
  createdAt: Date;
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
  user: User;
  message: string;
  timestamp: Date;
};
