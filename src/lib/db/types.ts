export type UserRole = 'ADMIN' | 'EDITOR' | 'CLIENT';
export type ProjectStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type ProjectVisibility = 'PUBLIC' | 'CLIENT_RESTRICTED';
export type MediaType = 'IMAGE' | 'VIDEO';
export type InquiryStatus = 'NEW' | 'REVIEWED' | 'ARCHIVED';

export interface User {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  role: UserRole;
  company: string | null;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export type SafeUser = Omit<User, 'password_hash'>;

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  sort_order: number;
  created_at: string;
  project_count?: number;
}

export interface MediaAsset {
  id: string;
  filename: string;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  storage_path: string;
  alt_text: string;
  is_restricted: number;
  uploaded_by: string | null;
  created_at: string;
}

export interface ProjectMediaItem {
  id: string;
  project_id: string;
  media_id: string;
  caption: string | null;
  media_type: MediaType;
  aspect_ratio: string;
  sort_order: number;
  alt_text: string;
  mime_type: string;
}

export interface ProjectMetric {
  label: string;
  value: string;
}

export interface Project {
  id: string;
  title: string;
  slug: string;
  client_name: string;
  industry: string;
  year: number;
  summary: string;
  challenge: string;
  solution: string;
  deliverables: string[];
  tech_stack: string[];
  metrics: ProjectMetric[];
  live_url: string | null;
  repo_url: string | null;
  cover_image_id: string | null;
  category_id: string;
  category_name?: string;
  category_slug?: string;
  tags: string[];
  is_featured: boolean;
  display_order: number;
  status: ProjectStatus;
  visibility: ProjectVisibility;
  published_at: string | null;
  seo_title: string | null;
  seo_description: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  gallery?: ProjectMediaItem[];
}

export interface ClientPermission {
  id: string;
  project_id: string;
  project_title?: string;
  project_slug?: string;
  user_id: string | null;
  user_email?: string | null;
  user_name?: string | null;
  access_label: string;
  token_hash: string | null;
  has_passcode: boolean;
  can_download: boolean;
  expires_at: string | null;
  revoked_at: string | null;
  last_accessed_at: string | null;
  access_count: number;
  granted_by: string | null;
  created_at: string;
}

export interface Inquiry {
  id: string;
  name: string;
  email: string;
  company: string | null;
  budget_range: string | null;
  project_type: string;
  message: string;
  status: InquiryStatus;
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_user_id: string | null;
  actor_email?: string | null;
  action: string;
  target_type: string;
  target_id: string | null;
  metadata_json: string | null;
  created_at: string;
}
