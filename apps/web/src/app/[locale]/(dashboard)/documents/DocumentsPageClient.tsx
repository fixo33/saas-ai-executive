'use client';

import { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { DocumentUpload } from '@/components/documents/DocumentUpload';
import { DocumentList } from '@/components/documents/DocumentList';
import { GroupFilterSidebar } from '@/components/documents/GroupFilterSidebar';
import { DocumentGroupManager } from '@/components/documents/DocumentGroupManager';
import { DeleteGroupModal } from '@/components/documents/DeleteGroupModal';
import { LanguageSelector } from '@/components/layout/LanguageSelector';
import { useDocumentGroupsStore } from '@/lib/stores/documentGroupsStore';
import { DocumentGroup } from '@/lib/stores/documentGroupsStore';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Menu, FolderPlus } from 'lucide-react';
import { DocumentsPageClientProps } from './types';

export function DocumentsPageClient({ t }: DocumentsPageClientProps) {
  const searchParams = useSearchParams();
  const { selectedGroupId, setSelectedGroup } = useDocumentGroupsStore();

  // Modal states
  const [isCreateGroupModalOpen, setIsCreateGroupModalOpen] = useState(false);
  const [isEditGroupModalOpen, setIsEditGroupModalOpen] = useState(false);
  const [isDeleteGroupModalOpen, setIsDeleteGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState<DocumentGroup | undefined>();
  const [deletingGroup, setDeletingGroup] = useState<DocumentGroup | undefined>();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Handle URL parameter for group filtering
  useEffect(() => {
    const groupId = searchParams?.get('group');
    if (groupId !== selectedGroupId) {
      setSelectedGroup(groupId);
    }
  }, [searchParams, selectedGroupId, setSelectedGroup]);

  const handleCreateGroup = () => {
    setIsCreateGroupModalOpen(true);
  };

  const handleEditGroup = (group: DocumentGroup) => {
    setEditingGroup(group);
    setIsEditGroupModalOpen(true);
  };

  const handleDeleteGroup = (group: DocumentGroup) => {
    setDeletingGroup(group);
    setIsDeleteGroupModalOpen(true);
  };

  const handleMobileSidebarClose = () => {
    setIsMobileSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop Layout */}
      <div className="hidden md:flex min-h-screen">
        {/* Groups Sidebar */}
        <GroupFilterSidebar
          onCreateGroup={handleCreateGroup}
          onEditGroup={handleEditGroup}
          onDeleteGroup={handleDeleteGroup}
          isMobile={false}
        />

        {/* Main Content */}
        <div className="flex-1 bg-gray-50/50">
          {/* Desktop Header */}
          <div className="hidden md:block bg-white border-b border-gray-200">
            <div className="container mx-auto px-8 py-6">
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h1 className="text-3xl font-bold text-foreground tracking-tight">{t('title')}</h1>
                  <p className="mt-2 text-lg text-muted-foreground">
                    {t('description')}
                  </p>
                </div>
                <div className="ml-6">
                  <LanguageSelector />
                </div>
              </div>
            </div>
          </div>

          {/* Common Content for both Desktop and Mobile */}
          <div className="container mx-auto px-8 py-8">
            <div className="space-y-8">
              <DocumentUpload />
              <DocumentList selectedGroupId={selectedGroupId} />
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Layout */}
      <div className="md:hidden">
        {/* Mobile Header */}
        <div className="sticky top-0 z-40 bg-white border-b border-gray-200 shadow-sm">
          <div className="container mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <Sheet open={isMobileSidebarOpen} onOpenChange={setIsMobileSidebarOpen}>
                  <SheetTrigger asChild>
                    <Button variant="ghost" size="icon" aria-label="Open groups menu" className="shrink-0">
                      <Menu className="h-5 w-5" />
                    </Button>
                  </SheetTrigger>
                  <SheetContent side="left" className="w-80 p-0">
                    <SheetHeader className="p-4 border-b bg-gradient-to-r from-gray-50 to-white">
                      <SheetTitle className="text-lg font-bold">Groups</SheetTitle>
                    </SheetHeader>
                    <GroupFilterSidebar
                      onCreateGroup={handleCreateGroup}
                      onEditGroup={handleEditGroup}
                      onDeleteGroup={handleDeleteGroup}
                      isMobile={true}
                      onMobileClose={handleMobileSidebarClose}
                    />
                  </SheetContent>
                </Sheet>
                <div className="flex-1 min-w-0">
                  <h1 className="text-lg font-bold text-foreground truncate">{t('title')}</h1>
                  <p className="text-xs text-muted-foreground line-clamp-1">
                    {t('description')}
                  </p>
                </div>
              </div>
              <Button
                size="sm"
                onClick={handleCreateGroup}
                className="flex items-center gap-2 shrink-0 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
              >
                <FolderPlus className="w-4 h-4" />
                <span className="hidden sm:inline">New Group</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Mobile Content */}
        <div className="bg-gray-50/50 min-h-screen">
          <div className="container mx-auto px-4 py-6">
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-foreground mb-4">
                  {t('list.title')}
                </h2>
              </div>
              <div className="space-y-6">
                <DocumentUpload />
                <DocumentList selectedGroupId={selectedGroupId} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <DocumentGroupManager
        isOpen={isCreateGroupModalOpen}
        onClose={() => setIsCreateGroupModalOpen(false)}
        mode="create"
      />

      <DocumentGroupManager
        isOpen={isEditGroupModalOpen}
        onClose={() => {
          setIsEditGroupModalOpen(false);
          setEditingGroup(undefined);
        }}
        mode="edit"
        group={editingGroup}
      />

      <DeleteGroupModal
        isOpen={isDeleteGroupModalOpen}
        onClose={() => {
          setIsDeleteGroupModalOpen(false);
          setDeletingGroup(undefined);
        }}
        group={deletingGroup}
      />
    </div>
  );
}