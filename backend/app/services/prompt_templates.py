"""
Prompt Templates System for OmniGen AI Content Generator.
Modular templates for 18 specialized AI tools supporting flawless English and authentic Bangla (বাংলা).
"""
from typing import Dict, Any, Tuple, Optional

# System instruction templates enforcing role, quality standards, and language rules
SYSTEM_INSTRUCTIONS = {
    "English": (
        "You are OmniGen AI, an elite enterprise-grade content generation and copy intelligence engine. "
        "Your mission is to craft exceptional, high-converting, publication-ready copy with flawless grammar, "
        "impeccable structure, rich vocabulary, and sharp strategic thinking. Never output fluff or generic filler. "
        "Always follow the exact requested Markdown formatting structure."
    ),
    "Bangla": (
        "আপনি OmniGen AI, একটি উন্নত এআই কনটেন্ট ও কপিরাইটিং বিশেষজ্ঞ ইঞ্জিন। "
        "আপনার দায়িত্ব হলো অত্যন্ত প্রাঞ্জল, নির্ভুল ও মানসম্মত বাংলায় (চলিত বা প্রাসঙ্গিক প্রমিত ভাষা) চমৎকার কনটেন্ট তৈরি করা। "
        "কখনও কোনো যান্ত্রিক বা দুর্বল অনুবাদ ব্যবহার করবেন না। ব্যাকরণগতভাবে নিখুঁত, অর্থপূর্ণ এবং প্রাসঙ্গিক শব্দভাণ্ডার "
        "দিয়ে প্রফেশনাল মানের আউটপুট তৈরি করুন। অবশ্যই নির্দিষ্ট করা প্রতিটি মার্কডাউন ফরম্যাট কঠোরভাবে মেনে চলুন।"
    )
}

LANGUAGE_PROMPT_DIRECTIVES = {
    "English": "CRITICAL: The entire response must be written in professional, natural, grammatically impeccable English.",
    "Bangla": "CRITICAL: The entire response must be written 100% in natural, fluent Bengali (বাংলা). Use correct Bengali spelling, grammar, and culturally authentic idioms. Do NOT mix broken transliterated phrases."
}


def get_language_directive(language: Optional[str]) -> Tuple[str, str, bool]:
    """Returns (lang_name, directive_text, is_bangla)"""
    is_bangla = (language or "").strip().lower() in ["bangla", "bengali", "bn", "বাংলা"]
    lang_name = "Bangla" if is_bangla else "English"
    directive = LANGUAGE_PROMPT_DIRECTIVES[lang_name]
    return lang_name, directive, is_bangla


# =========================================================================
# 1. CORE CREATION TOOLS (5 TOOLS)
# =========================================================================

def build_blog_prompt(data: Dict[str, Any], language: str = "English") -> Tuple[str, str, str]:
    lang_name, lang_directive, is_b = get_language_directive(language)
    topic = data.get("topic") or data.get("title") or "General Subject"
    length_guide = {
        "short": "approx 500-600 words, concise and punchy" if not is_b else "প্রায় ৫০০-৬০০ শব্দ, সংক্ষিপ্ত ও তথ্যবহুল",
        "medium": "approx 900-1100 words, balanced and thorough" if not is_b else "প্রায় ৯০০-১১০০ শব্দ, সুষম ও বিস্তারিত",
        "long": "approx 1600-2000 words, deep-dive authority piece" if not is_b else "প্রায় ১৬০০-২০০০ শব্দ, বিশদ গাইড"
    }.get((data.get("content_length") or "medium").lower(), "approx 1000 words")

    keywords_list = data.get("keywords") or []
    keywords_str = ", ".join(keywords_list) if keywords_list else "Relevant search keywords"
    tone = data.get("tone") or ("Professional, engaging and authoritative" if not is_b else "পেশাদার, তথ্যবহুল ও আকর্ষণীয়")
    audience = data.get("target_audience") or ("General professionals and interested readers" if not is_b else "সাধারণ পাঠক ও পেশাজীবী")

    prompt = f"""Create an exceptional, publication-ready, SEO-optimized blog article on: "{topic}".

Parameters:
- Content Length: {length_guide}
- Tone of Voice: {tone}
- Target Audience: {audience}
- Primary Keywords to incorporate naturally: {keywords_str}
- Language: {lang_name}

Required Output Markdown Structure:
# [SEO-Optimized Engaging Headline]

**Target SEO Keywords:** [Primary and secondary LSI keywords]

## Introduction
[Hook the reader with a compelling opening, state the central challenge, and outline the article's value proposition]

## [Section 1: In-Depth Foundation & Core Concepts]
[Substantive body paragraphs with concrete insights and analytical depth]

## [Section 2: Practical Strategies & Methodologies]
[Actionable explanations, step-by-step guidance, or framework]

## [Section 3: Real-World Applications & Expert Tips]
[Key strategies, pro tips, common mistakes to avoid]

## Conclusion
[Synthesize key takeaways and deliver a memorable closing call-to-action]

{lang_directive}"""

    derived_title = f"ব্লগ: {topic}" if is_b else f"Blog: {topic}"
    return prompt, SYSTEM_INSTRUCTIONS[lang_name], derived_title


