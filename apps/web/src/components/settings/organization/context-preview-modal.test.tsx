import { render, screen, fireEvent } from '@testing-library/react';
import { ContextPreviewModal } from './context-preview-modal';
import { CompanyContext } from '@/types/company-context';

const mockContext: CompanyContext = {
  description: 'A software company specializing in B2B solutions',
  industry: 'Software/SaaS',
  companySize: '51-200',
  mainProducts: ['Product A', 'Product B'],
  targetCustomers: 'Mid-market enterprises',
  businessModel: 'Subscription',
  strategicGoals: ['Expand to Asia', 'Double revenue'],
  culturalValues: ['Innovation', 'Transparency'],
  technicalConstraints: 'Must integrate with legacy systems',
  preferredTone: 'Professional',
  confidentialityLevel: 'Confidential',
  updatedAt: '2024-10-05T15:45:00Z',
};

describe('ContextPreviewModal', () => {
  it('renders when open is true', () => {
    render(
      <ContextPreviewModal
        open={true}
        onOpenChange={jest.fn()}
        context={mockContext}
      />
    );

    expect(screen.getByText('Vista previa de contexto')).toBeInTheDocument();
    expect(screen.getByText('Revisa cómo está configurado tu contexto empresarial')).toBeInTheDocument();
  });

  it('does not render when open is false', () => {
    const { container } = render(
      <ContextPreviewModal
        open={false}
        onOpenChange={jest.fn()}
        context={mockContext}
      />
    );

    // The dialog should not be visible when open is false
    const dialog = container.querySelector('[role="dialog"]');
    if (dialog) {
      expect(dialog).not.toBeVisible();
    }
  });

  it('displays all context fields correctly', () => {
    render(
      <ContextPreviewModal
        open={true}
        onOpenChange={jest.fn()}
        context={mockContext}
      />
    );

    expect(screen.getByText('A software company specializing in B2B solutions')).toBeInTheDocument();
    expect(screen.getByText('Software/SaaS')).toBeInTheDocument();
    expect(screen.getByText('51-200')).toBeInTheDocument();
    expect(screen.getByText('Product A')).toBeInTheDocument();
    expect(screen.getByText('Product B')).toBeInTheDocument();
    expect(screen.getByText('Mid-market enterprises')).toBeInTheDocument();
    expect(screen.getByText('Subscription')).toBeInTheDocument();
  });

  it('displays token estimate', () => {
    render(
      <ContextPreviewModal
        open={true}
        onOpenChange={jest.fn()}
        context={mockContext}
      />
    );

    expect(screen.getByText(/Este contexto añadirá aproximadamente/)).toBeInTheDocument();
    expect(screen.getByText(/tokens a cada respuesta/)).toBeInTheDocument();
  });

  it('calls onOpenChange when close button is clicked', () => {
    const onOpenChange = jest.fn();
    render(
      <ContextPreviewModal
        open={true}
        onOpenChange={onOpenChange}
        context={mockContext}
      />
    );

    const closeButton = screen.getByText('Cerrar');
    fireEvent.click(closeButton);

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('handles partial context data gracefully', () => {
    const partialContext: CompanyContext = {
      description: 'A small startup',
      industry: 'FinTech',
      companySize: '1-10',
      mainProducts: [],
      targetCustomers: '',
      businessModel: '',
      confidentialityLevel: 'Public',
    };

    render(
      <ContextPreviewModal
        open={true}
        onOpenChange={jest.fn()}
        context={partialContext}
      />
    );

    expect(screen.getByText('A small startup')).toBeInTheDocument();
    expect(screen.getByText('FinTech')).toBeInTheDocument();
    expect(screen.getByText('1-10')).toBeInTheDocument();
  });

  it('displays updated timestamp when available', () => {
    render(
      <ContextPreviewModal
        open={true}
        onOpenChange={jest.fn()}
        context={mockContext}
      />
    );

    expect(screen.getByText(/Última actualización:/)).toBeInTheDocument();
  });
});
