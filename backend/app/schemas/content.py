from typing import Optional, List, Dict, Any
from datetime import datetime
from pydantic import BaseModel, Field

class ContentGenerateRequest(BaseModel):
    # Common core fields
    content_type: str = Field(..., description="Tool identifier")
    title: Optional[str] = Field(None, description="Topic or title")
    prompt: Optional[str] = Field("", description="Raw instructions or user prompt")
    language: Optional[str] = Field("English", description="Target language: English or Bangla")
    tone: Optional[str] = Field("professional", description="Tone of voice")
    target_audience: Optional[str] = Field(None, description="Target reader demographic")
    keywords: Optional[List[str]] = Field(default=[], description="Keywords to include")
    content_length: Optional[str] = Field("medium", description="Length: short, medium, long")

    # 1. Blog Generator
    topic: Optional[str] = Field(None, description="Blog topic")

    # 2. Email Generator
    email_purpose: Optional[str] = Field(None, description="Purpose or main goal of the email")
    recipient: Optional[str] = Field(None, description="Recipient persona")

    # 3. Caption Generator
    social_platform: Optional[str] = Field(None, description="Instagram, LinkedIn, Twitter/X, TikTok, Facebook")
    caption_count: Optional[int] = Field(3, ge=1, le=10, description="Number of captions to generate")

    # 4. Content Rewrite
    original_content: Optional[str] = Field(None, description="Original text to rewrite")
    rewrite_style: Optional[str] = Field(None, description="Rewrite style")

    # 5. Summarizer
    long_text: Optional[str] = Field(None, description="Long text to summarize")
    summary_length: Optional[str] = Field(None, description="Summary depth: Short, Key Points, Detailed")

    # 6. AI Keyword Generator
    seed_keywords: Optional[str] = Field(None, description="Seed keywords or niche topic")
    target_market: Optional[str] = Field(None, description="Geographic or industry market")

    # 7. AI SEO Optimizer
    target_keyword: Optional[str] = Field(None, description="Primary focus keyword")
    existing_content: Optional[str] = Field(None, description="Existing webpage or blog text to optimize")

    # 8. AI Grammar and Spell Checker
    correction_level: Optional[str] = Field("Standard", description="Strict, Standard, Academic")

    # 9. AI Tone Changer
    target_tone: Optional[str] = Field(None, description="Professional, Casual, Empathetic, Authoritative, Witty, Urgent, Luxury, Academic")

    # 10. AI Title and Headline Generator
    headline_style: Optional[str] = Field("High CTR & Curiosity", description="Headline format")
    headline_platform: Optional[str] = Field("Blog & Web", description="Blog, YouTube, Email, Social")

    # 11. AI Hashtag Generator
    hashtag_niche: Optional[str] = Field(None, description="Specific industry or niche focus")
    hashtag_strategy: Optional[str] = Field("Balanced Mix", description="Viral & Reach, Niche Community, Low Competition")

    # 12. AI Product Description Generator
    product_name: Optional[str] = Field(None, description="Product title")
    product_features: Optional[str] = Field(None, description="Key features and specifications")
    sales_platform: Optional[str] = Field("E-Commerce Store", description="Shopify, Amazon, Etsy, Social")

    # 13. YouTube and Reels Script Generator
    video_format: Optional[str] = Field("Reels / Shorts (60s)", description="Reels / Shorts (60s) or Long-form YouTube (5-10m)")
    video_topic: Optional[str] = Field(None, description="Video concept or topic")

    # 14. Bangla ↔ English Translate and Improve
    translation_direction: Optional[str] = Field("English to Bangla", description="English to Bangla or Bangla to English")
    translation_nuance: Optional[str] = Field("Conversational & Natural", description="Conversational, Professional / Business, Literal, Poetic")

    # 15. AI Content Ideas Generator
    content_niche: Optional[str] = Field(None, description="Industry or niche")
    content_goal: Optional[str] = Field("Brand Awareness", description="Brand Awareness, Lead Generation, Education, Entertainment")

    # 16. AI FAQ Generator
    faq_topic: Optional[str] = Field(None, description="Product, service, or concept description")
    faq_count: Optional[int] = Field(6, ge=3, le=15, description="Number of FAQs to generate")

    # 17. AI Call-to-Action Generator
    cta_offer: Optional[str] = Field(None, description="The offer, service, or product being promoted")
    cta_goal: Optional[str] = Field("Buy / Order Now", description="Buy Now, Book Call, Sign Up, Download, Follow")

    # 18. Content Similarity Checker
    text_a: Optional[str] = Field(None, description="Original reference text")
    text_b: Optional[str] = Field(None, description="Comparison text to evaluate for similarity")

class ContentResponse(BaseModel):
    id: int = 0
    user_id: int
    tool_type: str
    content_type: Optional[str] = None
    title: str
    input_data: Optional[str] = None
    prompt: Optional[str] = None
    generated_content: str
    generated_text: Optional[str] = None
    language: str = "English"
    tone: Optional[str] = None
    target_audience: Optional[str] = None
    word_count: int = 0
    is_favorite: bool = False
    is_saved: bool = True
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

    def model_post_init(self, __context: Any) -> None:
        if not self.content_type:
            self.content_type = self.tool_type
        if not self.generated_text:
            self.generated_text = self.generated_content
        if not self.prompt:
            self.prompt = self.input_data or ""


class ContentSaveRequest(BaseModel):
    tool_type: str = Field(..., min_length=1, max_length=100)
    title: str = Field(..., min_length=1, max_length=255)
    input_data: Optional[str] = None
    generated_content: str = Field(..., min_length=1)
    language: str = "English"
    tone: Optional[str] = None
    target_audience: Optional[str] = None
    is_favorite: bool = False


class ContentUpdate(BaseModel):
    title: Optional[str] = None
    generated_content: Optional[str] = None
    generated_text: Optional[str] = None
    language: Optional[str] = None
    is_favorite: Optional[bool] = None


class FavoriteResponse(BaseModel):
    id: int
    user_id: int
    content_id: int
    created_at: datetime
    content: Optional[ContentResponse] = None

    class Config:
        from_attributes = True


class DashboardStatsResponse(BaseModel):
    total_generated: int
    total_words: int
    total_favorites: int
    credits_remaining: int
    credits_used: int
    type_distribution: List[Dict[str, Any]]
    recent_activity: List[Dict[str, Any]]


class SEOAuditRequest(BaseModel):
    title: Optional[str] = None
    content: str
    target_keyword: Optional[str] = None


class SEOAuditResponse(BaseModel):
    overall_score: int
    grade: str
    word_count: int
    character_count: int
    keyword_density: List[Dict[str, Any]]
    title_suggestions: List[str]
    meta_description_suggestions: List[str]
    readability_score: int
    readability_grade: str
    recommendations: List[Dict[str, Any]]