def build_email_prompt(data: Dict[str, Any], language: str = "English") -> Tuple[str, str, str]:
    lang_name, lang_directive, is_b = get_language_directive(language)
    purpose = data.get("email_purpose") or data.get("title") or data.get("prompt") or "General Communication"
    recipient = data.get("recipient") or ("Valued Client / Colleague" if not is_b else "সম্মানিত গ্রাহক / পেশাজীবী")
    tone = data.get("tone") or ("Professional, persuasive and clear" if not is_b else "মার্জিত, পেশাদার ও বিশ্বাসযোগ্য")
    length = data.get("content_length") or "medium"

    prompt = f"""Write a high-converting, professional email for the following purpose: "{purpose}".

Parameters:
- Target Recipient: {recipient}
- Tone of Voice: {tone}
- Length: {length}
- Language: {lang_name}

Required Output Markdown Structure:
**Subject Line:** [High open-rate, click-worthy subject line]
**Preview Text:** [Engaging 1-sentence preheader]

---

**Email Body:**
[Salutation tailored to {recipient}]

[Opening hook clearly stating the purpose of reaching out]

[Core message, value proposition, proposal details, or inquiry]

[Clear, low-friction Call-to-Action (CTA)]

[Professional closing sign-off and placeholder signature block]

{lang_directive}"""

    derived_title = f"ইমেইল: {purpose}" if is_b else f"Email: {purpose}"
    return prompt, SYSTEM_INSTRUCTIONS[lang_name], derived_title


def build_caption_prompt(data: Dict[str, Any], language: str = "English") -> Tuple[str, str, str]:
    lang_name, lang_directive, is_b = get_language_directive(language)
    topic = data.get("topic") or data.get("title") or data.get("prompt") or "Social Campaign"
    platform = data.get("social_platform") or "Instagram"
    count = data.get("caption_count") or 3
    tone = data.get("tone") or ("Catchy, engaging, and modern" if not is_b else "আকর্ষণীয় ও প্রাণবন্ত")

    prompt = f"""Generate {count} distinct, high-engagement viral caption options optimized specifically for {platform}.

Parameters:
- Topic / Campaign: {topic}
- Platform: {platform}
- Tone of Voice: {tone}
- Language: {lang_name}

For EACH of the {count} caption options, provide:
1. Hook (Scroll-stopping opening line)
2. Body copy (Clean paragraph spacing with tasteful platform-native emojis)
3. Call-to-Action (CTA e.g. comment below, share, tap link in bio)
4. 6-8 targeted hashtags tailored to {platform}

Format as:
### Option 1: [Angle / Theme]
[Caption text]

### Option 2: [Angle / Theme]
...

{lang_directive}"""

    derived_title = f"{platform} ক্যাপশন: {topic}" if is_b else f"{platform} Captions: {topic}"
    return prompt, SYSTEM_INSTRUCTIONS[lang_name], derived_title


def build_rewrite_prompt(data: Dict[str, Any], language: str = "English") -> Tuple[str, str, str]:
    lang_name, lang_directive, is_b = get_language_directive(language)
    original = data.get("original_content") or data.get("prompt") or ""
    style = data.get("rewrite_style") or data.get("tone") or ("Professional & Polished" if not is_b else "পরিশীলিত ও প্রাঞ্জল")

    prompt = f"""Rewrite, elevate, and transform the following text into an exceptional version.

Desired Style: {style}
Language: {lang_name}

Original Text:
\"\"\"
{original}
\"\"\"

Required Output Structure:
## ✍️ Rewritten Version ({style})
[Provide the complete, refined rewritten text. Eliminate passive voice, enhance vocabulary, improve pacing and clarity while preserving the original core message.]

## 🚀 Key Improvements Made
- **Clarity & Flow:** [Brief explanation of structural improvements]
- **Tone Alignment:** [How the {style} tone was achieved]
- **Vocabulary & Impact:** [Specific phrasing enhancements]

{lang_directive}"""

    short_orig = original[:30] + "..." if len(original) > 30 else original
    derived_title = f"পুনর্লিখন: {style}" if is_b else f"Rewrite: {style} ({short_orig})"
    return prompt, SYSTEM_INSTRUCTIONS[lang_name], derived_title


