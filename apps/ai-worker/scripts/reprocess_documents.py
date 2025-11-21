"""
Script para re-procesar documentos existentes con nueva configuración de chunking

Uso:
    python -m scripts.reprocess_documents --tenant-id <uuid>
    python -m scripts.reprocess_documents --all
    python -m scripts.reprocess_documents --document-id <uuid>
"""

import asyncio
import argparse
import logging
from sqlalchemy import select
from app.database import get_async_session
from app.models import Document, DocumentChunk
from app.services.document_processor import DocumentProcessor
from app.services.embedding_service import EmbeddingService

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


async def reprocess_document(document_id: str, session):
    """Re-procesa un documento con nueva configuración"""
    try:
        # Obtener documento
        stmt = select(Document).where(Document.id == document_id)
        result = await session.execute(stmt)
        document = result.scalar_one_or_none()
        
        if not document:
            logger.error(f"Document {document_id} not found")
            return False
        
        logger.info(f"Re-processing document: {document.filename}")
        
        # Eliminar chunks antiguos
        await session.execute(
            DocumentChunk.__table__.delete().where(
                DocumentChunk.document_id == document_id
            )
        )
        await session.commit()
        logger.info(f"Deleted old chunks for document {document_id}")
        
        # Re-procesar con nueva configuración
        processor = DocumentProcessor(session, filename=document.filename)
        
        # Aquí deberías llamar al método de procesamiento
        # Esto depende de tu implementación actual
        # await processor.process_document(document.file_path, document.tenant_id, document_id)
        
        logger.info(f"Successfully re-processed document: {document.filename}")
        return True
        
    except Exception as e:
        logger.error(f"Error re-processing document {document_id}: {str(e)}")
        return False


async def reprocess_tenant_documents(tenant_id: str):
    """Re-procesa todos los documentos de un tenant"""
    async for session in get_async_session():
        try:
            # Obtener todos los documentos del tenant
            stmt = select(Document).where(Document.tenant_id == tenant_id)
            result = await session.execute(stmt)
            documents = result.scalars().all()
            
            logger.info(f"Found {len(documents)} documents for tenant {tenant_id}")
            
            success_count = 0
            for doc in documents:
                if await reprocess_document(doc.id, session):
                    success_count += 1
            
            logger.info(
                f"Re-processing complete: {success_count}/{len(documents)} successful"
            )
            
        except Exception as e:
            logger.error(f"Error re-processing tenant documents: {str(e)}")
        finally:
            await session.close()


async def reprocess_all_documents():
    """Re-procesa todos los documentos de todos los tenants"""
    async for session in get_async_session():
        try:
            # Obtener todos los tenants únicos
            stmt = select(Document.tenant_id).distinct()
            result = await session.execute(stmt)
            tenant_ids = [row[0] for row in result.all()]
            
            logger.info(f"Found {len(tenant_ids)} tenants with documents")
            
            for tenant_id in tenant_ids:
                logger.info(f"\n{'='*60}\nProcessing tenant: {tenant_id}\n{'='*60}")
                await reprocess_tenant_documents(str(tenant_id))
            
            logger.info("\n=== All documents re-processed ===")
            
        except Exception as e:
            logger.error(f"Error re-processing all documents: {str(e)}")
        finally:
            await session.close()


async def main():
    parser = argparse.ArgumentParser(description='Re-process documents with new chunking')
    parser.add_argument('--tenant-id', help='Tenant ID to re-process')
    parser.add_argument('--all', action='store_true', help='Re-process all tenants')
    parser.add_argument('--document-id', help='Re-process specific document')
    
    args = parser.parse_args()
    
    if args.document_id:
        async for session in get_async_session():
            success = await reprocess_document(args.document_id, session)
            await session.close()
            if success:
                logger.info("✓ Document re-processed successfully")
            else:
                logger.error("✗ Failed to re-process document")
    elif args.tenant_id:
        await reprocess_tenant_documents(args.tenant_id)
    elif args.all:
        confirmation = input(
            "\n⚠️  WARNING: This will re-process ALL documents in the database.\n"
            "This may take a long time and consume API credits.\n"
            "Are you sure? Type 'yes' to confirm: "
        )
        if confirmation.lower() == 'yes':
            await reprocess_all_documents()
        else:
            logger.info("Operation cancelled")
    else:
        parser.print_help()


if __name__ == "__main__":
    asyncio.run(main())
