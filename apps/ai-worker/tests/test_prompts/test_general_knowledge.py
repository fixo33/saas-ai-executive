"""
Unit tests for GeneralKnowledgePrompt class

Tests the prompt template that generates general knowledge fallback responses.
"""

import pytest
from app.prompts.general_knowledge import GeneralKnowledgePrompt


class TestGeneralKnowledgePrompt:
    """Test suite for GeneralKnowledgePrompt"""

    def test_render_english_complete(self):
        """Test complete prompt rendering in English."""
        query = "What is machine learning?"

        messages = GeneralKnowledgePrompt.render(query=query, language="en")

        assert len(messages) == 2
        assert messages[0]['role'] == 'system'
        assert messages[1]['role'] == 'user'

        # Check system message content
        system_content = messages[0]['content']
        assert 'helpful AI assistant' in system_content
        assert 'document knowledge base does not contain relevant information' in system_content
        assert 'Be accurate' in system_content
        assert 'Be concise' in system_content
        assert 'Acknowledge uncertainty' in system_content
        assert 'Do NOT make up information' in system_content

        # Check user message content
        user_content = messages[1]['content']
        assert 'machine learning?' in user_content
        assert 'general knowledge' in user_content
        assert 'accurate, concise information' in user_content

    def test_render_spanish_complete(self):
        """Test complete prompt rendering in Spanish."""
        query = "¿Qué es el aprendizaje automático?"

        messages = GeneralKnowledgePrompt.render(query=query, language="es")

        assert len(messages) == 2
        assert messages[0]['role'] == 'system'
        assert messages[1]['role'] == 'user'

        # Check system message content in Spanish
        system_content = messages[0]['content']
        assert 'asistente de IA útil' in system_content
        assert 'base de conocimiento de documentos no contiene información relevante' in system_content
        assert 'Sé preciso' in system_content
        assert 'Sé conciso' in system_content
        assert 'Reconoce la incertidumbre' in system_content
        assert 'NO inventes información' in system_content

        # Check user message content in Spanish
        user_content = messages[1]['content']
        assert '¿Qué es el aprendizaje automático?' in user_content
        assert 'conocimiento general' in user_content
        assert 'información precisa y concisa' in user_content

    def test_render_case_insensitive_language(self):
        """Test that language parameter is case insensitive."""
        query = "Test query"

        # Test uppercase
        messages_en_upper = GeneralKnowledgePrompt.render(query=query, language="EN")
        assert len(messages_en_upper) == 2
        assert 'general knowledge' in messages_en_upper[0]['content'].lower()

        # Test mixed case
        messages_en_mixed = GeneralKnowledgePrompt.render(query=query, language="En")
        assert len(messages_en_mixed) == 2
        assert 'general knowledge' in messages_en_mixed[0]['content'].lower()

        # Test Spanish uppercase
        messages_es_upper = GeneralKnowledgePrompt.render(query=query, language="ES")
        assert len(messages_es_upper) == 2
        assert 'conocimiento general' in messages_es_upper[0]['content'].lower()

    def test_render_with_special_characters(self):
        """Test prompt rendering with special characters in query."""
        query = "What's the GDP of México? (Consider 2023 data)"

        messages = GeneralKnowledgePrompt.render(query=query, language="en")

        assert len(messages) == 2
        assert query in messages[1]['content']
        assert "What's the GDP" in messages[1]['content']
        assert "México" in messages[1]['content']
        assert "2023 data" in messages[1]['content']

    def test_render_with_long_query(self):
        """Test prompt rendering with a very long query."""
        query = "A" * 1000  # 1000 character query

        messages = GeneralKnowledgePrompt.render(query=query, language="en")

        assert len(messages) == 2
        assert query in messages[1]['content']
        assert len(messages[1]['content']) > 1000

    def test_get_fallback_disclaimer_case_insensitive(self):
        """Test disclaimer method with case insensitive language."""
        # Test English variations
        disclaimer_en1 = GeneralKnowledgePrompt.get_fallback_disclaimer("en")
        disclaimer_en2 = GeneralKnowledgePrompt.get_fallback_disclaimer("EN")
        disclaimer_en3 = GeneralKnowledgePrompt.get_fallback_disclaimer("En")

        assert disclaimer_en1 == disclaimer_en2 == disclaimer_en3
        assert 'general AI knowledge' in disclaimer_en1

        # Test Spanish variations
        disclaimer_es1 = GeneralKnowledgePrompt.get_fallback_disclaimer("es")
        disclaimer_es2 = GeneralKnowledgePrompt.get_fallback_disclaimer("ES")
        disclaimer_es3 = GeneralKnowledgePrompt.get_fallback_disclaimer("Es")

        assert disclaimer_es1 == disclaimer_es2 == disclaimer_es3
        assert 'conocimiento general' in disclaimer_es1

    def test_get_fallback_disclaimer_unsupported_language_defaults_to_english(self):
        """Test that unsupported language defaults to English."""
        disclaimer_fr = GeneralKnowledgePrompt.get_fallback_disclaimer("fr")
        disclaimer_en = GeneralKnowledgePrompt.get_fallback_disclaimer("en")

        assert disclaimer_fr == disclaimer_en
        assert 'general AI knowledge' in disclaimer_fr

    def test_prompt_message_structure(self):
        """Test that the prompt message structure follows OpenAI API format."""
        query = "Test query"

        messages = GeneralKnowledgePrompt.render(query=query, language="en")

        # Check structure
        assert isinstance(messages, list)
        assert len(messages) == 2

        for message in messages:
            assert isinstance(message, dict)
            assert 'role' in message
            assert 'content' in message
            assert message['role'] in ['system', 'user']
            assert isinstance(message['content'], str)
            assert len(message['content']) > 0

    def test_different_queries_same_language(self):
        """Test that different queries produce different user messages."""
        query1 = "What is photosynthesis?"
        query2 = "How does photosynthesis work?"

        messages1 = GeneralKnowledgePrompt.render(query=query1, language="en")
        messages2 = GeneralKnowledgePrompt.render(query=query2, language="en")

        # System messages should be identical
        assert messages1[0]['content'] == messages2[0]['content']

        # User messages should be different
        assert messages1[1]['content'] != messages2[1]['content']
        assert query1 in messages1[1]['content']
        assert query2 in messages2[1]['content']

    def test_same_query_different_languages(self):
        """Test that the same query produces different prompts for different languages."""
        query = "What is AI?"

        messages_en = GeneralKnowledgePrompt.render(query=query, language="en")
        messages_es = GeneralKnowledgePrompt.render(query=query, language="es")

        # System messages should be different
        assert messages_en[0]['content'] != messages_es[0]['content']
        assert 'general knowledge' in messages_en[0]['content'].lower()
        assert 'conocimiento general' in messages_es[0]['content'].lower()

        # User messages should be different
        assert messages_en[1]['content'] != messages_es[1]['content']
        assert query in messages_en[1]['content']
        assert query in messages_es[1]['content']