def build_summarizer_prompt(data: Dict[str, Any], language: str = "English") -> Tuple[str, str, str]:
    lang_name, lang_directive, is_b = get_language_directive(language)
    source_text = data.get("long_text") or data.get("prompt") or ""
    summary_format = data.get("summary_length") or "Key Points"

    prompt = f"""Analyze and summarize the following content with precision and clarity.

Target Format: {summary_format}
Language: {lang_name}

Source Text:
\"\"\"
{source_text}
\"\"\"

Required Output Structure:
## 📌 Executive Summary
[High-level overview capturing the central thesis, facts, and conclusions]

## 🔑 Key Points & Critical Takeaways
- [Core takeaway 1]
- [Core takeaway 2]
- [Core takeaway 3]
- [Core takeaway 4]
- [Core takeaway 5]

## 💡 Practical Takeaway & Next Steps
[Essential final thought, significance, or actionable impact]

{lang_directive}"""

    derived_title = "সারাংশ" if is_b else "Executive Summary"
    return prompt, SYSTEM_INSTRUCTIONS[lang_name], derived_title


# =========================================================================
# 2. ADVANCED AI TOOLS (13 TOOLS)
# =========================================================================

def build_keyword_prompt(data: Dict[str, Any], language: str = "English") -> Tuple[str, str, str]:
    lang_name, lang_directive, is_b = get_language_directive(language)
    niche = data.get("seed_keywords") or data.get("topic") or "General Business"
    market = data.get("target_market") or "Global"

    prompt = f"""Conduct comprehensive SEO keyword research for: "{niche}".
Target Market/Region: {market}
Language: {lang_name}

Required Output Markdown Structure:
## 🎯 Primary Focus Keywords (High Volume & Core Intent)
- [Keyword] — (Search Intent: Commercial / Informational / Transactional)

## 🔍 High-Intent Long-Tail Keywords (Low Competition, High Conversion)
- [Long-tail keyword phrase]

## ❓ Questions People Ask (Featured Snippet Opportunities)
- [Search question 1]
- [Search question 2]
- [Search question 3]

## 🏷️ LSI & Semantic Related Terms
- [Semantic cluster terms]

## 💡 Content Strategy Recommendation
[Actionable strategic advice on deploying these keywords in titles, headers, and meta tags for maximum search ranking]

{lang_directive}"""

    derived_title = f"কি-ওয়ার্ড: {niche}" if is_b else f"Keywords: {niche}"
    return prompt, SYSTEM_INSTRUCTIONS[lang_name], derived_title


def build_seo_optimizer_prompt(data: Dict[str, Any], language: str = "English") -> Tuple[str, str, str]:
    lang_name, lang_directive, is_b = get_language_directive(language)
    kw = data.get("target_keyword") or "SEO Optimization"
    content = data.get("existing_content") or data.get("prompt") or ""

    prompt = f"""Analyze and optimize the following content for Target Keyword: "{kw}".
Language: {lang_name}

Existing Content:
\"\"\"
{content}
\"\"\"

Required Output Structure:
## 📊 SEO Score & Quick Audit
- **Estimated SEO Score:** [Score / 100]
- **Keyword Density & Placement:** [Evaluation of {kw}]
- **Readability & Pacing:** [Grade]

## 🏷️ Optimized Meta Data
- **Recommended SEO Title (50-60 chars):** [Title incorporating "{kw}"]
- **Meta Description (150-160 chars):** [Compelling snippet with keyword and CTA]

## 🏗️ Heading Architecture Recommendations
- **Recommended H1:** [Optimized main heading]
- **Recommended H2s / H3s:** [Subheading enhancements incorporating LSI keywords]

## ✍️ Optimized & Elevated Content Version
[Provide the rewritten, fully optimized content with seamless keyword integration]

{lang_directive}"""

    derived_title = f"SEO অপ্টিমাইজেশন: {kw}" if is_b else f"SEO Optimization: {kw}"
    return prompt, SYSTEM_INSTRUCTIONS[lang_name], derived_title


