"""
CompanyContext Pydantic Model

Defines the structure for company context data that will be passed to the AI Worker
for personalized and context-aware strategic responses.

This model matches the backend DTO from Story 8.1.
"""

from typing import List, Optional
from pydantic import BaseModel, Field, field_validator


class CompanyContext(BaseModel):
    """
    Company context model for personalizing AI responses.

    Includes company metadata such as description, industry, size, products,
    and strategic information to enable personalized prompt enhancement.
    """

    # Required fields
    description: str = Field(
        ...,
        min_length=1,
        max_length=2000,
        description="Company description and overview"
    )

    industry: str = Field(
        ...,
        min_length=1,
        max_length=200,
        description="Primary industry or sector"
    )

    company_size: str = Field(
        ...,
        pattern="^(1-10|11-50|51-100|101-500|501-1000|1000\\+)$",
        description="Number of employees (enum: '1-10', '11-50', '51-100', '101-500', '501-1000', '1000+')"
    )

    main_products: List[str] = Field(
        ...,
        min_items=1,
        max_items=10,
        description="List of main products or services offered"
    )

    target_customers: str = Field(
        ...,
        min_length=1,
        max_length=500,
        description="Description of target customer segments"
    )

    business_model: str = Field(
        ...,
        min_length=1,
        max_length=500,
        description="Description of business model (e.g., SaaS, B2B, B2C, marketplace)"
    )

    # Optional fields
    strategic_goals: Optional[List[str]] = Field(
        default=None,
        max_items=5,
        description="List of strategic goals (optional)"
    )

    cultural_values: Optional[List[str]] = Field(
        default=None,
        max_items=5,
        description="List of cultural values and principles (optional)"
    )

    technical_constraints: Optional[str] = Field(
        default=None,
        max_length=500,
        description="Any technical constraints or requirements (optional)"
    )

    preferred_tone: Optional[str] = Field(
        default=None,
        max_length=100,
        description="Preferred tone for AI responses (e.g., formal, casual, technical)"
    )

    confidentiality_level: str = Field(
        default="public",
        pattern="^(public|internal|confidential)$",
        description="Confidentiality level of context data (default: 'public')"
    )

    @field_validator('main_products')
    @classmethod
    def validate_product_names(cls, v):
        """Validate that product names are not empty strings"""
        if not all(product.strip() for product in v):
            raise ValueError("Product names cannot be empty strings")
        return [product.strip() for product in v]

    @field_validator('strategic_goals')
    @classmethod
    def validate_strategic_goals(cls, v):
        """Validate that strategic goals are not empty strings"""
        if v is None:
            return v
        if not all(goal.strip() for goal in v):
            raise ValueError("Strategic goals cannot be empty strings")
        return [goal.strip() for goal in v]

    @field_validator('cultural_values')
    @classmethod
    def validate_cultural_values(cls, v):
        """Validate that cultural values are not empty strings"""
        if v is None:
            return v
        if not all(value.strip() for value in v):
            raise ValueError("Cultural values cannot be empty strings")
        return [value.strip() for value in v]

    class Config:
        """Pydantic model configuration"""
        # Allow arbitrary types for future extensibility
        arbitrary_types_allowed = True
        # Use enum values in JSON serialization
        use_enum_values = True
        # Provide example data for API documentation
        json_schema_extra = {
            "example": {
                "description": "A cloud-based AI platform specializing in executive advisory",
                "industry": "Software/Technology",
                "company_size": "51-100",
                "main_products": ["AI Advisory Platform", "Data Analytics Suite"],
                "target_customers": "C-suite executives and strategic planners",
                "business_model": "SaaS with enterprise licensing",
                "strategic_goals": ["Expand to LATAM market", "Achieve ISO 27001 certification"],
                "cultural_values": ["Innovation", "Transparency", "Customer Success"],
                "technical_constraints": "Must comply with GDPR and SOC 2 Type II",
                "preferred_tone": "Professional and strategic",
                "confidentiality_level": "internal"
            }
        }
