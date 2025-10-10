import React from 'react';
import { render, screen } from '@testing-library/react';
import DocumentsPage from './page';

// Mock the components
jest.mock('@/components/documents/DocumentUpload', () => ({
  DocumentUpload: () => <div data-testid="document-upload">Document Upload Component</div>,
}));

jest.mock('@/components/documents/DocumentList', () => ({
  DocumentList: () => <div data-testid="document-list">Document List Component</div>,
}));

describe('DocumentsPage', () => {
  it('renders page correctly', () => {
    render(<DocumentsPage />);

    // Check main heading
    expect(screen.getByRole('heading', { name: 'Documents', level: 1 })).toBeInTheDocument();

    // Check page description
    expect(screen.getByText('Upload business documents for AI analysis and strategic recommendations')).toBeInTheDocument();

    // Check section heading
    expect(screen.getByRole('heading', { name: 'Uploaded Documents', level: 2 })).toBeInTheDocument();

    // Check components are rendered
    expect(screen.getByTestId('document-upload')).toBeInTheDocument();
    expect(screen.getByTestId('document-list')).toBeInTheDocument();
  });

  it('applies proper layout structure', () => {
    render(<DocumentsPage />);

    // Check that main container has correct classes
    const container = screen.getByText('Documents').closest('.container');
    expect(container).toHaveClass('mx-auto', 'px-4', 'py-8');
  });

  it('renders in correct order', () => {
    render(<DocumentsPage />);

    const pageContent = screen.getByRole('heading', { name: 'Documents', level: 1 }).parentElement;

    // Get all child elements
    const children = Array.from(pageContent?.children || []);

    // Should have main header section, upload component, and documents section
    expect(children.length).toBeGreaterThanOrEqual(2);

    // Check that header comes before other content
    const headerIndex = children.findIndex(child =>
      child.textContent?.includes('Documents') && child.tagName === 'H1'
    );
    const uploadIndex = children.findIndex(child =>
      child.querySelector('[data-testid="document-upload"]')
    );

    expect(headerIndex).toBeLessThan(uploadIndex);
  });
});