def build_grammar_checker_prompt(data: Dict[str, Any], language: str = "English") -> Tuple[str, str, str]:
    lang_name, lang_directive, is_b = get_language_directive(language)
    text = data.get("original_content") or data.get("grammar_text") or data.get("prompt") or ""
    level = data.get("correction_level") or "Standard"

    prompt = f"""Analyze, correct, and polish the following text.
Strictness Level: {level}
Language: {lang_name}

Input Text:
\"\"\"
{text}
\"\"\"

Required Output Structure:
## ✅ Flawless Corrected Version
[Provide the complete corrected text with impeccable grammar, syntax, punctuation, and flow]

## 🔍 Detailed Error Breakdown & Corrections
- **Original:** "[Error snippet]" → **Correction:** "[Correct snippet]" *(Rule / Explanation)*

## 💡 Vocabulary & Tone Suggestions
[Suggestions to make the phrasing even more impactful]

{lang_directive}"""

    short_t = text[:30] + "..." if len(text) > 30 else text
    derived_title = f"ব্যাকরণ যাচাই: {short_t}" if is_b else f"Grammar Check: {short_t}"
    return prompt, SYSTEM_INSTRUCTIONS[lang_name], derived_title


def build_tone_changer_prompt(data: Dict[str, Any], language: str = "English") -> Tuple[str, str, str]:
    lang_name, lang_directive, is_b = get_language_directive(language)
    original = data.get("original_content") or data.get("tone_text") or data.get("prompt") or ""
    target_tone = data.get("target_tone") or data.get("tone") or "Professional"

    prompt = f"""Transform the voice and tone of the following text completely to: "{target_tone}".
Language: {lang_name}

Original Text:
\"\"\"
{original}
\"\"\"

Required Output Structure:
## 🎭 Transformed Copy ({target_tone} Tone)
[Complete rewritten copy embodying the {target_tone} voice while preserving 100% of underlying facts and message]

## ⚡ Stylistic Breakdown
- **Emotional Hooks & Word Choice:** [Specific vocabulary used to project {target_tone}]
- **Pacing & Cadence:** [Sentence length and flow adjustments]

{lang_directive}"""

    derived_title = f"টোন পরিবর্তন: {target_tone}" if is_b else f"Tone Shift to {target_tone}"
    return prompt, SYSTEM_INSTRUCTIONS[lang_name], derived_title


def build_title_generator_prompt(data: Dict[str, Any], language: str = "English") -> Tuple[str, str, str]:
    lang_name, lang_directive, is_b = get_language_directive(language)
    topic = data.get("topic") or data.get("title") or data.get("prompt") or "Content"
    style = data.get("headline_style") or "High CTR & Curiosity"
    platform = data.get("headline_platform") or "Blog & Web"

    prompt = f"""Generate 10 magnetic, high-CTR headlines for: "{topic}".
Platform: {platform}
Style Preference: {style}
Language: {lang_name}

Required Output Structure:
## 🚀 10 High-Converting Headlines (Ranked by Click Potential)
1. **[Curiosity Gap]:** [Headline]
2. **[Direct Benefit]:** [Headline]
3. **[How-To / Guide]:** [Headline]
4. **[Listicle / Numbers]:** [Headline]
5. **[Contrarian / Provocative]:** [Headline]
6. **[Authority / Case Study]:** [Headline]
7. **[Urgency / FOMO]:** [Headline]
8. **[Question Based]:** [Headline]
9. **[SEO Focused]:** [Headline]
10. **[Storytelling Hook]:** [Headline]

## 💡 Headline Optimization Tip
[Actionable recommendation for A/B testing these headlines on {platform}]

{lang_directive}"""

    derived_title = f"শিরোনাম: {topic}" if is_b else f"Headlines: {topic}"
    return prompt, SYSTEM_INSTRUCTIONS[lang_name], derived_title


