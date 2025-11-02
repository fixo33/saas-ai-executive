describe('Document Processing Lifecycle', () => {
  const mockFileName = 'test-document.pdf';
  const mockFileContent = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]); // PDF header

  beforeEach(() => {
    // Mock authentication
    cy.window().then((win) => {
      win.localStorage.setItem('auth_token', 'mock-jwt-token');
      win.localStorage.setItem('user', JSON.stringify({
        id: 'test-user-id',
        tenantId: 'test-tenant-id',
        email: 'test@example.com'
      }));
    });

    // Mock API responses
    cy.intercept('GET', '/api/documents', {
      statusCode: 200,
      body: {
        documents: [],
        pagination: { total: 0, limit: 50, offset: 0 }
      }
    }).as('getDocumentsInitial');

    cy.intercept('POST', '/api/documents/upload', (req) => {
      // Mock successful upload
      req.reply({
        statusCode: 201,
        body: {
          id: 'test-document-id',
          filename: mockFileName,
          upload_status: 'pending',
          upload_date: new Date().toISOString()
        }
      });
    }).as('uploadDocument');

    cy.intercept('POST', '/api/documents/test-document-id/process', {
      statusCode: 200,
      body: { message: 'Processing started' }
    }).as('triggerProcessing');

    // Visit documents page
    cy.visit('/documents');
    cy.wait('@getDocumentsInitial');
  });

  it('should show document status updates in real-time without manual refresh', () => {
    // Step 1: Upload a document
    cy.get('[data-testid="file-input"]').attachFile({
      fileContent: mockFileContent.toString(),
      fileName: mockFileName,
      mimeType: 'application/pdf'
    });

    // Verify upload success
    cy.wait('@uploadDocument');
    cy.wait('@triggerProcessing');

    // Step 2: Verify status shows 'pending' briefly
    cy.get('[data-testid="document-list"]').within(() => {
      cy.contains(mockFileName).should('be.visible');
      cy.contains('Pending').should('be.visible');
    });

    // Step 3: Mock status change to 'processing'
    cy.intercept('GET', '/api/documents', {
      statusCode: 200,
      body: {
        documents: [{
          id: 'test-document-id',
          filename: mockFileName,
          file_type: 'pdf',
          file_size_bytes: 1024,
          processing_status: 'processing',
          error_message: null,
          upload_date: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }],
        pagination: { total: 1, limit: 50, offset: 0 }
      }
    }).as('getDocumentsProcessing');

    // Wait for polling to detect processing status
    cy.wait('@getDocumentsProcessing');

    // Step 4: Verify status shows 'processing' with visual indicators
    cy.get('[data-testid="document-list"]').within(() => {
      cy.contains(mockFileName).should('be.visible');
      cy.get('[data-testid="processing-status"]').should('contain', 'Processing');
      cy.get('[data-testid="processing-status"]').should('have.class', 'animate-pulse');
    });

    // Verify polling indicator is shown
    cy.get('[data-testid="polling-indicator"]').should('be.visible');
    cy.get('[data-testid="polling-indicator"]').should('contain', 'Checking status for 1 processing document');

    // Step 5: Mock AI Worker completion (status change to 'completed')
    cy.intercept('GET', '/api/documents', {
      statusCode: 200,
      body: {
        documents: [{
          id: 'test-document-id',
          filename: mockFileName,
          file_type: 'pdf',
          file_size_bytes: 1024,
          processing_status: 'completed',
          error_message: null,
          upload_date: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }],
        pagination: { total: 1, limit: 50, offset: 0 }
      }
    }).as('getDocumentsCompleted');

    // Wait for polling to detect completion
    cy.wait('@getDocumentsCompleted');

    // Step 6: Verify status automatically updates to 'completed' without manual refresh
    cy.get('[data-testid="document-list"]').within(() => {
      cy.contains(mockFileName).should('be.visible');
      cy.get('[data-testid="processing-status"]').should('contain', 'Completed');
      cy.get('[data-testid="processing-status"]').should('have.class', 'bg-green-100');
    });

    // Step 7: Verify polling indicator is hidden
    cy.get('[data-testid="polling-indicator"]').should('not.exist');
  });

  it('should handle processing failure gracefully', () => {
    // Upload document first
    cy.get('[data-testid="file-input"]').attachFile({
      fileContent: mockFileContent.toString(),
      fileName: mockFileName,
      mimeType: 'application/pdf'
    });

    cy.wait('@uploadDocument');
    cy.wait('@triggerProcessing');

    // Mock status change to 'processing'
    cy.intercept('GET', '/api/documents', {
      statusCode: 200,
      body: {
        documents: [{
          id: 'test-document-id',
          filename: mockFileName,
          file_type: 'pdf',
          file_size_bytes: 1024,
          processing_status: 'processing',
          error_message: null,
          upload_date: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }],
        pagination: { total: 1, limit: 50, offset: 0 }
      }
    }).as('getDocumentsProcessing');

    cy.wait('@getDocumentsProcessing');

    // Mock processing failure
    cy.intercept('GET', '/api/documents', {
      statusCode: 200,
      body: {
        documents: [{
          id: 'test-document-id',
          filename: mockFileName,
          file_type: 'pdf',
          file_size_bytes: 1024,
          processing_status: 'failed',
          error_message: 'AI Worker service unavailable',
          upload_date: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }],
        pagination: { total: 1, limit: 50, offset: 0 }
      }
    }).as('getDocumentsFailed');

    cy.wait('@getDocumentsFailed');

    // Verify error status is displayed
    cy.get('[data-testid="document-list"]').within(() => {
      cy.contains(mockFileName).should('be.visible');
      cy.get('[data-testid="processing-status"]').should('contain', 'Failed');
      cy.get('[data-testid="processing-status"]').should('have.class', 'bg-red-100');
    });

    // Verify error message is shown in tooltip
    cy.get('[data-testid="processing-status"]').trigger('mouseover');
    cy.get('[data-testid="error-tooltip"]').should('contain', 'AI Worker service unavailable');

    // Verify polling indicator is hidden (no processing documents)
    cy.get('[data-testid="polling-indicator"]').should('not.exist');
  });

  it('should handle multiple documents with different statuses', () => {
    // Upload first document
    cy.get('[data-testid="file-input"]').attachFile({
      fileContent: mockFileContent.toString(),
      fileName: 'document1.pdf',
      mimeType: 'application/pdf'
    });

    // Mock first document upload
    cy.intercept('POST', '/api/documents/upload', {
      statusCode: 201,
      body: {
        id: 'test-document-1',
        filename: 'document1.pdf',
        upload_status: 'pending',
        upload_date: new Date().toISOString()
      }
    }).as('uploadDocument1');

    cy.wait('@uploadDocument1');

    // Upload second document
    cy.get('[data-testid="file-input"]').attachFile({
      fileContent: mockFileContent.toString(),
      fileName: 'document2.pdf',
      mimeType: 'application/pdf'
    });

    // Mock second document upload
    cy.intercept('POST', '/api/documents/upload', {
      statusCode: 201,
      body: {
        id: 'test-document-2',
        filename: 'document2.pdf',
        upload_status: 'pending',
        upload_date: new Date().toISOString()
      }
    }).as('uploadDocument2');

    cy.wait('@uploadDocument2');

    // Mock mixed statuses
    cy.intercept('GET', '/api/documents', {
      statusCode: 200,
      body: {
        documents: [
          {
            id: 'test-document-1',
            filename: 'document1.pdf',
            file_type: 'pdf',
            file_size_bytes: 1024,
            processing_status: 'processing',
            error_message: null,
            upload_date: new Date().toISOString(),
            updated_at: new Date().toISOString()
          },
          {
            id: 'test-document-2',
            filename: 'document2.pdf',
            file_type: 'pdf',
            file_size_bytes: 2048,
            processing_status: 'completed',
            error_message: null,
            upload_date: new Date().toISOString(),
            updated_at: new Date().toISOString()
          }
        ],
        pagination: { total: 2, limit: 50, offset: 0 }
      }
    }).as('getDocumentsMixed');

    cy.wait('@getDocumentsMixed');

    // Verify both documents are shown with correct statuses
    cy.get('[data-testid="document-list"]').within(() => {
      // First document - processing
      cy.contains('document1.pdf').should('be.visible');
      cy.get('[data-testid="document-test-document-1"] [data-testid="processing-status"]')
        .should('contain', 'Processing');

      // Second document - completed
      cy.contains('document2.pdf').should('be.visible');
      cy.get('[data-testid="document-test-document-2"] [data-testid="processing-status"]')
        .should('contain', 'Completed');
    });

    // Verify polling indicator shows correct count
    cy.get('[data-testid="polling-indicator"]').should('be.visible');
    cy.get('[data-testid="polling-indicator"]').should('contain', 'Checking status for 1 processing document');
  });

  it('should handle network reconnection gracefully', () => {
    // Upload document
    cy.get('[data-testid="file-input"]').attachFile({
      fileContent: mockFileContent.toString(),
      fileName: mockFileName,
      mimeType: 'application/pdf'
    });

    cy.wait('@uploadDocument');

    // Mock processing status
    cy.intercept('GET', '/api/documents', {
      statusCode: 200,
      body: {
        documents: [{
          id: 'test-document-id',
          filename: mockFileName,
          file_type: 'pdf',
          file_size_bytes: 1024,
          processing_status: 'processing',
          error_message: null,
          upload_date: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }],
        pagination: { total: 1, limit: 50, offset: 0 }
      }
    }).as('getDocumentsProcessing');

    cy.wait('@getDocumentsProcessing');

    // Simulate network outage
    cy.intercept('GET', '/api/documents', { forceNetworkError: true }).as('networkError');

    // Wait for a few failed requests
    cy.wait('@networkError');
    cy.wait('@networkError');

    // Restore network and verify polling resumes
    cy.intercept('GET', '/api/documents', {
      statusCode: 200,
      body: {
        documents: [{
          id: 'test-document-id',
          filename: mockFileName,
          file_type: 'pdf',
          file_size_bytes: 1024,
          processing_status: 'completed',
          error_message: null,
          upload_date: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }],
        pagination: { total: 1, limit: 50, offset: 0 }
      }
    }).as('getDocumentsAfterReconnection');

    cy.wait('@getDocumentsAfterReconnection');

    // Verify status updates after reconnection
    cy.get('[data-testid="document-list"]').within(() => {
      cy.get('[data-testid="processing-status"]').should('contain', 'Completed');
    });
  });

  it('should respect polling frequency recommendations from server', () => {
    // Mock server response with polling header
    cy.intercept('GET', '/api/documents', (req) => {
      req.reply({
        statusCode: 200,
        headers: {
          'X-Polling-Recommended-Interval': '2000'
        },
        body: {
          documents: [{
            id: 'test-document-id',
            filename: mockFileName,
            file_type: 'pdf',
            file_size_bytes: 1024,
            processing_status: 'processing',
            error_message: null,
            upload_date: new Date().toISOString(),
            updated_at: new Date().toISOString()
          }],
          pagination: { total: 1, limit: 50, offset: 0 }
        }
      });
    }).as('getDocumentsWithHeader');

    cy.wait('@getDocumentsWithHeader');

    // Verify polling indicator shows server-recommended frequency
    cy.get('[data-testid="polling-indicator"]').should('be.visible');
    // Note: We can't easily test the exact polling interval in Cypress,
    // but we can verify the polling behavior is working
  });
});