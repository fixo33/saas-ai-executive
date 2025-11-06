import { render, screen, fireEvent } from '@testing-library/react';
import { ContextAppliedIndicator } from './context-applied-indicator';
import { CompanyContext } from '@/types/company-context';

const mockContext: CompanyContext = {
  description: 'A software company',
  industry: 'Software/SaaS',
  companySize: '11-50',
  mainProducts: ['Product 1'],
  targetCustomers: 'Small businesses',
  businessModel: 'Subscription',
  confidentialityLevel: 'Internal',
};

describe('ContextAppliedIndicator', () => {
  it('renders when context exists and not dismissed', () => {
    render(
      <ContextAppliedIndicator context={mockContext} dismissed={false} />
    );

    const alert = screen.getByRole('alert');
    expect(alert).toBeInTheDocument();
    expect(screen.getByText(/Contexto aplicado:/)).toBeInTheDocument();
    expect(screen.getByText('Software/SaaS')).toBeInTheDocument();
  });

  it('does not render when context is undefined', () => {
    const { container } = render(
      <ContextAppliedIndicator context={undefined} dismissed={false} />
    );

    expect(container.firstChild).toBeNull();
  });

  it('does not render when dismissed is true', () => {
    const { container } = render(
      <ContextAppliedIndicator context={mockContext} dismissed={true} />
    );

    expect(container.firstChild).toBeNull();
  });

  it('calls onDismiss when close button is clicked', () => {
    const onDismiss = jest.fn();
    render(
      <ContextAppliedIndicator
        context={mockContext}
        dismissed={false}
        onDismiss={onDismiss}
      />
    );

    const closeButton = screen.getByLabelText('Cerrar indicador de contexto');
    fireEvent.click(closeButton);

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('has proper accessibility attributes', () => {
    render(
      <ContextAppliedIndicator context={mockContext} dismissed={false} />
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveAttribute('aria-label', 'Contexto aplicado');

    const closeButton = screen.getByLabelText('Cerrar indicador de contexto');
    expect(closeButton).toBeInTheDocument();
  });

  it('displays the correct industry name', () => {
    const contextWithDifferentIndustry = {
      ...mockContext,
      industry: 'Fintech',
    };

    render(
      <ContextAppliedIndicator
        context={contextWithDifferentIndustry}
        dismissed={false}
      />
    );

    expect(screen.getByText('Fintech')).toBeInTheDocument();
  });
});