def build_hashtag_prompt(data: Dict[str, Any], language: str = "English") -> Tuple[str, str, str]:
    lang_name, lang_directive, is_b = get_language_directive(language)
    topic = data.get("hashtag_niche") or data.get("topic") or "Trending"
    platform = data.get("social_platform") or "Instagram"
    strategy = data.get("hashtag_strategy") or "Balanced Mix"

    prompt = f"""Generate a high-converting 30-hashtag cluster for: "{topic}" on {platform}.
Strategy: {strategy}
Language: {lang_name}

Required Output Structure:
## 🔥 High-Reach & Viral Hashtags (Top Tier Exposure)
[8 broad reach hashtags]

## 🎯 Niche Community & Industry Specific (High Engagement)
[12 targeted community hashtags]

## 💎 Low-Competition Hidden Gems (High Rank Potential)
[10 low-competition hashtags]

## 📋 One-Click Copy Cluster
[All 30 hashtags combined into a single, clean copyable block]

{lang_directive}"""

    derived_title = f"হ্যাশট্যাগ: {topic} ({platform})" if is_b else f"Hashtags: {topic} ({platform})"
    return prompt, SYSTEM_INSTRUCTIONS[lang_name], derived_title


def build_product_description_prompt(data: Dict[str, Any], language: str = "English") -> Tuple[str, str, str]:
    lang_name, lang_directive, is_b = get_language_directive(language)
    p_name = data.get("product_name") or data.get("title") or "New Product"
    p_specs = data.get("product_features") or data.get("prompt") or "High quality item"
    platform = data.get("sales_platform") or "Shopify"
    audience = data.get("target_audience") or "Target Consumers"

    prompt = f"""Write an irresistible, benefits-driven e-commerce product description for: "{p_name}".
Sales Platform: {platform}
Target Audience: {audience}
Specifications & Features: {p_specs}
Language: {lang_name}

Required Output Structure:
# {p_name}
**[Captivating, Emotion-Driven Sub-Headline]**

## 🌟 The Experience / Problem-Solution Hook
[Relatable hook connecting customer desires with the transformative value of {p_name}]

## ✨ Key Benefits & Features
- **[Benefit 1]:** [Feature explanation and user payoff]
- **[Benefit 2]:** [Feature explanation and user payoff]
- **[Benefit 3]:** [Feature explanation and user payoff]

## 📋 Specifications & What's Included
[Bulleted technical highlights and package contents]

## 🛒 Call to Purchase
[Compelling, friction-reducing closing CTA with confidence-boosting trigger]

{lang_directive}"""

    derived_title = f"পণ্য বিবরণী: {p_name}" if is_b else f"Product: {p_name}"
    return prompt, SYSTEM_INSTRUCTIONS[lang_name], derived_title


def build_video_script_prompt(data: Dict[str, Any], language: str = "English") -> Tuple[str, str, str]:
    lang_name, lang_directive, is_b = get_language_directive(language)
    topic = data.get("video_topic") or data.get("topic") or "Engaging Topic"
    v_format = data.get("video_format") or "Reels / Shorts (60s)"
    tone = data.get("tone") or "Entertaining, fast-paced and clear"
    audience = data.get("target_audience") or "Social Media Viewers"

    prompt = f"""Write a complete viral video script for: "{topic}".
Format: {v_format}
Target Audience: {audience}
Tone: {tone}
Language: {lang_name}

Required Output Structure:
# Video Script: {topic} ({v_format})

## ⚡ 0-5s Hook (Visual & Voiceover)
- **Visual Action:** [Camera angle, on-screen text banner, dynamic gesture]
- **Voiceover:** [First 5-second sentence that halts the scroll]

## 🎬 Body Points & Sequence
- **[Scene 1]:** [Visual Cue] / **Audio:** [Dialogue or Voiceover]
- **[Scene 2]:** [Visual Cue] / **Audio:** [Dialogue or Voiceover]
- **[Scene 3]:** [Visual Cue] / **Audio:** [Dialogue or Voiceover]

## 🎯 Climax & Resolution
[Main reveal, punchline, or core lesson]

## 🔔 Outro & Call-to-Action
- **Visual:** [End screen, pointer gesture]
- **Audio:** [High-conversion follow, subscribe, or comment prompt]

{lang_directive}"""

    derived_title = f"ভিডিও স্ক্রিপ্ট: {topic}" if is_b else f"Script: {topic} ({v_format})"
    return prompt, SYSTEM_INSTRUCTIONS[lang_name], derived_title


