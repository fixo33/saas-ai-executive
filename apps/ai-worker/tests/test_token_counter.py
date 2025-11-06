"""
Unit Tests for Token Counter Utility

Tests for token counting, context token counting, and prompt token estimation.
"""

import pytest
from app.models.company_context import CompanyContext
from app.utils.token_counter import (
    count_tokens,
    count_context_tokens,
    estimate_prompt_tokens
)


class TestCountTokens:
    """Tests for count_tokens function"""

    def test_count_tokens_empty_string(self):
        """Test that empty string returns 0 or minimal tokens"""
        tokens = count_tokens("")
        assert tokens >= 0

    def test_count_tokens_short_text(self):
        """Test counting tokens in short text"""
        text = "Hello world"
        tokens = count_tokens(text)
        assert tokens > 0
        assert tokens < 10

    def test_count_tokens_longer_text(self):
        """Test that longer text has more tokens"""
        short_text = "Hello"
        long_text = "Hello world this is a longer text with multiple sentences."

        short_tokens = count_tokens(short_text)
        long_tokens = count_tokens(long_text)

        assert long_tokens > short_tokens

    def test_count_tokens_with_special_characters(self):
        """Test token counting with special characters"""
        text = "Hello! @#$%^&*() \"quoted\" and {braces}"
        tokens = count_tokens(text)
        assert tokens > 0

    def test_count_tokens_multiline(self):
        """Test token counting with multiline text"""
        text = """Line 1
        Line 2
        Line 3"""
        tokens = count_tokens(text)
        assert tokens > 0

    def test_count_tokens_non_string_input(self):
        """Test that non-string inputs are converted"""
        tokens = count_tokens(12345)
        assert tokens > 0

    def test_count_tokens_consistency(self):
        """Test that counting same text multiple times gives same result"""
        text = "Consistent token counting test"
        tokens1 = count_tokens(text)
        tokens2 = count_tokens(text)
        assert tokens1 == tokens2


class TestCountContextTokens:
    """Tests for count_context_tokens function"""

    def test_none_context_returns_zero(self):
        """Test that None context returns 0 tokens"""
        tokens = count_context_tokens(None)
        assert tokens == 0

    def test_context_with_required_fields_only(self):
        """Test counting tokens for context with required fields only"""
        context = CompanyContext(
            description="A tech company",
            industry="Software",
            company_size="51-100",
            main_products=["Product"],
            target_customers="Enterprise",
            business_model="SaaS"
        )
        tokens = count_context_tokens(context)
        assert tokens > 0
        assert tokens < 200  # Should be reasonable token count

    def test_context_with_optional_fields(self):
        """Test that optional fields increase token count"""
        context_without_optional = CompanyContext(
            description="A company",
            industry="Tech",
            company_size="51-100",
            main_products=["Product"],
            target_customers="Enterprise",
            business_model="SaaS"
        )

        context_with_optional = CompanyContext(
            description="A company",
            industry="Tech",
            company_size="51-100",
            main_products=["Product"],
            target_customers="Enterprise",
            business_model="SaaS",
            strategic_goals=["Goal 1", "Goal 2"],
            cultural_values=["Value 1", "Value 2"],
            technical_constraints="Some constraints",
            preferred_tone="Professional"
        )

        tokens_without = count_context_tokens(context_without_optional)
        tokens_with = count_context_tokens(context_with_optional)

        assert tokens_with > tokens_without

    def test_context_with_long_descriptions(self):
        """Test token counting with long descriptions"""
        context = CompanyContext(
            description="A very long company description " * 20,  # Longer description
            industry="Technology",
            company_size="101-500",
            main_products=["Product A", "Product B", "Product C"],
            target_customers="Enterprise customers with specific needs",
            business_model="B2B SaaS with tiered pricing"
        )
        tokens = count_context_tokens(context)
        assert tokens > 0

    def test_context_with_multiple_products(self):
        """Test that multiple products are counted"""
        context = CompanyContext(
            description="A company",
            industry="Tech",
            company_size="51-100",
            main_products=["Product A", "Product B", "Product C", "Product D"],
            target_customers="Enterprise",
            business_model="SaaS"
        )
        tokens = count_context_tokens(context)
        assert tokens > 0


