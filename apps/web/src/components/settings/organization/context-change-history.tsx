'use client';

import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertCircle, ChevronDown, ChevronUp, Undo2, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToast } from '@/lib/hooks/use-toast';
import { env } from '@/lib/env';

interface ContextChange {
  field: string;
  oldValue: string;
  newValue: string;
}

interface ContextVersion {
  version: number;
  timestamp: string;
  changes: ContextChange[];
  changedBy?: string;
}

interface ContextChangeHistoryProps {
  tenantId?: string;
}

/**
 * Context Change History Component
 *
 * Displays a list of context version changes and allows users to revert to previous versions.
 * Shows field-level changes with old and new values.
 *
 * AC: 12, 13, 14
 */
export function ContextChangeHistory({ tenantId }: ContextChangeHistoryProps) {
  const { toast } = useToast();
  const [history, setHistory] = useState<ContextVersion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedVersions, setExpandedVersions] = useState<Set<number>>(new Set());
  const [revertConfirmation, setRevertConfirmation] = useState<{
    open: boolean;
    version?: number;
  }>({ open: false });
  const [isReverting, setIsReverting] = useState(false);

  // Fetch context change history
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        setIsLoading(true);
        const response = await fetch(`${env.apiUrl}/api/tenant/context/history?limit=5&offset=0`, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        });

        if (!response.ok) {
          const errorBody = await response.text();
          console.error(`API Error: Status ${response.status}`, {
            status: response.status,
            statusText: response.statusText,
            body: errorBody,
          });
          throw new Error(
            response.status === 404
              ? 'El endpoint de historial no está disponible'
              : `Error ${response.status}: No se pudo cargar el historial`
          );
        }

        const data = await response.json();
        setHistory(data.data || []);
      } catch (error) {
        console.error('Error fetching context history:', error);
        toast({
          title: 'Error',
          description:
            error instanceof Error
              ? error.message
              : 'No se pudo cargar el historial de cambios',
          variant: 'destructive',
        });
        // Set empty history to allow page to render without crashing
        setHistory([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchHistory();
  }, [toast]);

  // Toggle version expansion
  const toggleExpanded = (version: number) => {
    const newExpanded = new Set(expandedVersions);
    if (newExpanded.has(version)) {
      newExpanded.delete(version);
    } else {
      newExpanded.add(version);
    }
    setExpandedVersions(newExpanded);
  };

  // Handle revert action
  const handleRevert = async (version: number) => {
    try {
      setIsReverting(true);
      const response = await fetch(`${env.apiUrl}/api/tenant/context/revert/${version}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to revert context');
      }

      const data = await response.json();

      toast({
        title: 'Éxito',
        description: `Contexto restaurado a v#${version}`,
      });

      // Refresh history
      const historyResponse = await fetch(`${env.apiUrl}/api/tenant/context/history?limit=5&offset=0`);
      const historyData = await historyResponse.json();
      setHistory(historyData.data || []);

      setRevertConfirmation({ open: false });
    } catch (error) {
      console.error('Error reverting context:', error);
      toast({
        title: 'Error',
        description: 'No se pudo restaurar el contexto',
        variant: 'destructive',
      });
    } finally {
      setIsReverting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Historial de cambios</h3>
        <div className="flex items-center justify-center p-8">
          <Loader2 className="w-5 h-5 animate-spin" />
        </div>
      </div>
    );
  }

  if (history.length === 0) {
    return (
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Historial de cambios</h3>
        <div className="text-center p-8 text-muted-foreground">
          <p>No hay cambios registrados aún</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Historial de cambios</h3>

      <div className="space-y-2">
        {history.map((version) => {
          const isExpanded = expandedVersions.has(version.version);
          const previousVersion = version.version - 1;

          return (
            <div
              key={version.version}
              className="border rounded-lg overflow-hidden"
            >
              {/* Version header */}
              <button
                onClick={() => toggleExpanded(version.version)}
                className={cn(
                  "w-full flex items-center justify-between p-4",
                  "bg-muted/50 hover:bg-muted transition-colors"
                )}
              >
                <div className="flex items-center gap-4 flex-1 text-left">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">v#{version.version}</span>
                      {previousVersion > 0 && (
                        <span className="text-xs text-muted-foreground">
                          → v#{previousVersion}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {format(new Date(version.timestamp), 'PPp', { locale: es })}
                    </p>
                  </div>
                  {version.changedBy && (
                    <span className="text-xs text-muted-foreground">
                      Por: {version.changedBy}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {isExpanded ? (
                    <ChevronUp className="w-5 h-5 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-muted-foreground" />
                  )}
                </div>
              </button>

              {/* Version details - expanded */}
              {isExpanded && (
                <>
                  <div className="border-t" />
                  <div className="p-4 space-y-3">
                    {/* Changes list */}
                    <div className="space-y-2">
                      {version.changes.map((change, index) => (
                        <div key={index} className="text-sm">
                          <p className="font-medium mb-1">{change.field}</p>
                          <div className="grid grid-cols-2 gap-2 text-xs">
                            <div>
                              <span className="text-muted-foreground">Anterior:</span>
                              <p className="text-red-600 dark:text-red-400 break-words">
                                &quot;{change.oldValue}&quot;
                              </p>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Nuevo:</span>
                              <p className="text-green-600 dark:text-green-400 break-words">
                                &quot;{change.newValue}&quot;
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="border-t" />

                    {/* Revert button */}
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full text-destructive hover:text-destructive"
                      onClick={() =>
                        setRevertConfirmation({ open: true, version: version.version })
                      }
                    >
                      <Undo2 className="w-4 h-4 mr-2" />
                      Restaurar a v#{previousVersion > 0 ? previousVersion : version.version - 1}
                    </Button>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Revert confirmation dialog */}
      <Dialog
        open={revertConfirmation.open}
        onOpenChange={(open) => setRevertConfirmation({ open })}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-destructive" />
              ¿Restaurar contexto?
            </DialogTitle>
            <DialogDescription>
              Se restaurará el contexto a la versión #{revertConfirmation.version}.
              Esta acción no se puede deshacer inmediatamente.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setRevertConfirmation({ open: false })}
              disabled={isReverting}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (revertConfirmation.version) {
                  handleRevert(revertConfirmation.version);
                }
              }}
              disabled={isReverting}
            >
              {isReverting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Restaurar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
