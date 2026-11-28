from typing import List
from fastapi import APIRouter
from app.schemas.template import TemplateResponse

router = APIRouter()

PRESET_TEMPLATES = [
    # Core Creation Tools
    {
        "id": 1,
        "slug": "blog-generator",
        "name": "Blog Generator",
        "description": "Complete SEO blog articles with structured headings, intros, conclusions, and keywords.",
        "category": "Writing",
        "icon": "BookOpen",
        "default_tone": "informative",
        "is_premium": False,
        "is_active": True
    },
    {
        "id": 2,
        "slug": "email-generator",
        "name": "Email Generator",
        "description": "Cold outreach, high-converting newsletters, sales sequences, and follow-ups.",
        "category": "Marketing",
        "icon": "Mail",
        "default_tone": "persuasive",
        "is_premium": False,
        "is_active": True
    },
    {
        "id": 3,
        "slug": "caption-generator",
        "name": "Caption Generator",
        "description": "Viral social media captions with scroll-stopping hooks, line breaks, and hashtags.",
        "category": "Social Media",
        "icon": "MessageSquare",
        "default_tone": "casual",
        "is_premium": False,
        "is_active": True
    },
    {
        "id": 4,
        "slug": "content-rewrite",
        "name": "Content Rewrite",
        "description": "Rephrase, rewrite, and elevate copy while enhancing vocabulary, flow, and pacing.",
        "category": "Writing",
        "icon": "RefreshCw",
        "default_tone": "professional",
        "is_premium": False,
        "is_active": True
    },
    {
        "id": 5,
        "slug": "summarizer",
        "name": "AI Summarizer",
        "description": "Distill long articles, meeting notes, transcripts, or research into key takeaways.",
        "category": "Writing",
        "icon": "FileText",
        "default_tone": "informative",
        "is_premium": False,
        "is_active": True
    },

    # 13 Advanced AI Tools
    {
        "id": 6,
        "slug": "keyword-generator",
        "name": "AI Keyword Generator",
        "description": "Discover high-intent primary, long-tail, LSI, and question keywords to rank higher on search.",
        "category": "SEO & Keywords",
        "icon": "Search",
        "default_tone": "analytical",
        "is_premium": False,
        "is_active": True
    },
    {
        "id": 7,
        "slug": "seo-optimizer",
        "name": "AI SEO Optimizer",
        "description": "Analyze existing copy, detect content gaps, and optimize meta tags & heading structure.",
        "category": "SEO & Keywords",
        "icon": "Layers",
        "default_tone": "authoritative",
        "is_premium": False,
        "is_active": True
    },
    {
        "id": 8,
        "slug": "grammar-checker",
        "name": "AI Grammar & Spell Checker",
        "description": "Find and correct grammar, syntax, and spelling errors in English and Bangla.",
        "category": "Optimization",
        "icon": "CheckCircle2",
        "default_tone": "professional",
        "is_premium": False,
        "is_active": True
    },
    {
        "id": 9,
        "slug": "tone-changer",
        "name": "AI Tone Changer",
        "description": "Shift voice between Professional, Casual, Empathetic, Witty, or Luxury without losing message.",
        "category": "Optimization",
        "icon": "Sparkles",
        "default_tone": "creative",
        "is_premium": False,
        "is_active": True
    },
    {
        "id": 10,
        "slug": "title-generator",
        "name": "AI Title & Headline Generator",
        "description": "Generate high-CTR headlines leveraging curiosity gaps, authority, and emotional triggers.",
        "category": "Marketing",
        "icon": "Megaphone",
        "default_tone": "persuasive",
        "is_premium": False,
        "is_active": True
    },
    {
        "id": 11,
        "slug": "hashtag-generator",
        "name": "AI Hashtag Generator",
        "description": "Platform-specific hashtag clusters (high reach, niche community, low competition).",
        "category": "Social Media",
        "icon": "Hash",
        "default_tone": "trendy",
        "is_premium": False,
        "is_active": True
    },
    {
        "id": 12,
        "slug": "product-description",
        "name": "AI Product Description Generator",
        "description": "Compelling e-commerce descriptions with features, benefits, and sales hooks.",
        "category": "Strategy & Sales",
        "icon": "ShoppingBag",
        "default_tone": "persuasive",
        "is_premium": False,
        "is_active": True
    },
    {
        "id": 13,
        "slug": "video-script",
        "name": "YouTube & Reels Script Generator",
        "description": "Complete video scripts with 3-second hooks, body points, B-roll cues, and calls-to-subscribe.",
        "category": "Social & Video",
        "icon": "Video",
        "default_tone": "engaging",
        "is_premium": False,
        "is_active": True
    },
    {
        "id": 14,
        "slug": "translate-improve",
        "name": "Bangla ↔ English Translate & Improve",
        "description": "Translate seamlessly between Bangla and English with natural fluency and elevated phrasing.",
        "category": "Translation",
        "icon": "Languages",
        "default_tone": "fluent",
        "is_premium": False,
        "is_active": True
    },
    {
        "id": 15,
        "slug": "content-ideas",
        "name": "AI Content Ideas Generator",
        "description": "Brainstorm strategic and viral topic concepts tailored to your niche and marketing goals.",
        "category": "Strategy & Sales",
        "icon": "Lightbulb",
        "default_tone": "creative",
        "is_premium": False,
        "is_active": True
    },
    {
        "id": 16,
        "slug": "faq-generator",
        "name": "AI FAQ Generator",
        "description": "Generate schema-friendly customer FAQs answering objections, pricing, and onboarding.",
        "category": "Strategy & Sales",
        "icon": "HelpCircle",
        "default_tone": "informative",
        "is_premium": False,
        "is_active": True
    },
    {
        "id": 17,
        "slug": "cta-generator",
        "name": "AI Call-to-Action Generator",
        "description": "High-converting CTAs for buttons, email sign-offs, landing pages, and lead magnets.",
        "category": "Strategy & Sales",
        "icon": "Zap",
        "default_tone": "persuasive",
        "is_premium": False,
        "is_active": True
    },
    {
        "id": 18,
        "slug": "similarity-checker",
        "name": "Content Similarity Checker",
        "description": "Compare two texts for semantic similarity, overlapping phrasing, and originality score.",
        "category": "Optimization",
        "icon": "GitCompare",
        "default_tone": "analytical",
        "is_premium": False,
        "is_active": True
    }
]

@router.get("", response_model=List[TemplateResponse])
def get_templates():
    """Retrieve all available content generation tools and templates."""
    return [TemplateResponse(**t) for t in PRESET_TEMPLATES]
