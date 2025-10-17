import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

export interface DocumentGroup {
  id: string;
  tenant_id: string;
  name: string;
  description?: string;
  color?: string;
  icon?: string;
  document_count: number;
  created_at: string;
  updated_at: string;
}

interface DocumentGroupsState {
  groups: DocumentGroup[];
  selectedGroupId: string | null;

  setGroups: (groups: DocumentGroup[]) => void;
  addGroup: (group: DocumentGroup) => void;
  updateGroup: (groupId: string, updates: Partial<DocumentGroup>) => void;
  deleteGroup: (groupId: string) => void;
  setSelectedGroup: (groupId: string | null) => void;
}

export const useDocumentGroupsStore = create<DocumentGroupsState>()(
  devtools(
    (set, get) => ({
      groups: [],
      selectedGroupId: null,

      setGroups: (groups) => {
        set({ groups });
      },

      addGroup: (group) => {
        const { groups } = get();
        const existingIndex = groups.findIndex(g => g.id === group.id);

        if (existingIndex >= 0) {
          // Update existing group
          const updatedGroups = [...groups];
          updatedGroups[existingIndex] = group;
          set({ groups: updatedGroups });
        } else {
          // Add new group at the beginning
          set({ groups: [group, ...groups] });
        }
      },

      updateGroup: (groupId, updates) => {
        const { groups } = get();
        const updatedGroups = groups.map(group =>
          group.id === groupId
            ? { ...group, ...updates, updated_at: new Date().toISOString() }
            : group
        );
        set({ groups: updatedGroups });
      },

      deleteGroup: (groupId) => {
        const { groups, selectedGroupId } = get();
        set({
          groups: groups.filter(g => g.id !== groupId),
          selectedGroupId: selectedGroupId === groupId ? null : selectedGroupId
        });
      },

      setSelectedGroup: (groupId) => {
        set({ selectedGroupId: groupId });
      },
    }),
    {
      name: 'document-groups-store',
    }
  )
);