class TestEstimatePromptTokens:
    """Tests for estimate_prompt_tokens function"""

    def test_estimate_without_company_context(self):
        """Test token estimation without company context"""
        context = "Document chunk content here"
        query = "User question"

        estimate = estimate_prompt_tokens(context, query, None)

        assert 'system_tokens' in estimate
        assert 'context_tokens' in estimate
        assert 'query_tokens' in estimate
        assert 'company_context_tokens' in estimate
        assert 'total_tokens' in estimate

        assert estimate['system_tokens'] > 0
        assert estimate['context_tokens'] > 0
        assert estimate['query_tokens'] > 0
        assert estimate['company_context_tokens'] == 0
        assert estimate['total_tokens'] > 0

    def test_estimate_with_company_context(self):
        """Test token estimation with company context"""
        context = "Document chunk content"
        query = "User question"
        company_context = CompanyContext(
            description="A company",
            industry="Tech",
            company_size="51-100",
            main_products=["Product"],
            target_customers="Enterprise",
            business_model="SaaS"
        )

        estimate = estimate_prompt_tokens(context, query, company_context)

        assert estimate['company_context_tokens'] > 0
        assert estimate['total_tokens'] > 0

    def test_estimate_total_is_sum_of_parts(self):
        """Test that total tokens is sum of all components"""
        context = "Context text here"
        query = "Question here"
        company_context = CompanyContext(
            description="A company",
            industry="Tech",
            company_size="51-100",
            main_products=["Product"],
            target_customers="Enterprise",
            business_model="SaaS"
        )

        estimate = estimate_prompt_tokens(context, query, company_context)

        expected_total = (
            estimate['system_tokens'] +
            estimate['context_tokens'] +
            estimate['query_tokens'] +
            estimate['company_context_tokens']
        )

        assert estimate['total_tokens'] == expected_total

    def test_estimate_longer_context_more_tokens(self):
        """Test that longer context uses more tokens"""
        short_context = "Short context"
        long_context = "Long context " * 50
        query = "Question"

        estimate_short = estimate_prompt_tokens(short_context, query, None)
        estimate_long = estimate_prompt_tokens(long_context, query, None)

        assert estimate_long['total_tokens'] > estimate_short['total_tokens']

    def test_estimate_with_empty_strings(self):
        """Test estimation with empty strings"""
        estimate = estimate_prompt_tokens("", "", None)

        assert estimate['system_tokens'] > 0  # System message is always there
        assert estimate['total_tokens'] > 0

    def test_estimate_realistic_scenario(self):
        """Test estimation with realistic prompt values"""
        # Typical RAG scenario
        context = "Retrieved document chunk: " + ("This is some document content. " * 20)
        query = "What are the strategic recommendations for our company?"
        company_context = CompanyContext(
            description="A mid-sized SaaS company specializing in data analytics",
            industry="Software/Technology",
            company_size="101-500",
            main_products=["Analytics Platform", "Data Warehouse"],
            target_customers="Enterprise companies needing real-time insights",
            business_model="SaaS with per-seat licensing",
            strategic_goals=["Expand to European market", "Achieve 40% revenue growth"],
            cultural_values=["Customer Success", "Innovation", "Transparency"]
        )

        estimate = estimate_prompt_tokens(context, query, company_context)

        # Realistic token count for GPT-4 should be in reasonable range
        assert 100 < estimate['total_tokens'] < 2000
        assert estimate['system_tokens'] > 0
        assert estimate['context_tokens'] > 0
        assert estimate['query_tokens'] > 0
        assert estimate['company_context_tokens'] > 0

    def test_estimate_returns_all_required_keys(self):
        """Test that estimate returns all required keys"""
        context = "Context"
        query = "Query"

        estimate = estimate_prompt_tokens(context, query, None)

        required_keys = ['system_tokens', 'context_tokens', 'query_tokens',
                        'company_context_tokens', 'total_tokens']
        for key in required_keys:
            assert key in estimate
            assert isinstance(estimate[key], int)
            assert estimate[key] >= 0

    def test_estimate_with_special_characters_in_query(self):
        """Test estimation with special characters in query"""
        context = "Context"
        query = 'Question with "quotes", {braces}, and special chars @#$%'
        company_context = CompanyContext(
            description="Company",
            industry="Tech",
            company_size="51-100",
            main_products=["Product"],
            target_customers="Enterprise",
            business_model="SaaS"
        )

        estimate = estimate_prompt_tokens(context, query, company_context)
        assert estimate['total_tokens'] > 0
