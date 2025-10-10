'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Citation } from '@/types/models';

interface DocumentViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  citation: Citation | null; // null when modal closed
}

export function DocumentViewerModal({ isOpen, onClose, citation }: DocumentViewerModalProps) {
  // Calculate relevance percentage
  const relevancePercentage = citation ? Math.round(citation.relevance_score * 100) : 0;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden">
        <DialogHeader className="border-b pb-3 mb-4">
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <DialogTitle
                id="modal-title"
                className="text-lg font-semibold pr-8"
              >
                {citation?.document_name || 'Documento'}
              </DialogTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Relevancia: {relevancePercentage}%
              </p>
            </div>
            {/* Close button in top-right corner */}
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="absolute top-4 right-4"
              aria-label="Cerrar visor de documentos"
            >
              ×
            </Button>
          </div>
        </DialogHeader>

        {/* Document content */}
        {citation && (
          <ScrollArea className="max-h-[60vh]">
            <div className="pr-4">
              <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground">
                {citation.chunk_content}
              </p>
            </div>
          </ScrollArea>
        )}

        {/* Accessibility: Modal is properly labeled */}
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
          className="sr-only"
        >
          Visor de documentos para {citation?.document_name}
        </div>
      </DialogContent>
    </Dialog>
  );
}