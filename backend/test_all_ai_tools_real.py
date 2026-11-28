import sys
import os
import asyncio
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.core.database import SessionLocal
from app.models.user import User
from app.models.content import GeneratedContent
from app.schemas.content import ContentGenerateRequest
from app.api.v1.endpoints.content import generate_content_endpoint

TOOLS_TO_TEST = [
    {
        "content_type": "blog-generator",
        "topic": "Future of AI in Web Development",
        "keywords": ["AI", "WebDev", "FastAPI"],
        "tone": "Professional",
        "content_length": "short",
        "language": "English"
    },
    {
        "content_type": "email-generator",
        "email_purpose": "Product launch announcement for SaaS platform",
        "recipient": "Enterprise Customers",
        "tone": "Professional",
        "language": "English"
    },
    {
        "content_type": "caption-generator",
        "topic": "Tech conference keynote highlight",
        "social_platform": "Instagram",
        "caption_count": 2,
        "language": "English"
    },
    {
        "content_type": "content-rewrite",
        "original_content": "We need to fix bugs fast to make users satisfied with software quality.",
        "rewrite_style": "Executive & Polished",
        "language": "English"
    },
    {
        "content_type": "summarizer",
        "long_text": "OmniGen AI is a full-stack SaaS platform utilizing FastAPI, React, and Gemini AI. It enables automated bilingual copy creation across eighteen distinct tools.",
        "summary_length": "Key Points",
        "language": "English"
    },
    {
        "content_type": "keyword-generator",
        "seed_keywords": "AI content marketing SaaS",
        "target_market": "Global Tech",
        "language": "English"
    },
    {
        "content_type": "seo-optimizer",
        "target_keyword": "ai copywriting platform",
        "existing_content": "Our copywriting platform uses AI to help teams generate content rapidly.",
        "language": "English"
    },
    {
        "content_type": "grammar-checker",
        "original_content": "The team are working very hardly on their new feature release yesterday.",
        "correction_level": "Standard",
        "language": "English"
    },
    {
        "content_type": "tone-changer",
        "original_content": "Send me the files right now before I get upset.",
        "target_tone": "Diplomatic & Polite",
        "language": "English"
    },
    {
        "content_type": "title-generator",
        "topic": "10 Productivity Hacks for Remote Developers",
        "headline_style": "High CTR",
        "language": "English"
    },
    {
        "content_type": "hashtag-generator",
        "hashtag_niche": "Artificial Intelligence SaaS",
        "social_platform": "LinkedIn",
        "language": "English"
    },
    {
        "content_type": "product-description",
        "product_name": "UltraFit Smart Fitness Band",
        "product_features": "OLED display, 14-day battery, sleep tracking, waterproof",
        "sales_platform": "Shopify",
        "language": "English"
    },
    {
        "content_type": "video-script",
        "video_topic": "3 AI Tools Every Programmer Should Know",
        "video_format": "Reels / Shorts (60s)",
        "language": "English"
    },
    {
        "content_type": "translate-improve",
        "original_content": "Modern technology brings people together and accelerates innovation across the globe.",
        "translation_direction": "English to Bangla",
        "translation_nuance": "Conversational & Natural",
        "language": "Bangla"
    },
    {
        "content_type": "content-ideas",
        "content_niche": "Cloud Architecture & DevOps",
        "content_goal": "Lead Generation",
        "language": "English"
    },
    {
        "content_type": "faq-generator",
        "faq_topic": "OmniGen AI SaaS Subscription & Credits",
        "faq_count": 3,
        "language": "English"
    },
    {
        "content_type": "cta-generator",
        "cta_offer": "Start your free 14-day trial with 50 AI credits",
        "cta_goal": "Sign Up",
        "language": "English"
    },
    {
        "content_type": "similarity-checker",
        "text_a": "Artificial intelligence automates repetitive development tasks.",
        "text_b": "AI technology assists developers by handling redundant everyday duties.",
        "language": "English"
    },
    {
        "content_type": "blog-generator",
        "topic": "কৃত্রিম বুদ্ধিমত্তা ও আধুনিক সফটওয়্যার ইঞ্জিনিয়ারিং",
        "keywords": ["এআই", "প্রযুক্তি", "সফটওয়্যার"],
        "tone": "Professional",
        "content_length": "short",
        "language": "Bangla"
    }
]

