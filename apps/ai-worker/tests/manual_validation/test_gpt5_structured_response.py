"""
Manual validation script for testing StrategicResponsePrompt with GPT-5.

This script tests the prompt template by calling OpenAI GPT-5 API
and validating that responses follow the expected three-section structure.
Requires valid OPENAI_API_KEY environment variable.
"""

import os
import asyncio
from datetime import datetime
from typing import Dict, Any

import openai
from app.prompts.strategic_response import StrategicResponsePrompt


def log_result(result: Dict[str, Any], query: str, language: str) -> None:
    """Log test result to console and file."""
    timestamp = datetime.now().isoformat()

    print(f"\n{'='*60}")
    print(f"MANUAL VALIDATION TEST RESULT - {timestamp}")
    print(f"Language: {language}")
    print(f"Query: {query}")
    print(f"{'='*60}\n")

    # Print response
    print("GPT-5 Response:")
    print("-" * 40)
    print(result['choices'][0]['message']['content'])
    print("-" * 40)

    # Save to log file
    log_file = "tests/manual_validation/gpt5_validation_log.md"
    with open(log_file, "a", encoding="utf-8") as f:
        f.write(f"\n## Test Run - {timestamp}\n\n")
        f.write(f"**Language:** {language}\n")
        f.write(f"**Query:** {query}\n\n")
        f.write("**Response:**\n```\n")
        f.write(result['choices'][0]['message']['content'])
        f.write("\n```\n\n")


def validate_response_structure(response_text: str, language: str) -> bool:
    """Validate that response has the expected three-section structure."""
    if language == 'es':
        required_sections = ["## Opciones", "## Recomendación", "## Plan de Acción"]
    else:
        required_sections = ["## Options", "## Recommendation", "## Action Plan"]

    missing_sections = []
    for section in required_sections:
        if section not in response_text:
            missing_sections.append(section)

    if missing_sections:
        print(f"❌ Validation FAILED - Missing sections: {missing_sections}")
        return False

    print("✅ Validation PASSED - All required sections present")

    # Check for citations
    if "[Documento:" in response_text or "[Document:" in response_text:
        print("✅ Citations found in response")
    else:
        print("⚠️  Warning: No citations found in response")

    return True


async def test_spanish_response():
    """Test Spanish prompt with GPT-5."""
    print("\n🔍 Testing Spanish response...")

    # Sample Spanish context and query
    context = """
Documento: informe_financiero_Q3.pdf
Relevancia: 0.92
Contenido:
Los ingresos totales en Q3 fueron $2.5M, un aumento del 15% respecto al trimestre anterior. El margen de beneficio neto mejoró del 12% al 15%.

---

Documento: estrategia_expansion.docx
Relevancia: 0.87
Contenido:
La expansión a nuevos mercados requiere inversión inicial de $500K con ROI estimado en 18 meses. Los mercados objetivo son México y Colombia.

---

Documento: analisis_competencia.xlsx
Relevancia: 0.78
Contenido:
El mercado objetivo tiene un crecimiento anual del 12% con 3 competidores principales. La cuota de mercado potencial es del 20% en 2 años.
    """.strip()

    query = "¿Cuál es la mejor estrategia para aumentar los ingresos en el próximo trimestre?"

    # Render prompt
    prompt = StrategicResponsePrompt()
    rendered = prompt.render(context=context, query=query, language='es')

    try:
        # Call GPT-5
        client = openai.OpenAI()
        response = client.chat.completions.create(
            model="gpt-5",  # Note: This requires GPT-5 access
            messages=rendered['messages'],
            temperature=0.7,
            max_tokens=2000
        )

        # Log result
        log_result(response.model_dump(), query, 'es')

        # Validate structure
        response_text = response.choices[0].message['content']
        validate_response_structure(response_text, 'es')

    except openai.OpenAIError as e:
        print(f"❌ OpenAI API Error: {e}")
        print("Note: Ensure you have GPT-5 access and valid OPENAI_API_KEY")
    except Exception as e:
        print(f"❌ Unexpected error: {e}")


async def test_english_response():
    """Test English prompt with GPT-5."""
    print("\n🔍 Testing English response...")

    # Sample English context and query
    context = """
Document: financial_report_Q3.pdf
Relevance: 0.92
Content:
Total Q3 revenue was $2.5M, a 15% increase from previous quarter. Net profit margin improved from 12% to 15%.

---

Document: expansion_strategy.docx
Relevance: 0.87
Content:
Expansion to new markets requires $500K initial investment with estimated ROI in 18 months. Target markets are Mexico and Colombia.

---

Document: competitive_analysis.xlsx
Relevance: 0.78
Content:
Target market has 12% annual growth with 3 main competitors. Potential market share is 20% in 2 years.
    """.strip()

    query = "What is the best strategy to increase revenue in the next quarter?"

    # Render prompt
    prompt = StrategicResponsePrompt()
    rendered = prompt.render(context=context, query=query, language='en')

    try:
        # Call GPT-5
        client = openai.OpenAI()
        response = client.chat.completions.create(
            model="gpt-5",  # Note: This requires GPT-5 access
            messages=rendered['messages'],
            temperature=0.7,
            max_tokens=2000
        )

        # Log result
        log_result(response.model_dump(), query, 'en')

        # Validate structure
        response_text = response.choices[0].message['content']
        validate_response_structure(response_text, 'en')

    except openai.OpenAIError as e:
        print(f"❌ OpenAI API Error: {e}")
        print("Note: Ensure you have GPT-5 access and valid OPENAI_API_KEY")
    except Exception as e:
        print(f"❌ Unexpected error: {e}")


async def main():
    """Run manual validation tests."""
    print("🚀 Starting GPT-5 Structured Response Manual Validation")
    print("=" * 60)

    # Check environment
    if not os.getenv("OPENAI_API_KEY"):
        print("❌ OPENAI_API_KEY environment variable not set")
        print("Please set your OpenAI API key and ensure you have GPT-5 access")
        return

    print("✅ OpenAI API key found")

    # Run tests
    await test_spanish_response()
    await test_english_response()

    print("\n" + "=" * 60)
    print("Manual validation complete!")
    print("Check gpt5_validation_log.md for detailed results")


if __name__ == "__main__":
    # Run the manual validation
    asyncio.run(main())