import type { User, RoomMatch, JoinRequest, Notification, ChatMessage } from '@/lib/types';
import { placeholderImages } from '@/lib/placeholder-images.json';

// Mock Users
export const users: User[] = [
  { id: 'user-1', name: 'GamerX', email: 'gamerx@example.com', avatarUrl: placeholderImages[0].imageUrl, inGameId: 'GX12345', isVerified: true, reputationScore: 95, region: 'North America' },
  { id: 'user-2', name: 'ProPlayerZ', email: 'pro@example.com', avatarUrl: placeholderImages[1].imageUrl, inGameId: 'PPZ54321', isVerified: true, reputationScore: 88, region: 'Europe' },
  { id: 'user-3', name: 'NewbieNeko', email: 'neko@example.com', avatarUrl: placeholderImages[2].imageUrl, inGameId: 'Neko007', isVerified: false, reputationScore: 72, region: 'Asia' },
  { id: 'user-4', name: 'Slayer', email: 'slayer@example.com', avatarUrl: placeholderImages[3].imageUrl, inGameId: 'Slayer99', isVerified: false, reputationScore: 65, region: 'South America' },
  { id: 'user-5', name: 'Valkyrie', email: 'val@example.com', avatarUrl: placeholderImages[4].imageUrl, inGameId: 'ValkyrieOne', isVerified: true, reputationScore: 98, region: 'North America' },
];

export const currentUser = users[0];

// Mock Join Requests
export const joinRequests: JoinRequest[] = [
  { id: 'req-1', user: users[2], roomMatchId: 'room-1', status: 'Pending', createdAt: new Date(Date.now() - 3600000 * 1) },
  { id: 'req-2', user: users[3], roomMatchId: 'room-1', status: 'Pending', createdAt: new Date(Date.now() - 3600000 * 2) },
  { id: 'req-3', user: users[4], roomMatchId: 'room-2', status: 'Accepted', createdAt: new Date(Date.now() - 3600000 * 5) },
  { id: 'req-4', user: currentUser, roomMatchId: 'room-3', status: 'Pending', createdAt: new Date(Date.now() - 3600000 * 0.5) },
  { id: 'req-5', user: currentUser, roomMatchId: 'room-4', status: 'Rejected', createdAt: new Date(Date.now() - 3600000 * 24) },
];


// Mock Room Matches
export const roomMatches: RoomMatch[] = [
  { 
    id: 'room-1', 
    gameName: 'Free Fire', 
    roomId: 'FF-A1B2', 
    matchType: 'Squad', 
    region: 'North America', 
    skillLevel: 'Advanced', 
    startTime: new Date(Date.now() + 3600000 * 2), // 2 hours from now
    owner: users[0], 
    participants: [users[0]],
    requests: joinRequests.filter(r => r.roomMatchId === 'room-1'),
    roomPassword: 'securepassword123'
  },
  { 
    id: 'room-2', 
    gameName: 'Free Fire', 
    roomId: 'FF-C3D4', 
    matchType: 'Duo', 
    region: 'Europe', 
    skillLevel: 'Intermediate', 
    startTime: new Date(Date.now() + 3600000 * 4), // 4 hours from now
    owner: users[1], 
    participants: [users[1], users[4]],
    requests: joinRequests.filter(r => r.roomMatchId === 'room-2'),
    roomPassword: 'duo-password-456'
  },
  { 
    id: 'room-3', 
    gameName: 'Free Fire', 
    roomId: 'FF-E5F6', 
    matchType: 'Solo', 
    region: 'Asia', 
    skillLevel: 'Beginner', 
    startTime: new Date(Date.now() + 3600000 * 1), // 1 hour from now
    owner: users[2],
    participants: [users[2]],
    requests: joinRequests.filter(r => r.roomMatchId === 'room-3'),
    roomPassword: 'solo-pass-789'
  },
  { 
    id: 'room-4', 
    gameName: 'PUBG Mobile', 
    roomId: 'PUBG-G7H8', 
    matchType: 'Squad', 
    region: 'Global', 
    skillLevel: 'Pro', 
    startTime: new Date(Date.now() + 3600000 * 6), // 6 hours from now
    owner: users[4],
    participants: [users[4]],
    requests: joinRequests.filter(r => r.roomMatchId === 'room-4'),
    roomPassword: 'pro-squad-pass'
  },
    { 
    id: 'room-5', 
    gameName: 'Free Fire', 
    roomId: 'FF-I9J0', 
    matchType: 'Squad', 
    region: 'South America', 
    skillLevel: 'Intermediate', 
    startTime: new Date(Date.now() + 3600000 * 3), // 3 hours from now
    owner: users[3],
    participants: [users[3]],
    requests: joinRequests.filter(r => r.roomMatchId === 'room-5'),
    roomPassword: 'south-america-squad'
  },
];

export const notifications: Notification[] = [
    { id: 'notif-1', message: "Your request to join 'Free Fire Fun' was accepted.", read: false, createdAt: new Date(Date.now() - 3600000 * 0.1), link: '/rooms/room-2' },
    { id: 'notif-2', message: "New request to join your room 'FF-A1B2'.", read: false, createdAt: new Date(Date.now() - 3600000 * 0.2), link: '/rooms/room-1' },
    { id: 'notif-3', message: "Your room 'PUBG Pros' starts in 1 hour.", read: true, createdAt: new Date(Date.now() - 3600000 * 2), link: '/rooms/room-4' },
    { id: 'notif-4', message: "Your request for 'Asia Solo Rank Push' was rejected.", read: true, createdAt: new Date(Date.now() - 3600000 * 24), link: '/requests' },
];

export const chatMessages: ChatMessage[] = [
    { id: 'chat-1', user: users[1], message: 'Hey everyone, ready for the match?', timestamp: new Date(Date.now() - 60000 * 5) },
    { id: 'chat-2', user: users[4], message: 'Yeah, let\'s do this! What\'s the plan?', timestamp: new Date(Date.now() - 60000 * 4) },
    { id: 'chat-3', user: users[1], message: 'Let\'s drop at the usual spot. I\'ll ping the location on the map.', timestamp: new Date(Date.now() - 60000 * 3) },
    { id: 'chat-4', user: currentUser, message: 'I can join you in this room.', timestamp: new Date(Date.now() - 60000 * 2) },
];
