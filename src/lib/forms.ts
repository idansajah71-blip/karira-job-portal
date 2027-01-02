import type { Article, Company, CustomField, Job, NavItem } from '../types';
import { defaultPublishedAt, type ArticleFormValues, type CompanyFormValues, type CustomFieldFormValues, type JobFormValues, type NavFormValues } from './validation';

export function jobToFormValues(job: Job): JobFormValues {
  return {
    title: job.title,
    slug: job.slug,
    companyId: job.companyId,
    category: job.category,
    type: job.type,
    workMode: job.workMode,
    experience: job.experience,
    location: job.location,
    salaryMin: job.salaryMin ?? null,
    salaryMax: job.salaryMax ?? null,
    currency: job.currency,
    salaryPeriod: job.salaryPeriod,
    summary: job.summary,
    description: job.description,
    responsibilities: job.responsibilities.length > 0 ? [...job.responsibilities] : [''],
    requirements: job.requirements.length > 0 ? [...job.requirements] : [''],
    benefits: job.benefits.length > 0 ? [...job.benefits] : [''],
    skills: [...job.skills],
    featured: job.featured,
    status: job.status,
    closingAt: job.closingAt ?? null,
    applyUrl: job.applyUrl ?? '',
    applyEmail: job.applyEmail ?? '',
    bannerUrl: job.bannerUrl ?? '',
  };
}

export function emptyJobFormValues(companyId = ''): JobFormValues {
  return {
    title: '',
    slug: '',
    companyId,
    category: '',
    type: 'Full-time',
    workMode: 'On-site',
    experience: 'Mid level',
    location: '',
    salaryMin: null,
    salaryMax: null,
    currency: 'IDR',
    salaryPeriod: 'month',
    summary: '',
    description: '',
    responsibilities: [''],
    requirements: [''],
    benefits: [''],
    skills: [],
    featured: false,
    status: 'draft',
    closingAt: null,
    applyUrl: '',
    applyEmail: '',
    bannerUrl: '',
  };
}

export function companyToFormValues(company: Company): CompanyFormValues {
  return {
    name: company.name,
    slug: company.slug,
    industry: company.industry,
    location: company.location,
    size: company.size,
    founded: company.founded ?? null,
    website: company.website ?? '',
    email: company.email ?? '',
    logoUrl: company.logoUrl ?? '',
    coverUrl: company.coverUrl ?? '',
    brandColor: company.brandColor,
    about: company.about,
    culture: [...company.culture],
    benefits: [...company.benefits],
    featured: company.featured,
  };
}

export function emptyCompanyFormValues(): CompanyFormValues {
  return {
    name: '',
    slug: '',
    industry: '',
    location: '',
    size: '11-50',
    founded: null,
    website: '',
    email: '',
    logoUrl: '',
    coverUrl: '',
    brandColor: '#2447E0',
    about: '',
    culture: [],
    benefits: [],
    featured: false,
  };
}

export function articleToFormValues(article: Article): ArticleFormValues {
  return {
    title: article.title,
    slug: article.slug,
    excerpt: article.excerpt,
    content: article.content,
    category: article.category,
    author: article.author,
    authorRole: article.authorRole ?? '',
    coverUrl: article.coverUrl ?? '',
    tags: [...article.tags],
    featured: article.featured,
    status: article.status,
    publishedAt: article.publishedAt,
  };
}

export function emptyArticleFormValues(): ArticleFormValues {
  return {
    title: '',
    slug: '',
    excerpt: '',
    content: '',
    category: '',
    author: '',
    authorRole: '',
    coverUrl: '',
    tags: [],
    featured: false,
    status: 'draft',
    publishedAt: defaultPublishedAt(),
  };
}

export function fieldToFormValues(field: CustomField): CustomFieldFormValues {
  return {
    label: field.label,
    key: field.key,
    type: field.type,
    required: field.required,
    active: field.active,
    placeholder: field.placeholder ?? '',
    helpText: field.helpText ?? '',
    options: [...field.options],
  };
}

export function emptyFieldFormValues(): CustomFieldFormValues {
  return {
    label: '',
    key: '',
    type: 'text',
    required: false,
    active: true,
    placeholder: '',
    helpText: '',
    options: [],
  };
}

export function navToFormValues(item: NavItem): NavFormValues {
  return { label: item.label, href: item.href, visible: item.visible };
}

export function emptyNavFormValues(): NavFormValues {
  return { label: '', href: '', visible: true };
}
