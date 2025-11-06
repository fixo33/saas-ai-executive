'use client';

import { useState } from 'react';
import { Copy, Check, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useToast } from '@/lib/hooks/use-toast';
import { CompanyContext } from '@/types/company-context';

interface DemoChatPreviewProps {
  context: CompanyContext;
}

/**
 * Demo Chat Preview Component
 *
 * Shows users how their company context affects AI responses with side-by-side comparison.
 * Includes 3 example queries (strategy, product, technical) and allows copying responses.
 *
 * AC: 5, 6, 7, 8, 9
 */
export function DemoChatPreview({ context }: DemoChatPreviewProps) {
  const { toast } = useToast();
  const [expandedQueries, setExpandedQueries] = useState<Set<number>>(new Set([0]));
  const [copiedIndex, setCopiedIndex] = useState<string | null>(null);

  const toggleQuery = (index: number) => {
    const newExpanded = new Set(expandedQueries);
    if (newExpanded.has(index)) {
      newExpanded.delete(index);
    } else {
      newExpanded.add(index);
    }
    setExpandedQueries(newExpanded);
  };

  const copyToClipboard = (text: string, index: string) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    toast({
      description: 'Respuesta copiada al portapapeles',
    });
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  // Sample responses demonstrating context impact
  const demoQueries = [
    {
      title: 'Pregunta Estratégica',
      query: '¿Cómo puedo mejorar la retención de clientes?',
      withContext: `Basándome en que tu empresa es ${context.industry} con un modelo de negocio ${context.businessModel} y un tamaño de ${context.companySize}, recomendaría:

1. **Implementar un programa de éxito del cliente**: Para empresas ${context.businessModel === 'Subscription' ? 'basadas en suscripción' : 'como la tuya'}, la retención es crítica. Designa un equipo dedicado a ${context.targetCustomers || 'tus clientes principales'}.

2. **Analizar el ciclo de vida del cliente**: Enfócate en los primeros 30/60/90 días donde es más probable que los clientes abandonen.

3. **Crear contenido educativo**: Dado que tus productos principales son ${context.mainProducts?.join(', ') || 'tus servicios principales'}, desarrolla webinars y documentación sobre casos de uso avanzados.

4. **Establecer métricas NPS**: Mide la satisfacción regularmente y actúa rápidamente en problemas.`,
      withoutContext: `Para mejorar la retención de clientes, considera:

1. **Implementar un programa de éxito del cliente**: Designa un equipo dedicado a ayudar a los clientes a lograr sus objetivos.

2. **Analizar el ciclo de vida**: Enfócate en los primeros meses cuando el abandono es más probable.

3. **Crear contenido educativo**: Desarrolla recursos para ayudar a los clientes a usar mejor tu producto.

4. **Medir la satisfacción**: Usa NPS y otras métricas para entender qué está funcionando.`,
    },
    {
      title: 'Pregunta de Producto',
      query: '¿Qué características debería priorizar?',
      withContext: `Para tu ${context.industry} con modelo ${context.businessModel}, la priorización depende de tu estrategia:

${context.strategicGoals?.length ? `**Tus objetivos estratégicos** (${context.strategicGoals.join(', ')}) sugieren enfocarse en:` : '**Considerando el mercado actual:**'}

1. **Integraciones**: Los clientes de ${context.industry} valoran altamente las integraciones con herramientas existentes.

2. **Escalabilidad**: Con un equipo de ${context.companySize}, necesitarás características que escalen sin aumentar carga operativa.

3. **Análisis**: El acceso a datos es crucial para ${context.targetCustomers || 'clientes B2B'}.

4. **Automatización**: Reduce la fricción en tareas repetitivas dentro de ${context.mainProducts?.join(', ') || 'tus productos'}.`,
      withoutContext: `Para priorizar características:

1. **Integraciones**: Las integraciones son altamente valoradas por los clientes.

2. **Escalabilidad**: Considera cómo escalar tu plataforma.

3. **Análisis**: Proporciona insights valiosos a los usuarios.

4. **Automatización**: Reduce tareas manuales.`,
    },
    {
      title: 'Pregunta Técnica',
      query: '¿Qué arquitectura recomendas?',
      withContext: `Para una empresa ${context.industry} de ${context.companySize} personas:

${context.technicalConstraints ? `**Considerando tus restricciones técnicas** (${context.technicalConstraints}):` : '**Recomendaciones técnicas:**'}

1. **Arquitectura de microservicios**: Permite que equipos pequeños trabajen independientemente en ${context.mainProducts?.join(', ') || 'diferentes productos'}.

2. **Base de datos escalable**: Usa PostgreSQL o similar que pueda crecer con tu empresa.

3. **Caché inteligente**: Redis/Memcached para mejorar performance en usuario intensivo.

4. **Infrastructure as Code**: Automatiza tu deploys para mantener ${context.companySize} en sintonía.

5. **Monitoreo**: Implementa alertas tempranas para mantener confiabilidad.`,
      withoutContext: `Para una arquitectura técnica sólida:

1. **Microservicios**: Permite escalabilidad y mantenibilidad.

2. **Bases de datos escalables**: Elige soluciones que crezcan con tus necesidades.

3. **Caché**: Mejora la performance con caching inteligente.

4. **Automatización**: Implementa CI/CD para deploys confiables.

5. **Monitoreo**: Mantén visibilidad en tu sistema.`,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold mb-2">Ver cómo tu contexto afecta las respuestas</h2>
        <p className="text-sm text-muted-foreground">
          Compara cómo el Asistente IA responde con y sin tu contexto empresarial
        </p>
      </div>

      <div className="border-t" />

      <div className="space-y-4">
        {demoQueries.map((demoQuery, queryIndex) => {
          const isExpanded = expandedQueries.has(queryIndex);

          return (
            <div key={queryIndex} className="border rounded-lg overflow-hidden">
              {/* Query header */}
              <button
                onClick={() => toggleQuery(queryIndex)}
                className={cn(
                  "w-full flex items-center justify-between p-4",
                  "bg-blue-50 dark:bg-blue-950 hover:bg-blue-100 dark:hover:bg-blue-900 transition-colors"
                )}
              >
                <div className="flex items-center gap-3 flex-1 text-left">
                  <span className="inline-block w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-semibold text-center">
                    {queryIndex + 1}
                  </span>
                  <div>
                    <p className="font-semibold text-sm">{demoQuery.title}</p>
                    <p className="text-xs text-muted-foreground mt-1">{demoQuery.query}</p>
                  </div>
                </div>

                {isExpanded ? (
                  <ChevronUp className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                )}
              </button>

              {/* Responses - expanded */}
              {isExpanded && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-muted/30">
                  {/* With Context */}
                  <div className="space-y-3">
                    <div>
                      <h3 className="text-sm font-semibold text-green-700 dark:text-green-400 mb-2">
                        ✓ CON CONTEXTO
                      </h3>
                      <p className="text-xs text-muted-foreground mb-3">
                        Personalizado para tu empresa
                      </p>
                    </div>

                    <div className="bg-white dark:bg-slate-950 rounded-lg p-3 border border-green-200 dark:border-green-800 min-h-[200px]">
                      <p className="text-xs leading-relaxed whitespace-pre-wrap text-foreground">
                        {demoQuery.withContext}
                      </p>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyToClipboard(demoQuery.withContext, `with-${queryIndex}`)}
                      className="w-full"
                    >
                      {copiedIndex === `with-${queryIndex}` ? (
                        <>
                          <Check className="w-4 h-4 mr-2" />
                          Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4 mr-2" />
                          Copiar respuesta
                        </>
                      )}
                    </Button>
                  </div>

                  {/* Without Context */}
                  <div className="space-y-3">
                    <div>
                      <h3 className="text-sm font-semibold text-gray-600 dark:text-gray-400 mb-2">
                        ✗ SIN CONTEXTO
                      </h3>
                      <p className="text-xs text-muted-foreground mb-3">
                        Respuesta genérica
                      </p>
                    </div>

                    <div className="bg-white dark:bg-slate-950 rounded-lg p-3 border border-gray-200 dark:border-gray-800 min-h-[200px]">
                      <p className="text-xs leading-relaxed whitespace-pre-wrap text-foreground">
                        {demoQuery.withoutContext}
                      </p>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyToClipboard(demoQuery.withoutContext, `without-${queryIndex}`)}
                      className="w-full"
                    >
                      {copiedIndex === `without-${queryIndex}` ? (
                        <>
                          <Check className="w-4 h-4 mr-2" />
                          Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4 mr-2" />
                          Copiar respuesta
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="bg-blue-50 dark:bg-blue-950 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
        <p className="text-sm text-blue-900 dark:text-blue-100">
          💡 <strong>Tip:</strong> Las respuestas con contexto son más relevantes porque el Asistente IA entiende tu industria, tamaño, modelo de negocio y objetivos específicos.
        </p>
      </div>
    </div>
  );
}
