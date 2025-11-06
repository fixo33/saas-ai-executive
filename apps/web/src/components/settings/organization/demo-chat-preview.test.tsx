import { render, screen, fireEvent } from '@testing-library/react';
import { DemoChatPreview } from './demo-chat-preview';
import { CompanyContext } from '@/types/company-context';

// Mock toast
jest.mock('@/lib/hooks/use-toast', () => ({
  useToast: () => ({
    toast: jest.fn(),
  }),
}));

// Mock clipboard API
Object.assign(navigator, {
  clipboard: {
    writeText: jest.fn(),
  },
});

const mockContext: CompanyContext = {
  description: 'A growing SaaS company',
  industry: 'Software/SaaS',
  companySize: '11-50',
  mainProducts: ['Product A', 'Product B'],
  targetCustomers: 'Small to mid-market enterprises',
  businessModel: 'Subscription',
  strategicGoals: ['Expand internationally', 'Improve product efficiency'],
  culturalValues: ['Innovation', 'Transparency'],
  technicalConstraints: 'Must support legacy API integrations',
  preferredTone: 'Professional',
  confidentialityLevel: 'Internal',
};

describe('DemoChatPreview', () => {
  it('renders the component with title', () => {
    render(<DemoChatPreview context={mockContext} />);

    expect(screen.getByText('Ver cómo tu contexto afecta las respuestas')).toBeInTheDocument();
  });

  it('displays all three demo queries', () => {
    render(<DemoChatPreview context={mockContext} />);

    expect(screen.getByText('Pregunta Estratégica')).toBeInTheDocument();
    expect(screen.getByText('Pregunta de Producto')).toBeInTheDocument();
    expect(screen.getByText('Pregunta Técnica')).toBeInTheDocument();
  });

  it('expands first query by default', () => {
    render(<DemoChatPreview context={mockContext} />);

    expect(screen.getByText(/¿Cómo puedo mejorar la retención de clientes?/)).toBeVisible();
    expect(screen.getByText(/CON CONTEXTO/)).toBeVisible();
    expect(screen.getByText(/SIN CONTEXTO/)).toBeVisible();
  });

  it('toggles query expansion on header click', () => {
    render(<DemoChatPreview context={mockContext} />);

    const strategicButton = screen.getAllByRole('button')[1]; // Second query header
    fireEvent.click(strategicButton);

    // Check if it toggles (button text should change visibility)
    expect(screen.getByText(/¿Qué características debería priorizar?/)).toBeVisible();
  });

  it('shows context-aware response content', () => {
    render(<DemoChatPreview context={mockContext} />);

    // Check that context-specific information is included in responses
    expect(screen.getByText(/Software\/SaaS/)).toBeInTheDocument();
  });

  it('has copy buttons for each response', () => {
    render(<DemoChatPreview context={mockContext} />);

    const copyButtons = screen.getAllByText('Copiar respuesta');
    expect(copyButtons.length).toBeGreaterThan(0);
  });

  it('copies response to clipboard when copy button is clicked', async () => {
    render(<DemoChatPreview context={mockContext} />);

    const copyButtons = screen.getAllByText('Copiar respuesta');
    fireEvent.click(copyButtons[0]);

    expect(navigator.clipboard.writeText).toHaveBeenCalled();
  });

  it('shows "Copiado" confirmation after copy', async () => {
    jest.useFakeTimers();
    render(<DemoChatPreview context={mockContext} />);

    const copyButtons = screen.getAllByText('Copiar respuesta');
    fireEvent.click(copyButtons[0]);

    // Should show "Copiado" after clicking
    expect(screen.getByText('Copiado')).toBeInTheDocument();

    // Fast-forward time
    jest.advanceTimersByTime(2000);

    jest.useRealTimers();
  });

  it('displays helpful tip about context', () => {
    render(<DemoChatPreview context={mockContext} />);

    expect(screen.getByText(/Las respuestas con contexto son más relevantes/)).toBeInTheDocument();
  });

  it('integrates context data into responses', () => {
    const contextWithSpecificValues: CompanyContext = {
      ...mockContext,
      industry: 'Fintech',
      companySize: '51-200',
      businessModel: 'Freemium',
    };

    render(<DemoChatPreview context={contextWithSpecificValues} />);

    const responseText = screen.getByText(/Fintech/);
    expect(responseText).toBeInTheDocument();
  });

  it('displays CON CONTEXTO and SIN CONTEXTO headers', () => {
    render(<DemoChatPreview context={mockContext} />);

    expect(screen.getByText('✓ CON CONTEXTO')).toBeInTheDocument();
    expect(screen.getByText('✗ SIN CONTEXTO')).toBeInTheDocument();
  });

  it('shows responsive layout with proper grid', () => {
    const { container } = render(<DemoChatPreview context={mockContext} />);

    // Check for responsive grid container
    const gridContainer = container.querySelector('.grid-cols-1.md\\:grid-cols-2');
    expect(gridContainer).toBeInTheDocument();
  });

  it('displays numbered indicators for each query', () => {
    render(<DemoChatPreview context={mockContext} />);

    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
  });
});
