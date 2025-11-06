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
  contextVersionUsed: Map<string, number>; // Maps sessionId to context version
  contextAppliedIndicatorDismissed: Set<string>; // Set of sessionIds where indicator was dismissed

  setSessions: (sessions: ChatSession[]) => void;
  setCurrentSession: (sessionId: string) => void;
  addSession: (session: ChatSession) => void;
  removeSession: (sessionId: string) => void;
  updateSessionTitle: (sessionId: string, title: string) => void;
  setSelectedGroupIds: (groupIds: string[]) => void;
  setContextVersionUsed: (sessionId: string, version: number) => void;
  dismissContextIndicator: (sessionId: string) => void;
  isContextIndicatorDismissed: (sessionId: string) => boolean;
}

export const useChatStore = create<ChatState>()(
  devtools(
    persist(
      (set, get) => ({
        sessions: [],
        currentSessionId: null,
        selectedGroupIds: [],
        contextVersionUsed: new Map<string, number>(),
        contextAppliedIndicatorDismissed: new Set<string>(),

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
          const { sessions, contextVersionUsed, contextAppliedIndicatorDismissed } = get();
          const newContextVersionUsed = new Map(contextVersionUsed);
          const newContextIndicatorDismissed = new Set(contextAppliedIndicatorDismissed);

          newContextVersionUsed.delete(sessionId);
          newContextIndicatorDismissed.delete(sessionId);

          set({
            sessions: sessions.filter(s => s.id !== sessionId),
            currentSessionId: get().currentSessionId === sessionId ? null : get().currentSessionId,
            contextVersionUsed: newContextVersionUsed,
            contextAppliedIndicatorDismissed: newContextIndicatorDismissed,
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

        setContextVersionUsed: (sessionId, version) => {
          const { contextVersionUsed } = get();
          const newContextVersionUsed = new Map(contextVersionUsed);
          newContextVersionUsed.set(sessionId, version);
          set({ contextVersionUsed: newContextVersionUsed });
        },

        dismissContextIndicator: (sessionId) => {
          const { contextAppliedIndicatorDismissed } = get();
          const newContextIndicatorDismissed = new Set(contextAppliedIndicatorDismissed);
          newContextIndicatorDismissed.add(sessionId);
          set({ contextAppliedIndicatorDismissed: newContextIndicatorDismissed });
        },

        isContextIndicatorDismissed: (sessionId) => {
          const { contextAppliedIndicatorDismissed } = get();
          return contextAppliedIndicatorDismissed.has(sessionId);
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