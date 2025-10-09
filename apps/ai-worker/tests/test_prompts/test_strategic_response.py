"""
Unit tests for StrategicResponsePrompt class.

Tests cover template rendering, language switching, context formatting,
and error handling for invalid inputs.
"""

import pytest
from app.prompts.strategic_response import StrategicResponsePrompt


@pytest.fixture
def sample_context():
    """Sample retrieved chunks for testing."""
    return """
Documento: informe_financiero_Q3.pdf
Relevancia: 0.92
Contenido:
Los ingresos totales en Q3 fueron $2.5M, un aumento del 15% respecto al trimestre anterior.

---

Documento: estrategia_expansion.docx
Relevancia: 0.87
Contenido:
La expansión a nuevos mercados requiere inversión inicial de $500K con ROI estimado en 18 meses.

---

Documento: analisis_competencia.xlsx
Relevancia: 0.78
Contenido:
El mercado objetivo tiene un crecimiento anual del 12% con 3 competidores principales.
    """.strip()

@pytest.fixture
def sample_query_es():
    """Sample Spanish query for testing."""
    return "¿Cuál es la mejor estrategia para aumentar los ingresos en el próximo trimestre?"

@pytest.fixture
def sample_query_en():
    """Sample English query for testing."""
    return "What is the best strategy to increase revenue in the next quarter?"

@pytest.fixture
def sample_chunks():
    """Sample chunks in dictionary format for context formatting testing."""
    return [
        {
            "chunk_id": "chunk_1",
            "document_id": "doc_1",
            "document_name": "financial_report_Q3.pdf",
            "content": "Total revenue in Q3 was $2.5M, a 15% increase from previous quarter.",
            "similarity_score": 0.92,
            "metadata": {"page": 1}
        },
        {
            "chunk_id": "chunk_2",
            "document_id": "doc_2",
            "document_name": "expansion_strategy.docx",
            "content": "Expansion to new markets requires $500K initial investment with estimated ROI in 18 months.",
            "similarity_score": 0.87,
            "metadata": {"page": 3}
        }
    ]

@pytest.fixture
def prompt_template():
    """Create StrategicResponsePrompt instance for testing."""
    return StrategicResponsePrompt()


