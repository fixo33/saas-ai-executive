'use client';

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CompanyContext } from '@/types/company-context';

interface ContextPreviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  context: CompanyContext;
}

/**
 * Context Preview Modal Component
 *
 * Displays a comprehensive preview of the company context configuration.
 * Shows all context fields in a readable format and estimates token impact.
 *
 * AC: 10, 11
 */
export function ContextPreviewModal({
  open,
  onOpenChange,
  context,
}: ContextPreviewModalProps) {
  // Estimate token count (rough calculation: chars / 4 ≈ tokens)
  const estimateTokens = () => {
    const contextString = JSON.stringify(context);
    return Math.ceil(contextString.length / 4);
  };

  const tokenCount = estimateTokens();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Vista previa de contexto</DialogTitle>
          <DialogDescription>
            Revisa cómo está configurado tu contexto empresarial
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Description */}
          {context.description && (
            <div>
              <h3 className="text-sm font-semibold mb-1">Descripción</h3>
              <p className="text-sm text-muted-foreground">{context.description}</p>
            </div>
          )}

          <div className="border-t" />

          {/* Industry */}
          {context.industry && (
            <div>
              <h3 className="text-sm font-semibold mb-1">Industria</h3>
              <p className="text-sm text-muted-foreground">{context.industry}</p>
            </div>
          )}

          {/* Company Size */}
          {context.companySize && (
            <div>
              <h3 className="text-sm font-semibold mb-1">Tamaño de la empresa</h3>
              <p className="text-sm text-muted-foreground">{context.companySize}</p>
            </div>
          )}

          {/* Main Products */}
          {context.mainProducts && context.mainProducts.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold mb-1">Productos principales</h3>
              <ul className="text-sm text-muted-foreground space-y-1">
                {context.mainProducts.map((product, index) => (
                  <li key={index} className="flex items-center gap-2">
                    <span>•</span>
                    <span>{product}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Target Customers */}
          {context.targetCustomers && (
            <div>
              <h3 className="text-sm font-semibold mb-1">Clientes objetivo</h3>
              <p className="text-sm text-muted-foreground">{context.targetCustomers}</p>
            </div>
          )}

          {/* Business Model */}
          {context.businessModel && (
            <div>
              <h3 className="text-sm font-semibold mb-1">Modelo de negocio</h3>
              <p className="text-sm text-muted-foreground">{context.businessModel}</p>
            </div>
          )}

          {/* Strategic Goals */}
          {context.strategicGoals && context.strategicGoals.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold mb-1">Objetivos estratégicos</h3>
              <ul className="text-sm text-muted-foreground space-y-1">
                {context.strategicGoals.map((goal, index) => (
                  <li key={index} className="flex items-center gap-2">
                    <span>•</span>
                    <span>{goal}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Cultural Values */}
          {context.culturalValues && context.culturalValues.length > 0 && (
            <div>
              <h3 className="text-sm font-semibold mb-1">Valores culturales</h3>
              <ul className="text-sm text-muted-foreground space-y-1">
                {context.culturalValues.map((value, index) => (
                  <li key={index} className="flex items-center gap-2">
                    <span>•</span>
                    <span>{value}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Technical Constraints */}
          {context.technicalConstraints && (
            <div>
              <h3 className="text-sm font-semibold mb-1">Restricciones técnicas</h3>
              <p className="text-sm text-muted-foreground">{context.technicalConstraints}</p>
            </div>
          )}

          {/* Preferred Tone */}
          {context.preferredTone && (
            <div>
              <h3 className="text-sm font-semibold mb-1">Tono preferido</h3>
              <p className="text-sm text-muted-foreground">{context.preferredTone}</p>
            </div>
          )}

          {/* Confidentiality Level */}
          {context.confidentialityLevel && (
            <div>
              <h3 className="text-sm font-semibold mb-1">Nivel de confidencialidad</h3>
              <p className="text-sm text-muted-foreground">{context.confidentialityLevel}</p>
            </div>
          )}

          <div className="border-t" />

          {/* Token Estimate */}
          <div className="bg-blue-50 dark:bg-blue-950 rounded-lg p-3 border border-blue-200 dark:border-blue-800">
            <h3 className="text-sm font-semibold mb-1">Impacto en tokens</h3>
            <p className="text-sm text-muted-foreground">
              Este contexto añadirá aproximadamente <span className="font-semibold">{tokenCount} tokens</span> a cada respuesta.
            </p>
          </div>

          <div className="border-t" />

          {/* Updated At */}
          {context.updatedAt && (
            <div className="text-xs text-muted-foreground">
              Última actualización: {new Date(context.updatedAt).toLocaleString('es-ES')}
            </div>
          )}

          <Button onClick={() => onOpenChange(false)} className="w-full">
            Cerrar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
