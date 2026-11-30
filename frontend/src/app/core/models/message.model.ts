export interface ConversationSummary {
  id: number;
  itemId: number;
  itemTitle: string;
  itemImageUrl: string | null;
  otherUserId: number;
  otherUserDisplayName: string;
  otherUsername: string;
  lastMessage: string | null;
  lastMessageAt: string;
  unreadCount: number;
}

export interface Message {
  id: number;
  conversationId: number;
  senderId: number;
  senderDisplayName: string;
  mine: boolean;
  content: string;
  createdAt: string;
  readAt: string | null;
}

export interface ConversationDetail {
  id: number;
  itemId: number;
  itemTitle: string;
  itemImageUrl: string | null;
  itemStatus: string;
  otherUserId: number;
  otherUserDisplayName: string;
  otherUsername: string;
  messages: Message[];
}
