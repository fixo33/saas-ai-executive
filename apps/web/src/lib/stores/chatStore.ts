import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

export interface ChatSession {
  id: string;
  tenant_id: string;
  title: string;
  message_count?: number;
  last_message_preview?: string | null;
  created_at: string;
  updated_at: string;
}

interface ChatState {
  sessions: ChatSession[];
  currentSessionId: string | null;
  selectedGroupIds: string[];

  setSessions: (sessions: ChatSession[]) => void;
  setCurrentSession: (sessionId: string) => void;
  addSession: (session: ChatSession) => void;
  removeSession: (sessionId: string) => void;
  updateSessionTitle: (sessionId: string, title: string) => void;
  setSelectedGroupIds: (groupIds: string[]) => void;
}

export const useChatStore = create<ChatState>()(
  devtools(
    persist(
      (set, get) => ({
        sessions: [],
        currentSessionId: null,
        selectedGroupIds: [],

        setSessions: (sessions) => {
          set({ sessions });
        },

        setCurrentSession: (sessionId) => {
          set({ currentSessionId: sessionId });
        },

        addSession: (session) => {
          const { sessions } = get();
          const existingIndex = sessions.findIndex(s => s.id === session.id);

          if (existingIndex >= 0) {
            // Update existing session
            const updatedSessions = [...sessions];
            updatedSessions[existingIndex] = session;
            set({ sessions: updatedSessions });
          } else {
            // Add new session at the beginning
            set({ sessions: [session, ...sessions] });
          }
        },

        removeSession: (sessionId) => {
          const { sessions } = get();
          set({
            sessions: sessions.filter(s => s.id !== sessionId),
            currentSessionId: get().currentSessionId === sessionId ? null : get().currentSessionId
          });
        },

        updateSessionTitle: (sessionId, title) => {
          const { sessions } = get();
          const updatedSessions = sessions.map(session =>
            session.id === sessionId
              ? { ...session, title, updated_at: new Date().toISOString() }
              : session
          );
          set({ sessions: updatedSessions });
        },

        setSelectedGroupIds: (groupIds) => {
          set({ selectedGroupIds: groupIds });
        },
      }),
      {
        name: 'chat-storage',
        partialize: (state) => ({
          selectedGroupIds: state.selectedGroupIds,
        }),
      }
    ),
    {
      name: 'chat-store',
    }
  )
);