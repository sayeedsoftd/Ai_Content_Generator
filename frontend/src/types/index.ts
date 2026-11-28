export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface User {
  id: number;
  name?: string;
  email: string;
  google_id?: string;
  profile_image?: string;
  role: 'user' | 'admin';
  status?: 'active' | 'blocked';
  tier: 'free' | 'pro' | 'enterprise';
  credits: number;
  is_active: boolean;
  default_language?: string;
  default_tone?: string;
  theme_preference?: string;
  created_at: string;
  updated_at?: string;
  full_name?: string;
  avatar_url?: string;
}

export interface UpdateProfilePayload {
  name?: string;
  profile_image?: string;
  default_language?: string;
  default_tone?: string;
  theme_preference?: string;
}

export interface ChangePasswordPayload {
  current_password: string;
  new_password: string;
}

export interface DeleteAccountPayload {
  confirm_text: string;
  password?: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface GoogleAuthPayload {
  credential?: string;
  access_token?: string;
}

export interface GeneratedContent {
  id: number;
  user_id: number;
  tool_type?: string;
  content_type: string;
  title: string;
  input_data?: string;
  prompt: string;
  generated_content?: string;
  generated_text: string;
  language?: string;
  tone?: string;
  target_audience?: string;
  word_count: number;
  is_favorite: boolean;
  is_saved?: boolean;
  created_at: string;
  updated_at: string;
}

export interface SaveContentPayload {
  tool_type: string;
  title: string;
  input_data?: string;
  generated_content: string;
  language?: string;
  tone?: string;
  target_audience?: string;
  is_favorite?: boolean;
}

export interface ContentTemplate {
  id: number;
  slug: string;
  name: string;
  description: string;
  category: string;
  icon: string;
  default_tone: string;
  is_premium: boolean;
  is_active: boolean;
}

export interface DashboardStats {
  total_generated: number;
  total_words: number;
  total_favorites: number;
  credits_remaining: number;
  credits_used: number;
  type_distribution: { type: string; count: number; words: number }[];
  recent_activity: { date: string; generations: number }[];
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface GenerateContentPayload {
  content_type: string;
  title?: string;
  prompt?: string;
  language?: string;
  tone?: string;
  target_audience?: string;
  keywords?: string[];
  content_length?: string;

  // 1. Blog Generator
  topic?: string;

  // 2. Email Generator
  email_purpose?: string;
  recipient?: string;

  // 3. Caption Generator
  social_platform?: string;
  caption_count?: number;

  // 4. Content Rewrite
  original_content?: string;
  rewrite_style?: string;

  // 5. Summarizer
  long_text?: string;
  summary_length?: string;

  // 6. AI Keyword Generator
  seed_keywords?: string;
  target_market?: string;

  // 7. AI SEO Optimizer
  target_keyword?: string;
  existing_content?: string;

  // 8. AI Grammar and Spell Checker
  correction_level?: string;

  // 9. AI Tone Changer
  target_tone?: string;

  // 10. AI Title and Headline Generator
  headline_style?: string;
  headline_platform?: string;

  // 11. AI Hashtag Generator
  hashtag_niche?: string;
  hashtag_strategy?: string;

  // 12. AI Product Description Generator
  product_name?: string;
  product_features?: string;
  sales_platform?: string;

  // 13. YouTube and Reels Script Generator
  video_format?: string;
  video_topic?: string;

  // 14. Bangla ↔ English Translate and Improve
  translation_direction?: string;
  translation_nuance?: string;

  // 15. AI Content Ideas Generator
  content_niche?: string;
  content_goal?: string;

  // 16. AI FAQ Generator
  faq_topic?: string;
  faq_count?: number;

  // 17. AI Call-to-Action Generator
  cta_offer?: string;
  cta_goal?: string;

  // 18. Content Similarity Checker
  text_a?: string;
  text_b?: string;
}

export interface HealthCheckResponse {
  status: string;
  app_name: string;
  version: string;
  database: string;
  ai_service: string;
}

// --- Admin Panel Interfaces ---

export interface AdminDashboardStats {
  total_users: number;
  total_active_users: number;
  total_blocked_users: number;
  total_generated_content: number;
  total_ai_requests: number;
  total_favorites: number;
  total_content_generated_today: number;
  total_words_generated: number;
  registrations_over_time: { date: string; users: number }[];
  tool_usage_stats: { tool_type: string; name: string; count: number; words: number; percentage: number }[];
  most_used_tools: { tool_type: string; name: string; count: number; words: number; percentage: number }[];
  recent_activity: { id: number; action: string; description: string; user_email: string; user_name: string; created_at: string }[];
  content_generation_activity: { date: string; generations: number; words: number }[];
}

export interface AdminAnalytics {
  user_growth: { date: string; new_users: number }[];
  content_trends: { date: string; generations: number; words: number }[];
  tool_performance: { tool: string; slug: string; count: number; words: number; share: number }[];
  language_breakdown: { language: string; count: number; percentage: number }[];
  top_generating_users: { user_id: number; name: string; email: string; count: number; words: number }[];
}

export interface AdminUserListItem {
  id: number;
  name?: string;
  email: string;
  role: 'user' | 'admin';
  status: 'active' | 'blocked';
  is_active: boolean;
  credits: number;
  tier: string;
  created_at: string;
  total_content_count: number;
  total_words: number;
}

export interface AdminUserDetail {
  user: AdminUserListItem;
  recent_contents: { id: number; title: string; tool_type: string; word_count: number; language: string; created_at: string }[];
  recent_logs: { id: number; action: string; description: string; created_at: string }[];
}

export interface AdminContentListItem {
  id: number;
  user_id: number;
  user_name?: string;
  user_email: string;
  tool_type: string;
  title: string;
  input_data?: string;
  generated_content: string;
  word_count: number;
  language: string;
  is_favorite: boolean;
  created_at: string;
}

export interface AdminToolItem {
  id: number;
  slug: string;
  name: string;
  description: string;
  category: string;
  icon: string;
  is_active: boolean;
  is_premium: boolean;
  usage_count: number;
  total_words: number;
}

export interface ActivityLog {
  id: number;
  user_id?: number;
  user_email?: string;
  user_name?: string;
  action: string;
  description: string;
  ip_address?: string;
  created_at: string;
}

export interface AdminSettings {
  gemini_model: string;
  gemini_fallback_model: string;
  maintenance_mode: boolean;
  starter_credits: number;
  max_daily_requests: number;
  api_key_configured: boolean;
}

// =========================================================================
// BILLING, SUBSCRIPTION & PAYMENT TYPES
// =========================================================================

export interface SubscriptionPlan {
  id: number;
  name: string;
  description?: string;
  price: number;
  currency: string;
  original_price: number;
  discount_percentage: number;
  final_price: number;
  credit_amount: number;
  duration_value: number;
  duration_unit: 'days' | 'months' | 'years';
  features: string;
  is_active: boolean;
  is_promotional: boolean;
  created_at: string;
  updated_at?: string;
}

export interface PaymentMethod {
  id: number;
  name: string;
  type: 'bkash' | 'nagad' | 'rocket' | 'bank';
  account_number: string;
  account_name?: string;
  bank_name?: string;
  branch_name?: string;
  routing_number?: string;
  instructions?: string;
  is_active: boolean;
  created_at: string;
}

export interface PaymentRequest {
  id: number;
  user_id: number;
  plan_id?: number;
  payment_method_id?: number;
  full_name: string;
  email: string;
  sender_account: string;
  transaction_id: string;
  amount_paid: number;
  currency: string;
  payment_date: string;
  payment_proof?: string;
  additional_note?: string;
  status: 'pending' | 'approved' | 'rejected';
  rejection_reason?: string;
  reviewed_by?: number;
  reviewed_at?: string;
  created_at: string;
  plan_name?: string;
  payment_method_name?: string;
  reviewer_name?: string;
}

export interface UserSubscription {
  id?: number | null;
  user_id: number;
  plan_id?: number | null;
  plan_name?: string;
  start_date?: string | null;
  expiry_date?: string | null;
  status: 'active' | 'expired' | 'none' | 'cancelled';
  is_active: boolean;
  remaining_days: number;
  allowed_tools: string[];
  credits_remaining: number;
}

export interface CreditTransaction {
  id: number;
  user_id: number;
  amount: number;
  balance_after?: number;
  transaction_type: 'subscription' | 'bonus' | 'promotional' | 'manual_adjustment' | 'generation' | 'refund';
  description: string;
  created_at: string;
}

export interface BillingStats {
  total_revenue: number;
  pending_payments_count: number;
  approved_payments_count: number;
  rejected_payments_count: number;
  active_subscriptions_count: number;
  expired_subscriptions_count: number;
  total_credits_distributed: number;
  most_popular_plan?: string;
  recent_payments: {
    id: number;
    full_name: string;
    email: string;
    amount: number;
    currency: string;
    status: string;
    method: string;
    created_at: string;
  }[];
}

export interface ToolCreditCostItem {
  id: number;
  slug: string;
  name: string;
  category: string;
  credit_cost: number;
  is_premium: boolean;
  is_active: boolean;
}