class TestStrategicResponsePrompt:
    """Test suite for StrategicResponsePrompt class."""

    def test_render_spanish_prompt(self, prompt_template, sample_context, sample_query_es):
        """Test Spanish prompt rendering."""
        result = prompt_template.render(
            context=sample_context,
            query=sample_query_es,
            language='es'
        )

        # Verify basic structure
        assert 'messages' in result
        assert len(result['messages']) == 2

        # Verify system message
        system_msg = result['messages'][0]
        assert system_msg['role'] == 'system'
        assert 'asesor ejecutivo experto' in system_msg['content']
        assert '## Opciones' in system_msg['content']
        assert '## Recomendación' in system_msg['content']
        assert '## Plan de Acción' in system_msg['content']

        # Verify context is included
        assert sample_context in system_msg['content']

        # Verify user message
        user_msg = result['messages'][1]
        assert user_msg['role'] == 'user'
        assert user_msg['content'] == sample_query_es

    def test_render_english_prompt(self, prompt_template, sample_context, sample_query_en):
        """Test English prompt rendering."""
        result = prompt_template.render(
            context=sample_context,
            query=sample_query_en,
            language='en'
        )

        # Verify basic structure
        assert 'messages' in result
        assert len(result['messages']) == 2

        # Verify system message
        system_msg = result['messages'][0]
        assert system_msg['role'] == 'system'
        assert 'expert executive advisor' in system_msg['content']
        assert '## Options' in system_msg['content']
        assert '## Recommendation' in system_msg['content']
        assert '## Action Plan' in system_msg['content']

        # Verify context is included
        assert sample_context in system_msg['content']

        # Verify user message
        user_msg = result['messages'][1]
        assert user_msg['role'] == 'user'
        assert user_msg['content'] == sample_query_en

    def test_render_includes_context(self, prompt_template, sample_context, sample_query_es):
        """Test that context is properly included in system message."""
        result = prompt_template.render(
            context=sample_context,
            query=sample_query_es,
            language='es'
        )

        system_msg = result['messages'][0]
        assert sample_context in system_msg['content']
        assert 'Contexto proporcionado:' in system_msg['content']

    def test_render_output_format(self, prompt_template, sample_context, sample_query_es):
        """Test that output format matches OpenAI API expectations."""
        result = prompt_template.render(
            context=sample_context,
            query=sample_query_es,
            language='es'
        )

        # Verify messages list structure
        assert isinstance(result, dict)
        assert 'messages' in result
        assert isinstance(result['messages'], list)

        # Verify each message has required keys
        for msg in result['messages']:
            assert isinstance(msg, dict)
            assert 'role' in msg
            assert 'content' in msg
            assert msg['role'] in ['system', 'user']
            assert isinstance(msg['content'], str)

    def test_render_invalid_language(self, prompt_template, sample_context, sample_query_es):
        """Test that invalid language code raises ValueError."""
        with pytest.raises(ValueError, match="Language must be 'es' or 'en'"):
            prompt_template.render(
                context=sample_context,
                query=sample_query_es,
                language='fr'
            )

    def test_render_empty_context(self, prompt_template, sample_query_es):
        """Test that empty context raises ValueError."""
        with pytest.raises(ValueError, match="Context cannot be empty"):
            prompt_template.render(
                context='',
                query=sample_query_es,
                language='es'
            )

    def test_render_empty_query(self, prompt_template, sample_context):
        """Test that empty query raises ValueError."""
        with pytest.raises(ValueError, match="Query cannot be empty"):
            prompt_template.render(
                context=sample_context,
                query='',
                language='es'
            )

    def test_render_whitespace_only_inputs(self, prompt_template, sample_context, sample_query_es):
        """Test that whitespace-only inputs raise ValueError."""
        with pytest.raises(ValueError, match="Context cannot be empty"):
            prompt_template.render(
                context='   \n\t  ',
                query=sample_query_es,
                language='es'
            )

        with pytest.raises(ValueError, match="Query cannot be empty"):
            prompt_template.render(
                context=sample_context,
                query='   \n\t  ',
                language='es'
            )

    def test_format_context(self, prompt_template, sample_chunks):
        """Test context formatting from chunks (Spanish default)."""
        result = prompt_template.format_context(sample_chunks)

        # Verify document names are included
        assert 'financial_report_Q3.pdf' in result
        assert 'expansion_strategy.docx' in result

        # Verify relevance scores are included
        assert '0.92' in result
        assert '0.87' in result

        # Verify content is included
        assert 'Total revenue in Q3 was $2.5M' in result
        assert 'Expansion to new markets requires' in result

        # Verify separators are present
        assert '---' in result

        # Verify structure (Spanish labels by default)
        lines = result.split('\n')
        assert any('Documento:' in line for line in lines)
        assert any('Relevancia:' in line for line in lines)
        assert any('Contenido:' in line for line in lines)

    def test_format_context_empty_list(self, prompt_template):
        """Test context formatting with empty chunks list."""
        result = prompt_template.format_context([])
        assert result == "No se proporcionaron documentos."

    def test_format_context_english(self, prompt_template, sample_chunks):
        """Test context formatting with English language."""
        result = prompt_template.format_context(sample_chunks, language='en')

        # Verify English labels are used
        lines = result.split('\n')
        assert any('Document:' in line for line in lines)
        assert any('Relevance:' in line for line in lines)
        assert any('Content:' in line for line in lines)

        # Verify document names are still included
        assert 'financial_report_Q3.pdf' in result
        assert 'expansion_strategy.docx' in result

    def test_format_context_empty_list_english(self, prompt_template):
        """Test context formatting with empty chunks list in English."""
        result = prompt_template.format_context([], language='en')
        assert result == "No documents provided."

    def test_format_context_missing_fields(self, prompt_template):
        """Test context formatting with missing fields in chunks."""
        chunks_with_missing_fields = [
            {
                "chunk_id": "chunk_1",
                "content": "Some content",
                # Missing document_name and similarity_score
            },
            {
                "document_id": "doc_2",
                "document_name": "document.pdf",
                # Missing other fields
            }
        ]

        result = prompt_template.format_context(chunks_with_missing_fields)

        # Should handle missing fields gracefully
        assert 'Unknown Document' in result
        assert '0.00' in result  # Default similarity score
        assert 'Some content' in result

    def test_spanish_example_included(self, prompt_template, sample_context, sample_query_es):
        """Test that Spanish example is included in system message."""
        result = prompt_template.render(
            context=sample_context,
            query=sample_query_es,
            language='es'
        )

        system_msg = result['messages'][0]
        assert 'Ejemplo de formato de salida:' in system_msg['content']
        assert '## Opciones' in system_msg['content']
        assert 'Opción A:' in system_msg['content']
        assert 'Recomiendo la Opción A' in system_msg['content']

    def test_english_example_included(self, prompt_template, sample_context, sample_query_en):
        """Test that English example is included in system message."""
        result = prompt_template.render(
            context=sample_context,
            query=sample_query_en,
            language='en'
        )

        system_msg = result['messages'][0]
        assert 'Example output format:' in system_msg['content']
        assert '## Options' in system_msg['content']
        assert 'Option A:' in system_msg['content']
        assert 'I recommend Option A' in system_msg['content']

    def test_citation_guidelines_included(self, prompt_template, sample_context, sample_query_es):
        """Test that citation guidelines are included in system message."""
        result = prompt_template.render(
            context=sample_context,
            query=sample_query_es,
            language='es'
        )

        system_msg = result['messages'][0]
        assert '[Documento: nombre_del_archivo.pdf]' in system_msg['content']
        assert 'citas en línea' in system_msg['content']

    def test_grounding_instructions_included(self, prompt_template, sample_context, sample_query_en):
        """Test that grounding instructions are included."""
        result = prompt_template.render(
            context=sample_context,
            query=sample_query_en,
            language='en'
        )

        system_msg = result['messages'][0]
        assert 'Ground ALL claims in the provided documents' in system_msg['content']
        assert '[Document: filename.pdf]' in system_msg['content']
        assert 'No information found' in system_msg['content']