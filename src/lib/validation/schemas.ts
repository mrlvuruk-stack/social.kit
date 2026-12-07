import { z } from 'zod';

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.').max(180),
  password: z.string().min(6, 'Password must be at least 6 characters.').max(128),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  slug: z.string().trim().regex(slugRegex, 'Slug must contain lowercase letters, numbers, and hyphens.').max(70),
  description: z.string().trim().max(240).optional().nullable(),
  sort_order: z.number().int().min(0).max(999).default(0),
});

export const projectMetricSchema = z.object({
  label: z.string().trim().min(1).max(60),
  value: z.string().trim().min(1).max(40),
});

export const projectMediaAttachSchema = z.object({
  media_id: z.string().uuid(),
  caption: z.string().trim().max(180).optional().nullable(),
  media_type: z.enum(['IMAGE', 'VIDEO']).default('IMAGE'),
  aspect_ratio: z.enum(['4/5', '16/10', '1/1', '16/9']).default('4/5'),
  sort_order: z.number().int().min(0).max(500).default(0),
});

export const projectWriteSchema = z.object({
  title: z.string().trim().min(3, 'Title must be at least 3 characters.').max(140),
  slug: z.string().trim().regex(slugRegex, 'Slug must be lowercase alphanumeric with hyphens.').max(140),
  client_name: z.string().trim().min(2).max(100),
  industry: z.string().trim().min(2).max(80),
  year: z.number().int().min(2010).max(2035),
  summary: z.string().trim().min(12).max(400),
  challenge: z.string().trim().min(12).max(5000),
  solution: z.string().trim().min(12).max(5000),
  deliverables: z.array(z.string().trim().min(1).max(120)).max(20).default([]),
  tech_stack: z.array(z.string().trim().min(1).max(60)).max(25).default([]),
  metrics: z.array(projectMetricSchema).max(6).default([]),
  live_url: z.string().trim().url().max(300).optional().nullable().or(z.literal('')),
  repo_url: z.string().trim().url().max(300).optional().nullable().or(z.literal('')),
  cover_image_id: z.string().uuid().optional().nullable().or(z.literal('')),
  category_id: z.string().min(1),
  tags: z.array(z.string().trim().min(1).max(40)).max(15).default([]),
  is_featured: z.boolean().default(false),
  display_order: z.number().int().min(0).max(9999).default(0),
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).default('DRAFT'),
  visibility: z.enum(['PUBLIC', 'CLIENT_RESTRICTED']).default('PUBLIC'),
  seo_title: z.string().trim().max(120).optional().nullable(),
  seo_description: z.string().trim().max(260).optional().nullable(),
  gallery: z.array(projectMediaAttachSchema).max(24).optional(),
});

export const projectPatchControlsSchema = z.object({
  status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']).optional(),
  visibility: z.enum(['PUBLIC', 'CLIENT_RESTRICTED']).optional(),
  is_featured: z.boolean().optional(),
  display_order: z.number().int().min(0).max(9999).optional(),
});

export const createClientUserSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(180),
  company: z.string().trim().min(2).max(120).optional().nullable(),
  password: z.string().min(8, 'Client password must be at least 8 characters.').max(128),
});

export const grantPermissionSchema = z.object({
  project_id: z.string().min(1),
  user_id: z.string().min(1).optional().nullable(),
  access_label: z.string().trim().min(2).max(120),
  mode: z.enum(['CLIENT_USER', 'SCOPED_LINK']),
  passcode: z.string().trim().min(4).max(32).optional().nullable().or(z.literal('')),
  can_download: z.boolean().default(false),
  expires_in_days: z.number().int().min(1).max(365).optional().nullable(),
});

export const passcodeUnlockSchema = z.object({
  passcode: z.string().trim().min(4).max(32).optional().default(''),
});

export const inquirySchema = z.object({
  name: z.string().trim().min(2, 'Please enter your full name.').max(100),
  email: z.string().trim().email('Please provide a valid work email.').max(180),
  company: z.string().trim().max(120).optional().nullable(),
  budget_range: z.string().trim().max(60).optional().nullable(),
  project_type: z.string().trim().min(2).max(80),
  message: z.string().trim().min(15, 'Tell us a bit about scope and timeline (at least 15 characters).').max(3000),
});
