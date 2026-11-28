from typing import List, Optional, Dict, Any
from datetime import datetime
from pydantic import BaseModel, Field

# --- Dashboard & Analytics ---
class AdminDashboardStats(BaseModel):
    total_users: int
    total_active_users: int
    total_blocked_users: int
    total_generated_content: int
    total_ai_requests: int
    total_favorites: int
    total_content_generated_today: int
    total_words_generated: int
    registrations_over_time: List[Dict[str, Any]]
    tool_usage_stats: List[Dict[str, Any]]
    most_used_tools: List[Dict[str, Any]]
    recent_activity: List[Dict[str, Any]]
    content_generation_activity: List[Dict[str, Any]]
    total_revenue: Optional[float] = 0.0
    pending_payments: Optional[int] = 0
    approved_payments: Optional[int] = 0
    active_subscriptions: Optional[int] = 0

class AdminAnalyticsResponse(BaseModel):
    user_growth: List[Dict[str, Any]]
    content_trends: List[Dict[str, Any]]
    tool_performance: List[Dict[str, Any]]
    language_breakdown: List[Dict[str, Any]]
    top_generating_users: List[Dict[str, Any]]

# --- Users ---
class AdminUserListItem(BaseModel):
    id: int
    name: Optional[str] = None
    email: str
    role: str
    status: str
    is_active: bool
    credits: int
    tier: str
    created_at: datetime
    total_content_count: int
    total_words: int

class AdminUserDetail(BaseModel):
    user: AdminUserListItem
    recent_contents: List[Dict[str, Any]]
    recent_logs: List[Dict[str, Any]]

# --- Content ---
class AdminContentListItem(BaseModel):
    id: int
    user_id: int
    user_name: Optional[str] = None
    user_email: str
    tool_type: str
    title: str
    input_data: Optional[str] = None
    generated_content: str
    word_count: int
    language: str
    is_favorite: bool
    created_at: datetime

# --- AI Tools ---
class AdminToolItem(BaseModel):
    id: int
    slug: str
    name: str
    description: str
    category: str
    icon: str
    is_active: bool
    is_premium: bool
    usage_count: int
    total_words: int

class AdminToolUpdate(BaseModel):
    is_active: bool
    is_premium: Optional[bool] = None

# --- Activity Logs ---
class ActivityLogResponse(BaseModel):
    id: int
    user_id: Optional[int] = None
    user_email: Optional[str] = None
    user_name: Optional[str] = None
    action: str
    description: str
    ip_address: Optional[str] = None
    created_at: datetime

# --- Settings ---
class AdminSettingsResponse(BaseModel):
    gemini_model: str
    gemini_fallback_model: str
    maintenance_mode: bool
    starter_credits: int
    max_daily_requests: int
    api_key_configured: bool

class AdminSettingsUpdate(BaseModel):
    gemini_model: Optional[str] = None
    gemini_fallback_model: Optional[str] = None
    maintenance_mode: Optional[bool] = None
    starter_credits: Optional[int] = None
    max_daily_requests: Optional[int] = None
