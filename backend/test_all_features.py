import os
import sys

# Ensure backend path is on sys.path
sys.path.insert(0, os.path.abspath("."))

from fastapi.testclient import TestClient
from app.main import app

tools_to_test = [
    ('blog-generator', {'topic': 'AI Automation in 2026', 'keywords': ['AI', 'Tech'], 'content_length': 'short'}),
    ('email-generator', {'email_purpose': 'Client Welcome Onboarding', 'recipient': 'Acme Corp'}),
    ('caption-generator', {'topic': 'Product Launch Coffee Mug', 'social_platform': 'Instagram', 'caption_count': 2}),
    ('content-rewrite', {'original_content': 'We make good software that works fast.', 'rewrite_style': 'Executive'}),
    ('summarizer', {'long_text': 'FastAPI is a modern web framework for Python. It is fast, easy to learn, and production-ready.', 'summary_length': 'short'}),
    ('keyword-generator', {'seed_keywords': 'Organic Coffee Beans', 'target_market': 'USA'}),
    ('seo-optimizer', {'target_keyword': 'best running shoes', 'existing_content': 'Here are top shoes for running marathon.'}),
    ('grammar-checker', {'original_content': 'Their is many reasons why we was late.'}),
    ('tone-changer', {'original_content': 'Hey, send that report now.', 'target_tone': 'Diplomatic'}),
    ('title-generator', {'topic': '10 Productivity Hacks for Remote Workers', 'headline_platform': 'Blog'}),
    ('hashtag-generator', {'hashtag_niche': 'Digital Marketing', 'social_platform': 'LinkedIn'}),
    ('product-description', {'product_name': 'Ergonomic Chair', 'product_features': 'Lumbar support, breathable mesh'}),
    ('video-script', {'video_topic': 'How to start investing with $100', 'video_format': 'Shorts'}),
    ('translate-improve', {'original_content': 'Hello, how can I help you today?', 'translation_direction': 'English to Bangla'}),
    ('content-ideas', {'content_niche': 'Cybersecurity for Small Business'}),
    ('faq-generator', {'faq_topic': 'Cloud Backup SaaS Solution', 'faq_count': 3}),
    ('cta-generator', {'cta_offer': '20% off all annual plans', 'cta_goal': 'Sign Up'}),
    ('similarity-checker', {'text_a': 'The quick brown fox jumps over the lazy dog.', 'text_b': 'A fast brown fox leaps over a sleepy dog.'})
]

with TestClient(app) as client:
    # 1. Register test user
    email = 'full_integration_test@example.com'
    reg = client.post('/api/v1/auth/register', json={'email': email, 'password': 'Password123!', 'name': 'QA Tester'})
    if reg.status_code == 201:
        token = reg.json()['access_token']
    else:
        log = client.post('/api/v1/auth/login', json={'email': email, 'password': 'Password123!'})
        token = log.json()['access_token']
    
    h = {'Authorization': f'Bearer {token}'}

    print('[TEST] Testing all 18 AI tools generation...')
    created_ids = []
    for slug, payload in tools_to_test:
        req_body = {'content_type': slug, 'language': 'English', **payload}
        res = client.post('/api/v1/content/generate', headers=h, json=req_body)
        assert res.status_code == 201, f'Failed on {slug}: {res.text}'
        data = res.json()
        assert data['id'] is not None
        assert len(data['generated_text']) > 0
        created_ids.append(data['id'])
        print(f"  [OK] Tool: {slug:22} -> Generated ID {data['id']} ({data['word_count']} words)")

    # 2. Test Stats
    stats_res = client.get('/api/v1/content/stats', headers=h)
    assert stats_res.status_code == 200
    st = stats_res.json()
    assert st['total_generated'] >= len(tools_to_test)
    assert st['total_words'] > 0
    print(f"[OK] Dashboard Stats: {st['total_generated']} items generated, {st['total_words']} total words.")

    # 3. Test History Search & Pagination
    hist_res = client.get('/api/v1/content/history?page=1&page_size=5', headers=h)
    assert hist_res.status_code == 200
    hist = hist_res.json()
    assert hist['total'] >= len(tools_to_test)
    assert len(hist['items']) == 5
    print('[OK] History pagination verified.')

    # 4. Test Favorite
    first_id = created_ids[0]
    fav_res = client.post(f'/api/v1/content/{first_id}/favorite', headers=h)
    assert fav_res.status_code == 200
    assert fav_res.json()['is_favorite'] is True

    # 5. Test Update Content
    edit_res = client.patch(f'/api/v1/content/{first_id}', headers=h, json={'title': 'Edited Title Test'})
    assert edit_res.status_code == 200
    assert edit_res.json()['title'] == 'Edited Title Test'
    print('[OK] Favorite and Edit verified.')

    # 6. Test Unfavorite
    unfav_res = client.delete(f'/api/v1/content/{first_id}/favorite', headers=h)
    assert unfav_res.status_code == 200
    assert unfav_res.json()['is_favorite'] is False

    # 7. Test Delete
    del_res = client.delete(f'/api/v1/content/{first_id}', headers=h)
    assert del_res.status_code == 204
    print('[OK] Content deletion verified.')

    # 8. Clean up user
    acc_del = client.request('DELETE', '/api/v1/auth/account', headers=h, json={'password': 'Password123!', 'confirm_text': 'DELETE'})
    assert acc_del.status_code == 200
    print('[OK] Cleaned up test user and all cascaded data.')

print('\n>>> ALL 18 AI TOOLS AND API ENDPOINTS FULLY VERIFIED IN PRODUCTION-QUALITY TEST! <<<')