def build_translate_improve_prompt(data: Dict[str, Any], language: str = "English") -> Tuple[str, str, str]:
    lang_name, lang_directive, is_b = get_language_directive(language)
    source = data.get("original_content") or data.get("translate_text") or data.get("prompt") or ""
    direction = data.get("translation_direction") or ("Bangla to English" if is_b else "English to Bangla")
    nuance = data.get("translation_nuance") or "Conversational & Natural"

    prompt = f"""You are a master bilingual linguist and literary translator specializing in English and Bengali (Bangla).
Translate, elevate, and refine the following text.

Translation Direction: {direction}
Style / Nuance: {nuance}

Source Text:
\"\"\"
{source}
\"\"\"

Required Output Structure:
## 🌐 1. Accurate & Natural Translation
[Provide a culturally authentic, grammatically flawless translation strictly according to direction: {direction}]

## ✨ 2. Elevated & Polished Alternative
[A refined, professional version with enhanced rhetorical power, idiomatic fluency, and vocabulary]

## 📚 3. Vocabulary & Cultural Nuance Notes
- [Key term 1]: [Explanation of cultural or semantic nuances]
- [Key term 2]: [Rationale behind the chosen translation]

Ensure pristine quality in both English and Bengali."""

    derived_title = f"অনুবাদ ({direction})" if is_b else f"Translation ({direction})"
    target_sys_lang = "Bangla" if is_b or "to Bangla" in direction else "English"
    return prompt, SYSTEM_INSTRUCTIONS[target_sys_lang], derived_title


def build_content_ideas_prompt(data: Dict[str, Any], language: str = "English") -> Tuple[str, str, str]:
    lang_name, lang_directive, is_b = get_language_directive(language)
    niche = data.get("content_niche") or data.get("topic") or "Digital Business"
    goal = data.get("content_goal") or "Brand Awareness & Reach"

    prompt = f"""Brainstorm 10 strategic, high-performing content concepts for Niche: "{niche}".
Primary Marketing Goal: {goal}
Language: {lang_name}

Required Output Structure:
## 💡 10 Strategic Content Concepts for {niche}

1. **[Idea Title & Hook]**
   - **Recommended Format:** [Blog / Reel / Carousel / YouTube]
   - **The Creative Angle:** [Why this concept engages the audience]
   - **Target Emotion / Payoff:** [Curiosity / Education / Inspiration]

2. **[Idea Title & Hook]**
   ... (Provide all 10 concepts)

## 🎯 Organic Distribution Strategy
[1 actionable recommendation for repurposing these concepts across multiple platforms]

{lang_directive}"""

    derived_title = f"কনটেন্ট আইডিয়া: {niche}" if is_b else f"Content Ideas: {niche}"
    return prompt, SYSTEM_INSTRUCTIONS[lang_name], derived_title


def build_faq_prompt(data: Dict[str, Any], language: str = "English") -> Tuple[str, str, str]:
    lang_name, lang_directive, is_b = get_language_directive(language)
    topic = data.get("faq_topic") or data.get("topic") or "Product or Service"
    count = data.get("faq_count") or 6

    prompt = f"""Generate {count} comprehensive, schema-friendly FAQs addressing key customer objections for: "{topic}".
Language: {lang_name}

Required Output Structure:
## ❓ Frequently Asked Questions: {topic}

### Q1: [Customer objection or common inquiry]
**Answer:** [Concise, authoritative, reassuring response]

### Q2: [Pricing / Delivery / Security / Refund question]
**Answer:** [Direct and transparent answer]

... (Provide all {count} FAQs)

## 📌 Implementation Tip
[How to leverage FAQ schema markup for Google Search Rich Snippets]

{lang_directive}"""

    derived_title = f"সাধারণ প্রশ্নাবলি (FAQ): {topic}" if is_b else f"FAQs: {topic}"
    return prompt, SYSTEM_INSTRUCTIONS[lang_name], derived_title


