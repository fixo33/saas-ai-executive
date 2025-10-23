"""
Unit tests for configuration validation
"""

import pytest
from unittest.mock import patch
from app.config import Config


class TestConfigValidation:
    """Test configuration validation for similarity threshold"""

    def test_similarity_threshold_default_value(self):
        """Test that SIMILARITY_THRESHOLD has correct default value."""
        config = Config()
        assert config.SIMILARITY_THRESHOLD == 0.7

    def test_similarity_threshold_from_env(self):
        """Test that SIMILARITY_THRESHOLD can be set from environment."""
        with patch.dict('os.environ', {'SIMILARITY_THRESHOLD': '0.85'}):
            config = Config()
            assert config.SIMILARITY_THRESHOLD == 0.85

    @patch.dict('os.environ', {'SIMILARITY_THRESHOLD': '1.5'})
    def test_similarity_threshold_validation_high_value(self):
        """Test that high threshold values raise ValueError."""
        config = Config()
        with pytest.raises(ValueError, match="Invalid SIMILARITY_THRESHOLD value"):
            config.validate()

    @patch.dict('os.environ', {'SIMILARITY_THRESHOLD': '-0.1'})
    def test_similarity_threshold_validation_low_value(self):
        """Test that low threshold values raise ValueError."""
        config = Config()
        with pytest.raises(ValueError, match="Invalid SIMILARITY_THRESHOLD value"):
            config.validate()

    @patch.dict('os.environ', {'SIMILARITY_THRESHOLD': '0.0'})
    def test_similarity_threshold_validation_edge_case_zero(self):
        """Test that threshold value 0.0 is valid."""
        config = Config()
        config.validate()  # Should not raise exception
        assert config.SIMILARITY_THRESHOLD == 0.0

    @patch.dict('os.environ', {'SIMILARITY_THRESHOLD': '1.0'})
    def test_similarity_threshold_validation_edge_case_one(self):
        """Test that threshold value 1.0 is valid."""
        config = Config()
        config.validate()  # Should not raise exception
        assert config.SIMILARITY_THRESHOLD == 1.0

    @patch.dict('os.environ', {'SIMILARITY_THRESHOLD': '0.5'})
    def test_similarity_threshold_validation_valid_value(self):
        """Test that valid threshold values pass validation."""
        config = Config()
        config.validate()  # Should not raise exception
        assert config.SIMILARITY_THRESHOLD == 0.5

    def test_validation_preserves_other_config_values(self):
        """Test that validation doesn't affect other configuration values."""
        with patch.dict('os.environ', {
            'SIMILARITY_THRESHOLD': '0.8',
            'PORT': '9000',
            'LLM_MODEL': 'gpt-4'
        }):
            config = Config()
            config.validate()

            assert config.SIMILARITY_THRESHOLD == 0.8
            assert config.PORT == 9000
            assert config.LLM_MODEL == 'gpt-4'

    @patch.dict('os.environ', {'SIMILARITY_THRESHOLD': 'invalid'})
    def test_similarity_threshold_invalid_string(self):
        """Test that invalid string values are handled correctly."""
        config = Config()
        # Should convert to float and then fail validation
        with pytest.raises(ValueError, match="Invalid SIMILARITY_THRESHOLD value"):
            config.validate()

    def test_missing_required_variables_still_validated(self):
        """Test that missing required variables are still validated."""
        with patch.dict('os.environ', {}, clear=True):
            # Should still validate required variables even if SIMILARITY_THRESHOLD is missing
            config = Config()
            with pytest.raises(ValueError, match="Missing required environment variables"):
                config.validate()