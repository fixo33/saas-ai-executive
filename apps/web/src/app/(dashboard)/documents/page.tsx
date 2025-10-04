import type { Metadata } from 'next';
import { DocumentUpload } from '@/components/documents/DocumentUpload';

export const metadata: Metadata = {
  title: 'Documents - Asistente Ejecutivo IA',
};

// No static generation for authenticated routes
export const dynamic = 'force-dynamic';

export default function DocumentsPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Documents</h1>
        <p className="mt-2 text-gray-600">
          Upload business documents for AI analysis and strategic recommendations
        </p>
      </div>

      <DocumentUpload />
    </div>
  );
}