async def run_suite():
    print("=" * 70)
    print("STARTING REAL GEMINI AI GENERATION TEST SUITE FOR ALL TOOLS")
    print("=" * 70)

    db = SessionLocal()
    try:
        admin_user = db.query(User).filter(User.email == "abusayeedt202@gmail.com").first()
        assert admin_user is not None, "Admin user abusayeedt202@gmail.com not found!"
        
        # Test user for credit deduction check
        normal_user = db.query(User).filter(User.email == "regular_tester@example.com").first()
        if not normal_user:
            normal_user = User(
                email="regular_tester@example.com",
                name="Regular Tester",
                password_hash="dummy_hash",
                role="user",
                credits=100,
                is_active=True
            )
            db.add(normal_user)
            db.commit()
            db.refresh(normal_user)
        else:
            normal_user.credits = 100
            db.commit()

        initial_admin_credits = admin_user.credits
        initial_user_credits = normal_user.credits
        print(f"[*] Admin starting credits: {initial_admin_credits} (Should be UNLIMITED / never deducted)")
        print(f"[*] Standard user starting credits: {initial_user_credits} (Should be deducted by tool cost)")

        content_count_before = db.query(GeneratedContent).count()

        passed_tools = 0
        for idx, tool_data in enumerate(TOOLS_TO_TEST, 1):
            tool_name = tool_data["content_type"]
            lang = tool_data.get("language", "English")
            print(f"\n[{idx}/{len(TOOLS_TO_TEST)}] Testing Tool: '{tool_name}' ({lang})...")

            req = ContentGenerateRequest(**tool_data)
            
            # Execute generation endpoint (as admin)
            res = await generate_content_endpoint(req=req, current_user=admin_user, db=db)
            
            # Validations
            assert res is not None, f"No response for {tool_name}"
            assert res.generated_content and len(res.generated_content.strip()) > 30, f"Generated content too short for {tool_name}"
            assert res.word_count > 5, f"Word count too low for {tool_name}: {res.word_count}"
            assert res.id == 0, f"Transient generation should have id=0 (not auto-saved to DB)"
            
            print(f"  [SUCCESS] Generated {res.word_count} words | Preview: {res.generated_content.strip()[:65].replace(chr(10), ' ')}...")
            passed_tools += 1
            # Respect Google Gemini Free Tier 15 RPM limit with 4.5s pacing
            if idx < len(TOOLS_TO_TEST):
                await asyncio.sleep(4.5)

        # Check that admin credits were NOT deducted
        db.refresh(admin_user)
        assert admin_user.credits == initial_admin_credits, f"Admin credits changed: {admin_user.credits} != {initial_admin_credits}"
        print(f"\n[*] Admin credit protection verified: {admin_user.credits} unchanged [PASS]")

        # Now test credit deduction on standard user with 1 generation
        print("\n[*] Testing credit deduction on standard user...")
        tool_cost_test = TOOLS_TO_TEST[0]
        req_user = ContentGenerateRequest(**tool_cost_test)
        res_user = await generate_content_endpoint(req=req_user, current_user=normal_user, db=db)
        db.refresh(normal_user)
        assert normal_user.credits < initial_user_credits, f"Credits were not deducted for standard user! Still {normal_user.credits}"
        print(f"  [SUCCESS] User credits decreased from {initial_user_credits} to {normal_user.credits} [PASS]")

        # Check transient requirement: generated_contents count should NOT have changed!
        content_count_after = db.query(GeneratedContent).count()
        assert content_count_before == content_count_after, f"Content was unexpectedly auto-saved! ({content_count_before} -> {content_count_after})"
        print(f"[*] Transient requirement verified: 0 records auto-saved to DB ({content_count_before} == {content_count_after}) [PASS]")

        print("\n" + "=" * 70)
        print(f">>> ALL {passed_tools} AI TOOL GENERATIONS COMPLETED SUCCESSFULLY! <<<")
        print("=" * 70)

    finally:
        db.close()

if __name__ == "__main__":
    asyncio.run(run_suite())
