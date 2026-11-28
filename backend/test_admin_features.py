import os
import sys

sys.path.insert(0, os.path.abspath("."))

from fastapi.testclient import TestClient
from app.main import app

with TestClient(app) as client:
    # 1. Login as Admin
    admin_login = client.post('/api/v1/auth/login', json={
        'email': 'admin@omnigen.ai',
        'password': 'Admin123!'
    })
    assert admin_login.status_code == 200, f'Admin login failed: {admin_login.text}'
    admin_token = admin_login.json()['access_token']
    admin_h = {'Authorization': f'Bearer {admin_token}'}
    print('[OK] Admin authenticated successfully.')

    # 2. Test Dashboard Stats
    dash_res = client.get('/api/v1/admin/dashboard', headers=admin_h)
    assert dash_res.status_code == 200, dash_res.text
    d = dash_res.json()
    assert 'total_users' in d
    assert 'most_used_tools' in d
    print(f"[OK] Admin Dashboard metrics: {d['total_users']} users, {d['total_generated_content']} contents.")

    # Test direct /api/admin/dashboard route too
    direct_res = client.get('/api/admin/dashboard', headers=admin_h)
    assert direct_res.status_code == 200
    print('[OK] Direct /api/admin/dashboard route verified.')

    # 3. Test Users List
    users_res = client.get('/api/v1/admin/users?page=1&page_size=10', headers=admin_h)
    assert users_res.status_code == 200
    u_list = users_res.json()
    assert u_list['total'] > 0
    test_user_id = u_list['items'][0]['id']
    print(f"[OK] User management list: {u_list['total']} users found.")

    # 4. Test User Detail
    user_detail_res = client.get(f'/api/v1/admin/users/{test_user_id}', headers=admin_h)
    assert user_detail_res.status_code == 200
    print('[OK] User detail retrieval verified.')

    # 5. Test Tools List and Update
    tools_res = client.get('/api/v1/admin/tools', headers=admin_h)
    assert tools_res.status_code == 200
    tools = tools_res.json()
    assert len(tools) >= 18, f'Expected at least 18 tools, got {len(tools)}'
    first_tool_slug = tools[0]['slug']
    print(f"[OK] Found {len(tools)} AI tools in admin tools registry.")

    # Toggle tool off
    tog_off = client.put(f'/api/v1/admin/tools/{first_tool_slug}', headers=admin_h, json={'is_active': False})
    assert tog_off.status_code == 200
    assert tog_off.json()['is_active'] is False

    # Toggle tool back on
    tog_on = client.put(f'/api/v1/admin/tools/{first_tool_slug}', headers=admin_h, json={'is_active': True})
    assert tog_on.status_code == 200
    assert tog_on.json()['is_active'] is True
    print('[OK] AI tool activation/deactivation toggle verified.')

    # 6. Test Analytics
    analytics_res = client.get('/api/v1/admin/analytics', headers=admin_h)
    assert analytics_res.status_code == 200
    an = analytics_res.json()
    assert 'user_growth' in an
    assert 'tool_performance' in an
    print('[OK] Platform analytics curves verified.')

    # 7. Test Activity Logs
    logs_res = client.get('/api/v1/admin/activity-logs', headers=admin_h)
    assert logs_res.status_code == 200
    logs = logs_res.json()
    assert logs['total'] > 0
    print(f"[OK] System audit logs: {logs['total']} logs recorded.")

    # 8. Test Settings
    sett_res = client.get('/api/v1/admin/settings', headers=admin_h)
    assert sett_res.status_code == 200
    print('[OK] Admin settings retrieval verified.')

    # 9. Verify Regular User receives 403 Forbidden
    reg_login = client.post('/api/v1/auth/login', json={
        'email': 'demo@example.com',
        'password': 'password123'
    })
    assert reg_login.status_code == 200
    user_token = reg_login.json()['access_token']
    user_h = {'Authorization': f'Bearer {user_token}'}

    forbidden_res = client.get('/api/v1/admin/dashboard', headers=user_h)
    assert forbidden_res.status_code == 403, f'Expected 403 for non-admin, got {forbidden_res.status_code}'
    print('[OK] Regular user correctly denied access with 403 Forbidden.')

print('\n>>> ALL ADMIN BACKEND APIS & SECURITY CHECKS PASSED PERFECTLY! <<<')
