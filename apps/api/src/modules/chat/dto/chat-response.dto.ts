export class ChatSessionResponseDto {
  id: string;
  title: string;
  created_at: Date;
  updated_at: Date;
}

export class ChatSessionWithStatsResponseDto {
  id: string;
  title: string;
  message_count: number;
  last_message_preview: string | null;
  created_at: Date;
  updated_at: Date;
}

export class ChatMessageResponseDto {
  id: string;
  role: string;
  content: string;
  citations?: any[];
  created_at: Date;
}

export class GetMessagesResponseDto {
  messages: ChatMessageResponseDto[];
}

export class GetSessionsResponseDto {
  sessions: ChatSessionWithStatsResponseDto[];
}