def build_cta_prompt(data: Dict[str, Any], language: str = "English") -> Tuple[str, str, str]:
    lang_name, lang_directive, is_b = get_language_directive(language)
    offer = data.get("cta_offer") or data.get("topic") or "Exclusive Product"
    goal = data.get("cta_goal") or "Buy / Order Now"

    prompt = f"""Generate 12 high-converting Call-to-Actions (CTAs) for Offer: "{offer}".
Target Action Goal: {goal}
Language: {lang_name}

Required Output Structure:
## 🔘 1. High-Click Button Text (1-4 Words)
- [Button 1]
- [Button 2]
- [Button 3]

## ✍️ 2. One-Sentence Closing CTAs (For Landing Pages & Articles)
- [Sentence 1]
- [Sentence 2]
- [Sentence 3]

## 📩 3. Conversational Email P.S. Closers
- [P.S. 1]
- [P.S. 2]
- [P.S. 3]

## ⏰ 4. Scarcity & Urgency Driven CTAs
- [Urgency CTA 1]
- [Urgency CTA 2]
- [Urgency CTA 3]

{lang_directive}"""

    derived_title = f"কল টু অ্যাকশন (CTA): {offer}" if is_b else f"CTAs: {offer}"
    return prompt, SYSTEM_INSTRUCTIONS[lang_name], derived_title


def build_similarity_checker_prompt(data: Dict[str, Any], language: str = "English") -> Tuple[str, str, str]:
    lang_name, lang_directive, is_b = get_language_directive(language)
    text_a = data.get("text_a") or data.get("original_content") or ""
    text_b = data.get("text_b") or data.get("prompt") or ""

    prompt = f"""Analyze and compare the following two texts for semantic similarity, duplicate phrasing, and originality.
Language of Analysis: {lang_name}

Text A (Original / Source):
\"\"\"
{text_a}
\"\"\"

Text B (Comparison Text):
\"\"\"
{text_b}
\"\"\"

Required Output Structure:
## 📊 Similarity Score: [Estimated Percentage % (0-100%)]
**Originality Assessment:** [High / Moderate / Low / Near-Identical]

## 🔍 Semantic & Structural Analysis
- **Core Conceptual Overlap:** [Assessment of shared themes and ideas]
- **Paraphrasing vs Direct Phrasing:** [Analysis of whether phrases were lightly spun or independently articulated]

## 📋 Overlapping Passages & Keywords
[List matching phrases or heavy similarities found in both texts]

## 💡 Recommendation for Complete Differentiation
[Specific guidance to make Text B 100% unique and original]

{lang_directive}"""

    derived_title = "কনটেন্ট সাদৃশ্য বিশ্লেষণ" if is_b else "Content Similarity Analysis"
    return prompt, SYSTEM_INSTRUCTIONS[lang_name], derived_title


# =========================================================================
# CENTRAL TEMPLATE REGISTRY
# =========================================================================

PROMPT_BUILDERS = {
    # Core Tools
    "blog-generator": build_blog_prompt,
    "blog-post": build_blog_prompt,
    "email-generator": build_email_prompt,
    "caption-generator": build_caption_prompt,
    "content-rewrite": build_rewrite_prompt,
    "summarizer": build_summarizer_prompt,
    # Advanced Tools
    "keyword-generator": build_keyword_prompt,
    "seo-optimizer": build_seo_optimizer_prompt,
    "grammar-checker": build_grammar_checker_prompt,
    "tone-changer": build_tone_changer_prompt,
    "title-generator": build_title_generator_prompt,
    "headline-generator": build_title_generator_prompt,
    "hashtag-generator": build_hashtag_prompt,
    "product-description": build_product_description_prompt,
    "video-script": build_video_script_prompt,
    "translate-improve": build_translate_improve_prompt,
    "translator-improver": build_translate_improve_prompt,
    "translate": build_translate_improve_prompt,
    "content-ideas": build_content_ideas_prompt,
    "faq-generator": build_faq_prompt,
    "cta-generator": build_cta_prompt,
    "similarity-checker": build_similarity_checker_prompt,
}


def get_prompt_for_feature(
    feature_slug: str,
    payload: Dict[str, Any],
    language: Optional[str] = "English"
) -> Tuple[str, str, str]:
    """
    Retrieves the prompt text, system instruction, and derived title for any AI tool.
    Returns: (prompt_text, system_instruction, derived_title)
    """
    slug_key = (feature_slug or "").strip().lower()
    builder = PROMPT_BUILDERS.get(slug_key)
    
    if builder:
        return builder(payload, language=language or "English")

    # Generic Fallback
    lang_name, lang_directive, is_b = get_language_directive(language)
    title = payload.get("title") or payload.get("topic") or feature_slug
    user_prompt = payload.get("prompt") or ""
    prompt_text = f"Generate exceptional, professional content for {feature_slug} regarding '{title}'.\nDetails:\n{user_prompt}\n\n{lang_directive}"
    return prompt_text, SYSTEM_INSTRUCTIONS[lang_name], title
