export interface UserSession {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface PostRecord {
  id: string;
  session_id: string;
  user_id: string;
  topic: string;
  pillar?: string;
  summary?: string;
  trend_data?: any;
  outline?: any;
  pov?: string;
  generated_post?: string;
  image_url?: string;
  scheduled_for?: string;
  status: 'draft' | 'approved' | 'posted' | 'scheduled';
  created_at: string;
  updated_at?: string;
}

export interface PostTrackingRecord {
  id: string;
  user_id: string;
  session_id?: string;
  title: string;
  content_preview: string;
  linkedin_post_url?: string;
  likes: number;
  comments: number;
  views: number;
  posted_on: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  type?: 'text' | 'trends' | 'outline' | 'final_post' | 'approval_request' | 'image';
  metadata?: any;
}

export enum ConversationStage {
  IDLE = 'IDLE',
  RESEARCHING = 'RESEARCHING',
  OUTLINING = 'OUTLINING',
  WAITING_FOR_POV = 'WAITING_FOR_POV',
  STYLE_CHECK = 'STYLE_CHECK', // NEW STAGE
  DRAFTING = 'DRAFTING',
  REVIEWING = 'REVIEWING',
  PUBLISHING = 'PUBLISHING',
  COMPLETED = 'COMPLETED'
}

export interface ReferencePost {
  id: string;
  content: string;
  created_at: string;
}