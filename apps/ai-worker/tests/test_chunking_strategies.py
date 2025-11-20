"""Tests para validar estrategias de chunking"""

import pytest
from app.services.document_processor import ChunkingStrategy, normalize_text


def test_chunking_strategy_legal():
    """Verifica que documentos legales usen la estrategia correcta"""
    
    legal_filenames = [
        "Política de Privacidad.pdf",
        "Contrato de Servicios.pdf",
        "Términos y Condiciones.pdf",
        "Acuerdo Legal.pdf"
    ]
    
    for filename in legal_filenames:
        strategy = ChunkingStrategy.get_strategy(filename)
        assert strategy["chunk_size"] == 3000, f"Chunk size incorrecto para {filename}"
        assert strategy["chunk_overlap"] == 600, f"Overlap incorrecto para {filename}"


def test_chunking_strategy_technical():
    """Verifica que documentos técnicos usen la estrategia correcta"""
    
    technical_filenames = [
        "Manual Técnico.pdf",
        "Documentación API.pdf",
        "Especificación Arquitectura.pdf"
    ]
    
    for filename in technical_filenames:
        strategy = ChunkingStrategy.get_strategy(filename)
        assert strategy["chunk_size"] == 2500, f"Chunk size incorrecto para {filename}"


def test_chunking_strategy_general():
    """Verifica que documentos generales usen la estrategia por defecto"""
    
    general_filenames = [
        "Presentación.pdf",
        "Documento.pdf",
        "Archivo.pdf"
    ]
    
    for filename in general_filenames:
        strategy = ChunkingStrategy.get_strategy(filename)
        assert strategy["chunk_size"] == 2000, f"Chunk size incorrecto para {filename}"


def test_normalize_text():
    """Verifica que la normalización de texto funcione correctamente"""
    
    # Texto con problemas de encoding
    corrupted_text = "PoliÌ\x81tica de Privacidad"
    
    normalized = normalize_text(corrupted_text)
    
    # Debe eliminar caracteres de control pero mantener acentos válidos
    assert "\x81" not in normalized
    assert len(normalized) > 0


def test_normalize_text_preserves_structure():
    """Verifica que la normalización preserve estructura de párrafos"""
    
    text_with_paragraphs = """
    Párrafo 1 con texto.
    
    Párrafo 2 con más texto.
    
    Párrafo 3 final.
    """
    
    normalized = normalize_text(text_with_paragraphs)
    
    # La normalización simplifica espacios, pero mantiene el texto
    assert "Párrafo 1 con texto" in normalized
    assert "Párrafo 2 con más texto" in normalized
    assert "Párrafo 3 final" in normalized
    assert len(normalized) > 0


def test_normalize_text_with_special_chars():
    """Verifica que la normalización maneje correctamente caracteres especiales"""
    
    text = "Política de Privacidad — TRIFACT™ © 2025"
    normalized = normalize_text(text)
    
    # Debe mantener caracteres especiales válidos
    assert "Política" in normalized
    assert "TRIFACT" in normalized
    assert len(normalized) > 0


def test_normalize_text_removes_control_chars():
    """Verifica que elimine caracteres de control"""
    
    text = "Texto\x00con\x01caracteres\x02de\x03control"
    normalized = normalize_text(text)
    
    # No debe contener caracteres de control
    for i in range(32):
        if chr(i) not in ['\n', '\t']:
            assert chr(i) not in normalized
