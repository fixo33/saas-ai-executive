'use client';

import { DocumentUpload } from '@/components/documents/DocumentUpload';
import { DocumentList } from '@/components/documents/DocumentList';

export default function DocumentsPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Documents</h1>
        <p className="mt-2 text-gray-600">
          Upload business documents for AI analysis and strategic recommendations
        </p>
      </div>

      <div className="space-y-8">
        <DocumentUpload />

        <div>
          <h2 className="text-2xl font-semibold text-gray-900 mb-4">
            Uploaded Documents
          </h2>
          <DocumentList />
        </div>
      </div>
    </div>
  );
}
