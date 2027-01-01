import type {
  AppearanceSettings,
  Application,
  Article,
  Company,
  CustomField,
  DatabaseSnapshot,
  Job,
  NavItem,
  User,
} from '../types';
import { daysAgoISO, daysFromNowISO } from './utils';

export const DB_VERSION = 1;
export const STORAGE_KEY = 'karira-job-portal-db-v1';
export const APP_SIGNATURE = 'karira-job-portal';

/** Seeded core admin — role is locked and the account can never be deleted. */
export const SEED_ADMIN_ID = 'usr_admin';
export const SEED_ADMIN_EMAIL = 'admin@karira.id';
/** Precomputed hash of "admin123": "sha256:<salt>:<hex>" (see lib/auth.ts hashPassword). */
export const SEED_ADMIN_PASSWORD_HASH =
  'sha256:karira-seed-1:139cfbd3782bb95332f5e84bb7247d8b5944ec7aa2ac760fc859cebc81a6921a';

export const DEFAULT_APPEARANCE: AppearanceSettings = {
  brandName: 'Karira',
  logoUrl: '',
  tagline: 'Careers, made human.',
  primaryColor: '#2447E0',
  accentColor: '#F59E0B',
  radius: 'balanced',
  heroEyebrow: 'Curated openings across Indonesia',
  heroTitle: 'Find work that fits the life you want.',
  heroSubtitle:
    'Karira connects thoughtful companies with curious, capable people. Explore hand-screened roles, apply in minutes, and keep every step of your search in one calm place.',
  heroSearchPlaceholder: 'Job title, skill, or company',
  showStats: true,
  announcementEnabled: true,
  announcementText: 'Fresh this week: 40+ new roles in technology, design, and education.',
  footerText:
    'Karira is a modern job platform helping people across Southeast Asia find meaningful work — and helping teams hire with confidence.',
  contactEmail: 'hello@karira.id',
  contactPhone: '+62 21 5089 2200',
  contactAddress: 'Jl. Jend. Sudirman Kav. 52, Jakarta 12190',
};

export const DEFAULT_NAV: NavItem[] = [
  { id: 'nav_home', label: 'Home', href: '/', visible: true },
  { id: 'nav_jobs', label: 'Jobs', href: '/jobs', visible: true },
  { id: 'nav_companies', label: 'Companies', href: '/companies', visible: true },
  { id: 'nav_articles', label: 'Career Journal', href: '/articles', visible: true },
  { id: 'nav_saved', label: 'Saved', href: '/saved', visible: true },
];

export const DEFAULT_CUSTOM_FIELDS: CustomField[] = [
  {
    id: 'cf_name',
    key: 'full_name',
    label: 'Full name',
    type: 'text',
    required: true,
    options: [],
    placeholder: 'e.g. Nadia Putri',
    helpText: '',
    active: true,
    order: 0,
  },
  {
    id: 'cf_email',
    key: 'email',
    label: 'Email address',
    type: 'email',
    required: true,
    options: [],
    placeholder: 'you@example.com',
    helpText: 'We will use this to send simulated updates about your application.',
    active: true,
    order: 1,
  },
  {
    id: 'cf_phone',
    key: 'phone',
    label: 'Phone number',
    type: 'phone',
    required: true,
    options: [],
    placeholder: '+62 812 3456 7890',
    helpText: '',
    active: true,
    order: 2,
  },
  {
    id: 'cf_city',
    key: 'current_city',
    label: 'Current city',
    type: 'text',
    required: false,
    options: [],
    placeholder: 'e.g. Jakarta Selatan',
    helpText: '',
    active: true,
    order: 3,
  },
  {
    id: 'cf_exp',
    key: 'years_experience',
    label: 'Years of relevant experience',
    type: 'number',
    required: true,
    options: [],
    placeholder: 'e.g. 4',
    helpText: 'Enter a whole number, for example 4.',
    active: true,
    order: 4,
  },
  {
    id: 'cf_portfolio',
    key: 'portfolio_url',
    label: 'Portfolio or LinkedIn URL',
    type: 'url',
    required: false,
    options: [],
    placeholder: 'https://linkedin.com/in/yourname',
    helpText: '',
    active: true,
    order: 5,
  },
  {
    id: 'cf_auth',
    key: 'work_authorization',
    label: 'Are you legally authorized to work in Indonesia?',
    type: 'select',
    required: true,
    options: ['Yes', 'No — I will require visa sponsorship'],
    placeholder: 'Select an answer',
    helpText: '',
    active: true,
    order: 6,
  },
  {
    id: 'cf_salary',
    key: 'expected_salary',
    label: 'Expected monthly salary (IDR)',
    type: 'number',
    required: false,
    options: [],
    placeholder: 'e.g. 15000000',
    helpText: 'Optional — helps recruiters align on expectations early.',
    active: true,
    order: 7,
  },
  {
    id: 'cf_start',
    key: 'start_date',
    label: 'Earliest start date',
    type: 'date',
    required: false,
    options: [],
    placeholder: '',
    helpText: '',
    active: true,
    order: 8,
  },
  {
    id: 'cf_consent',
    key: 'privacy_consent',
    label: 'I understand this is a simulated application stored only in my browser.',
    type: 'checkbox',
    required: true,
    options: [],
    placeholder: '',
    helpText: '',
    active: true,
    order: 9,
  },
];

function seedCompanies(): Company[] {
  const now = new Date().toISOString();
  const base = { createdAt: now, updatedAt: now, logoUrl: '', coverUrl: '' };
  return [
    {
      ...base,
      id: 'co_nusantara',
      name: 'Nusantara Digital',
      slug: 'nusantara-digital',
      industry: 'Technology',
      location: 'Jakarta',
      size: '201-500',
      founded: 2014,
      website: 'https://nusantaradigital.id',
      email: 'careers@nusantaradigital.id',
      about:
        'Nusantara Digital is a product and engineering studio building digital services used by millions of Indonesians — from lending platforms to logistics dashboards. We work in small, cross-functional squads and ship every week.',
      culture: ['Ship small, learn fast', 'Write it down', 'Customers before opinions', 'Own the outcome'],
      benefits: ['Hybrid work with flexible hours', 'Private health insurance for you and family', 'Annual learning stipend', '14 days paid leave plus collective leave'],
      brandColor: '#2447E0',
      featured: true,
    },
    {
      ...base,
      id: 'co_aurora',
      name: 'Aurora Fintech',
      slug: 'aurora-fintech',
      industry: 'Financial Services',
      location: 'Jakarta',
      size: '51-200',
      founded: 2018,
      website: 'https://aurorafintech.id',
      email: 'people@aurorafintech.id',
      about:
        'Aurora Fintech builds inclusive saving and investing products for first-time investors across Southeast Asia. Our team blends product design, data science, and compliance to make finance feel refreshingly simple.',
      culture: ['Transparency by default', 'Design with empathy', 'Rigorous with numbers'],
      benefits: ['Series B equity package', 'Monthly wellness allowance', 'Flexible hybrid schedule', 'Parental leave for all parents'],
      brandColor: '#0F766E',
      featured: true,
    },
    {
      ...base,
      id: 'co_kirana',
      name: 'Kirana Health',
      slug: 'kirana-health',
      industry: 'Healthcare',
      location: 'Bandung',
      size: '201-500',
      founded: 2016,
      website: 'https://kiranahealth.id',
      email: 'jobs@kiranahealth.id',
      about:
        'Kirana Health operates a network of primary care clinics and a telehealth platform that connects patients with nurses and general practitioners within minutes.',
      culture: ['Patients first', 'Evidence over ego', 'Kindness is a skill'],
      benefits: ['Health coverage for dependents', 'Free annual health screening', 'Predictable shift rotations', 'Continuing education budget'],
      brandColor: '#BE2F4B',
      featured: false,
    },
    {
      ...base,
      id: 'co_selaras',
      name: 'Selaras Studio',
      slug: 'selaras-studio',
      industry: 'Design & Creative',
      location: 'Yogyakarta',
      size: '11-50',
      founded: 2019,
      website: 'https://selaras.studio',
      email: 'hello@selaras.studio',
      about:
        'Selaras Studio is an independent product design studio partnering with mission-driven organisations across Indonesia and Australia. We turn complex services into calm, human interfaces.',
      culture: ['Craft over speed — then speed', 'Feedback is a gift', 'Remote by design'],
      benefits: ['Fully remote with co-working allowance', 'Four-day design sprint cadence', 'New laptop and home-office setup', 'Profit sharing twice a year'],
      brandColor: '#5B3FD9',
      featured: true,
    },
    {
      ...base,
      id: 'co_bumi',
      name: 'Bumi Retail Group',
      slug: 'bumi-retail-group',
      industry: 'Retail',
      location: 'Surabaya',
      size: '1000+',
      founded: 2004,
      website: 'https://bumiretail.co.id',
      email: 'rekrutmen@bumiretail.co.id',
      about:
        'Bumi Retail Group runs more than 180 neighbourhood stores and a growing omni-channel platform serving customers across East Java and beyond.',
      culture: ['Every shelf matters', 'Own your store', 'Learn every week'],
      benefits: ['Quarterly performance bonus', 'Employee discount', 'Transport and meal allowance', 'Clear promotion track'],
      brandColor: '#C2410C',
      featured: false,
    },
    {
      ...base,
      id: 'co_lumina',
      name: 'Lumina Logistics',
      slug: 'lumina-logistics',
      industry: 'Transportation & Logistics',
      location: 'Semarang',
      size: '501-1000',
      founded: 2011,
      website: 'https://luminalogistics.id',
      email: 'career@luminalogistics.id',
      about:
        'Lumina Logistics moves goods for e-commerce and manufacturing clients across Java, Sumatra, and Kalimantan with a tech-enabled fleet and warehouse network.',
      culture: ['Safety without compromise', 'Measure, then improve', 'One team, one promise'],
      benefits: ['BPJS plus private insurance', 'Shift allowance', 'Training and certification support', 'Annual bonus'],
      brandColor: '#0369A1',
      featured: false,
    },
    {
      ...base,
      id: 'co_cakrawala',
      name: 'Cakrawala Edu',
      slug: 'cakrawala-edu',
      industry: 'Education',
      location: 'Bandung',
      size: '51-200',
      founded: 2017,
      website: 'https://cakrawalaedu.sch.id',
      email: 'talent@cakrawalaedu.sch.id',
      about:
        'Cakrawala Edu is a network of progressive schools and teacher-training programmes focused on inquiry-based learning for Indonesian students.',
      culture: ['Curiosity first', 'Teachers as researchers', 'Community matters'],
      benefits: ['Term breaks and paid leave', 'Tuition discount for children', 'Research and conference budget', 'Mentorship from master teachers'],
      brandColor: '#15803D',
      featured: false,
    },
    {
      ...base,
      id: 'co_garuda',
      name: 'Garuda Cloud',
      slug: 'garuda-cloud',
      industry: 'Cloud Infrastructure',
      location: 'Jakarta',
      size: '51-200',
      founded: 2020,
      website: 'https://garudacloud.id',
      email: 'join@garudacloud.id',
      about:
        'Garuda Cloud provides sovereign cloud infrastructure and developer tooling for regulated industries in Indonesia, with data centres in Jakarta and Batam.',
      culture: ['Boring reliability', 'Documentation is product', 'Security is everyone’s job'],
      benefits: ['Remote-first setup', 'Stock options', 'Certification budget', 'Quarterly team offsites'],
      brandColor: '#B45309',
      featured: true,
    },
  ];
}

function seedJobs(): Job[] {
  const base = (days: number, extra?: Partial<Job>): Partial<Job> => ({
    currency: 'IDR',
    salaryPeriod: 'month',
    postedAt: daysAgoISO(days),
    createdAt: daysAgoISO(days),
    updatedAt: daysAgoISO(Math.max(0, days - 1)),
    closingAt: null,
    applyEmail: '',
    applyUrl: '',
    ...extra,
  });

  return [
    {
      ...(base(1) as Job),
      id: 'job_frontend_senior',
      title: 'Senior Frontend Engineer',
      slug: 'senior-frontend-engineer',
      companyId: 'co_nusantara',
      category: 'Technology',
      type: 'Full-time',
      workMode: 'Hybrid',
      experience: 'Senior level',
      location: 'Jakarta',
      salaryMin: 18000000,
      salaryMax: 28000000,
      summary: 'Lead the craft of our customer-facing web apps, shape our design system, and mentor a small squad of product engineers.',
      description:
        'Our product engineering team is growing, and we are looking for a Senior Frontend Engineer who cares deeply about both the technical quality and the human feel of what we ship. You will work alongside designers, backend engineers, and product managers in a cross-functional squad focused on our lending and payments experiences.\n\nThis is a hands-on role with real influence. You will help set frontend standards, simplify complex flows, and make sure our interfaces stay fast and accessible on every device. We believe in small, well-reviewed pull requests, automated checks, and shipping every week.',
      responsibilities: [
        'Design and build accessible, high-performance interfaces with React and TypeScript.',
        'Evolve our shared design system and component library so squads can ship consistently.',
        'Partner with product designers from discovery through to polished release.',
        'Improve Core Web Vitals, bundle size, and front-end observability.',
        'Mentor mid-level engineers through code reviews, pairing, and documentation.',
      ],
      requirements: [
        '5+ years of professional frontend experience, including at least 2 years with React and TypeScript.',
        'Strong understanding of HTML semantics, CSS architecture, and responsive design.',
        'Experience with modern build tooling, testing (unit and end-to-end), and CI pipelines.',
        'A track record of shipping customer-facing products and improving them with data.',
        'Clear written communication — we work asynchronously across squads.',
      ],
      benefits: ['Hybrid work with flexible hours', 'Private health insurance for you and family', 'Annual learning stipend', '14 days paid leave plus collective leave'],
      skills: ['React', 'TypeScript', 'Design Systems', 'Accessibility', 'Testing'],
      featured: true,
      status: 'published',
      closingAt: daysFromNowISO(21),
      applyUrl: '',
      applyEmail: 'careers@nusantaradigital.id',
    },
    {
      ...(base(2) as Job),
      id: 'job_product_designer',
      title: 'Product Designer',
      slug: 'product-designer',
      companyId: 'co_selaras',
      category: 'Design',
      type: 'Full-time',
      workMode: 'Remote',
      experience: 'Mid level',
      location: 'Yogyakarta',
      salaryMin: 10000000,
      salaryMax: 16000000,
      summary: 'Own end-to-end product design for two client partners — from research and flows to detailed, developer-ready interfaces.',
      description:
        'As a Product Designer at Selaras Studio, you will be the design lead on one or two long-term partnerships. You will spend time with users, translate messy public-service problems into clear flows, and craft interfaces that feel calm and dependable.\n\nWe are a remote-first studio of twelve designers, researchers, and engineers. We protect focus time, run short design sprints, and critique each other’s work generously.',
      responsibilities: [
        'Plan and run lightweight user research, interviews, and usability tests.',
        'Map user journeys, information architecture, and interaction flows.',
        'Design high-fidelity interfaces and maintain tidy components in Figma.',
        'Work closely with engineers during hand-off and QA to protect design quality.',
        'Present work clearly to client stakeholders and guide decisions.',
      ],
      requirements: [
        '3–5 years of product design experience with a strong portfolio of shipped work.',
        'Fluency in Figma, prototyping, and design systems.',
        'Comfort running research sessions and synthesising insights.',
        'A sharp eye for typography, spacing, and interaction detail.',
        'Based in Indonesia and able to overlap at least four hours with WIB.',
      ],
      benefits: ['Fully remote with co-working allowance', 'Four-day design sprint cadence', 'New laptop and home-office setup', 'Profit sharing twice a year'],
      skills: ['Figma', 'User Research', 'Prototyping', 'Design Systems', 'UX Writing'],
      featured: true,
      status: 'published',
      applyEmail: 'hello@selaras.studio',
    },
    {
      ...(base(3) as Job),
      id: 'job_data_analyst',
      title: 'Data Analyst',
      slug: 'data-analyst',
      companyId: 'co_aurora',
      category: 'Finance',
      type: 'Full-time',
      workMode: 'Hybrid',
      experience: 'Associate',
      location: 'Jakarta',
      salaryMin: 9000000,
      salaryMax: 13000000,
      summary: 'Turn product and transaction data into clear insights that help our team improve saving habits for first-time investors.',
      description:
        'Aurora Fintech is looking for a curious Data Analyst to join our growth and product analytics team. You will own dashboards, dig into funnels, and answer questions that directly shape what we build next.\n\nYou will work with product managers, engineers, and our risk team. If you enjoy translating ambiguous questions into clean SQL and a clear story, this role is for you.',
      responsibilities: [
        'Build and maintain dashboards for product, growth, and operations metrics.',
        'Write reliable SQL queries against our warehouse and review peers’ queries.',
        'Design and analyse A/B tests for onboarding and saving features.',
        'Partner with finance and risk teams on reporting and data quality checks.',
        'Communicate findings with clear visuals and plain-language recommendations.',
      ],
      requirements: [
        '1–3 years of experience in analytics, business intelligence, or a related role.',
        'Strong SQL skills and comfort with a BI tool such as Metabase or Looker.',
        'Working knowledge of statistics for experiments (significance, power).',
        'Attention to detail and a habit of validating data before sharing it.',
      ],
      benefits: ['Series B equity package', 'Monthly wellness allowance', 'Flexible hybrid schedule', 'Parental leave for all parents'],
      skills: ['SQL', 'Python', 'A/B Testing', 'Dashboards', 'Statistics'],
      featured: false,
      status: 'published',
      closingAt: daysFromNowISO(12),
    },
    {
      ...(base(4) as Job),
      id: 'job_marketing_specialist',
      title: 'Digital Marketing Specialist',
      slug: 'digital-marketing-specialist',
      companyId: 'co_bumi',
      category: 'Marketing',
      type: 'Full-time',
      workMode: 'On-site',
      experience: 'Associate',
      location: 'Surabaya',
      salaryMin: 6500000,
      salaryMax: 9000000,
      summary: 'Plan and run always-on campaigns for our omni-channel stores, from performance ads to weekly email and WhatsApp promos.',
      description:
        'Bumi Retail Group is strengthening its digital growth team. You will manage day-to-day campaigns across paid social, search, email, and WhatsApp, working closely with store managers and our in-house creative team.\n\nYou will have a real budget to experiment with and a clear scoreboard: footfall, online orders, and repeat purchases.',
      responsibilities: [
        'Plan, launch, and optimise paid campaigns across Meta, Google, and marketplace ads.',
        'Coordinate weekly email and WhatsApp broadcasts with the creative team.',
        'Track campaign performance and prepare a concise monthly report.',
        'Run small experiments on landing pages and promo mechanics.',
        'Work with store managers on hyperlocal campaigns for new outlets.',
      ],
      requirements: [
        '2–3 years of hands-on digital marketing experience.',
        'Comfort with Meta Ads Manager and Google Ads; familiarity with GA4.',
        'Good copywriting instincts in Bahasa Indonesia and working English.',
        'Able to work from our Surabaya head office five days a week.',
      ],
      benefits: ['Quarterly performance bonus', 'Employee discount', 'Transport and meal allowance', 'Clear promotion track'],
      skills: ['Meta Ads', 'Google Ads', 'Email Marketing', 'Copywriting', 'GA4'],
      featured: false,
      status: 'published',
    },
    {
      ...(base(5) as Job),
      id: 'job_backend_engineer',
      title: 'Backend Engineer (Node.js)',
      slug: 'backend-engineer-nodejs',
      companyId: 'co_garuda',
      category: 'Technology',
      type: 'Full-time',
      workMode: 'Remote',
      experience: 'Mid level',
      location: 'Jakarta',
      salaryMin: 15000000,
      salaryMax: 24000000,
      summary: 'Build reliable APIs and internal tooling for our sovereign cloud platform, with a strong focus on observability and security.',
      description:
        'Garuda Cloud runs mission-critical workloads for regulated industries. Our platform team is looking for a Backend Engineer who takes pride in services that are easy to operate, well documented, and secure by default.\n\nYou will design APIs in Node.js and TypeScript, work with PostgreSQL and queueing systems, and collaborate with our SRE team to make deployments boring.',
      responsibilities: [
        'Design, build, and operate REST and event-driven services in Node.js and TypeScript.',
        'Model data in PostgreSQL and write safe, reversible migrations.',
        'Improve observability with structured logs, metrics, and thoughtful alerts.',
        'Participate in architecture reviews and an on-call rotation (compensated).',
        'Write clear technical documentation and run blameless incident reviews.',
      ],
      requirements: [
        '3–5 years of backend engineering experience in production environments.',
        'Strong Node.js and TypeScript skills, with solid SQL knowledge.',
        'Experience with Docker, CI/CD, and cloud infrastructure (AWS, GCP, or similar).',
        'Understanding of authentication, authorisation, and common web security risks.',
      ],
      benefits: ['Remote-first setup', 'Stock options', 'Certification budget', 'Quarterly team offsites'],
      skills: ['Node.js', 'TypeScript', 'PostgreSQL', 'Docker', 'Observability'],
      featured: true,
      status: 'published',
      applyUrl: 'https://garudacloud.id/careers',
    },
    {
      ...(base(6) as Job),
      id: 'job_ta_partner',
      title: 'Talent Acquisition Partner',
      slug: 'talent-acquisition-partner',
      companyId: 'co_nusantara',
      category: 'Human Resources',
      type: 'Full-time',
      workMode: 'Hybrid',
      experience: 'Mid level',
      location: 'Jakarta',
      salaryMin: 11000000,
      salaryMax: 16000000,
      summary: 'Partner with engineering and design leaders to hire thoughtfully and keep our candidate experience human.',
      description:
        'We are looking for a Talent Acquisition Partner to own end-to-end hiring for product, design, and engineering roles. You will coach hiring managers, run structured interviews, and protect a candidate experience we are proud of.\n\nThis role is currently a draft in the admin panel — publish it to make it live on the public site.',
      responsibilities: [
        'Run full-cycle recruiting for technical and design roles.',
        'Coach hiring managers on structured interviewing and fair scorecards.',
        'Improve sourcing channels and keep our pipeline data clean.',
        'Represent Karira’s employer brand at community events.',
      ],
      requirements: [
        '3+ years of in-house recruiting experience, ideally in technology.',
        'Strong interviewing and stakeholder-management skills.',
        'Comfort with an ATS and basic recruiting analytics.',
      ],
      benefits: ['Hybrid work with flexible hours', 'Private health insurance for you and family', 'Annual learning stipend', '14 days paid leave plus collective leave'],
      skills: ['Recruiting', 'Interviewing', 'Employer Branding'],
      featured: false,
      status: 'draft',
    },
    {
      ...(base(7) as Job),
      id: 'job_cs_associate',
      title: 'Customer Success Associate',
      slug: 'customer-success-associate',
      companyId: 'co_aurora',
      category: 'Customer Service',
      type: 'Full-time',
      workMode: 'On-site',
      experience: 'Entry level',
      location: 'Jakarta',
      salaryMin: 5500000,
      salaryMax: 7000000,
      summary: 'Be the friendly, knowledgeable first point of contact for investors using our app — solving problems over chat, email, and phone.',
      description:
        'Our Customer Success team helps first-time investors feel confident. As an associate, you will answer questions about accounts, transactions, and features, and you will pass patterns you notice back to the product team.\n\nThis is a great first role in fintech. We provide four weeks of paid training and a clear path toward specialist and team-lead positions.',
      responsibilities: [
        'Respond to customer enquiries via live chat, email, and phone within SLA.',
        'Guide users through onboarding and verification steps patiently.',
        'Escalate technical issues with clear, reproducible notes.',
        'Maintain help-centre articles and canned responses.',
        'Share weekly insights on recurring customer pain points.',
      ],
      requirements: [
        'Excellent written and spoken Bahasa Indonesia; conversational English.',
        'Empathy, patience, and comfort with shift schedules.',
        'Basic familiarity with spreadsheets and ticketing tools.',
        'No prior fintech experience required — we train you.',
      ],
      benefits: ['Series B equity package', 'Monthly wellness allowance', 'Flexible hybrid schedule', 'Parental leave for all parents'],
      skills: ['Communication', 'Empathy', 'Problem Solving'],
      featured: false,
      status: 'published',
    },
    {
      ...(base(8) as Job),
      id: 'job_design_intern',
      title: 'UI/UX Design Intern',
      slug: 'uiux-design-intern',
      companyId: 'co_selaras',
      category: 'Design',
      type: 'Internship',
      workMode: 'Hybrid',
      experience: 'Entry level',
      location: 'Yogyakarta',
      salaryMin: 2500000,
      salaryMax: 3500000,
      summary: 'Spend six months embedded in a senior design team, contributing to real client projects with weekly mentorship.',
      description:
        'Our internship is designed for students and career switchers who learn best by doing. You will join a real project squad, own small, well-scoped design tasks, and receive weekly feedback from a senior designer.\n\nWe welcome applicants from all backgrounds. A portfolio is not mandatory — we care about how you think and how you take feedback.',
      responsibilities: [
        'Support user research sessions and help synthesise notes.',
        'Create wireframes, UI explorations, and prototypes in Figma.',
        'Contribute to our component library and documentation.',
        'Present your work in weekly studio critiques.',
      ],
      requirements: [
        'Currently studying design, HCI, computer science, or a related field — or self-taught with a portfolio.',
        'Basic familiarity with Figma or a strong willingness to learn quickly.',
        'Available for at least four days per week for six months.',
        'Curiosity and comfort giving and receiving constructive feedback.',
      ],
      benefits: ['Mentorship from senior designers', 'Hybrid schedule in Yogyakarta', 'Monthly stipend and transport allowance', 'Path to a full-time offer'],
      skills: ['Figma', 'Wireframing', 'Prototyping', 'Visual Design'],
      featured: false,
      status: 'published',
      closingAt: daysFromNowISO(9),
    },
    {
      ...(base(9) as Job),
      id: 'job_ops_coordinator',
      title: 'Operations Coordinator',
      slug: 'operations-coordinator',
      companyId: 'co_lumina',
      category: 'Operations',
      type: 'Full-time',
      workMode: 'On-site',
      experience: 'Associate',
      location: 'Semarang',
      salaryMin: 6000000,
      salaryMax: 8000000,
      summary: 'Keep our Semarang hub running smoothly by coordinating schedules, fleet readiness, and warehouse documentation.',
      description:
        'Lumina Logistics is looking for an organised Operations Coordinator to support daily activities at our Semarang hub. You will be the glue between drivers, warehouse staff, and customer service.\n\nIf you enjoy solving practical problems, improving routines, and seeing the impact of your work every day, we would love to talk.',
      responsibilities: [
        'Prepare daily dispatch plans and monitor delivery timelines.',
        'Maintain accurate records for fleet maintenance and warehouse stock.',
        'Coordinate with drivers and customers on exceptions and reschedules.',
        'Identify recurring bottlenecks and propose simple process fixes.',
      ],
      requirements: [
        '1–3 years of experience in operations, logistics, or administration.',
        'Strong spreadsheet skills and clear written communication.',
        'Willing to work on-site in Semarang, including occasional Saturdays.',
      ],
      benefits: ['BPJS plus private insurance', 'Shift allowance', 'Training and certification support', 'Annual bonus'],
      skills: ['Coordination', 'Excel', 'Logistics', 'Problem Solving'],
      featured: false,
      status: 'published',
    },
    {
      ...(base(10) as Job),
      id: 'job_financial_analyst',
      title: 'Financial Analyst',
      slug: 'financial-analyst',
      companyId: 'co_aurora',
      category: 'Finance',
      type: 'Full-time',
      workMode: 'Hybrid',
      experience: 'Mid level',
      location: 'Jakarta',
      salaryMin: 12000000,
      salaryMax: 17000000,
      summary: 'Support budgeting, forecasting, and unit economics for our lending and wealth products in a fast, regulated environment.',
      description:
        'As a Financial Analyst at Aurora Fintech, you will help leadership understand performance across products and channels. You will build models, improve monthly reporting, and partner with product teams on business cases.\n\nYou will report to our Finance Lead and work closely with data, risk, and compliance colleagues.',
      responsibilities: [
        'Own monthly management reporting and variance analysis.',
        'Maintain forecasting models for revenue, funding costs, and opex.',
        'Evaluate new product initiatives with clear business cases.',
        'Support audit and regulatory reporting requests.',
      ],
      requirements: [
        '3–5 years in financial analysis, corporate finance, or audit.',
        'Advanced spreadsheet and financial modelling skills.',
        'Familiarity with accounting standards (PSAK) and basic SQL is a plus.',
        'Strong attention to detail and clear presentation skills.',
      ],
      benefits: ['Series B equity package', 'Monthly wellness allowance', 'Flexible hybrid schedule', 'Parental leave for all parents'],
      skills: ['Financial Modelling', 'Forecasting', 'Excel', 'Reporting'],
      featured: false,
      status: 'published',
    },
    {
      ...(base(11) as Job),
      id: 'job_account_executive',
      title: 'Account Executive',
      slug: 'account-executive',
      companyId: 'co_bumi',
      category: 'Sales',
      type: 'Full-time',
      workMode: 'On-site',
      experience: 'Mid level',
      location: 'Surabaya',
      salaryMin: 7000000,
      salaryMax: 10000000,
      summary: 'Grow relationships with corporate and reseller partners across East Java while expanding our B2B supply programme.',
      description:
        'Bumi Retail Group is expanding its B2B and reseller partnerships. As an Account Executive, you will manage a portfolio of existing partners and develop new relationships with offices, hotels, and resellers.\n\nYou will be supported by a competitive base salary, a monthly commission plan, and a responsive operations team.',
      responsibilities: [
        'Manage a portfolio of 30+ B2B and reseller accounts.',
        'Identify and close new partnership opportunities across East Java.',
        'Prepare quotations, negotiate terms, and coordinate fulfilment.',
        'Track pipeline health in our CRM and report weekly.',
      ],
      requirements: [
        '2–4 years of B2B sales or account management experience.',
        'Confident negotiation and presentation skills in Bahasa Indonesia.',
        'Valid driving licence and willingness to travel around East Java.',
      ],
      benefits: ['Quarterly performance bonus', 'Employee discount', 'Transport and meal allowance', 'Clear promotion track'],
      skills: ['B2B Sales', 'Negotiation', 'CRM', 'Account Management'],
      featured: false,
      status: 'published',
    },
    {
      ...(base(12) as Job),
      id: 'job_biology_teacher',
      title: 'Biology Teacher (High School)',
      slug: 'biology-teacher-high-school',
      companyId: 'co_cakrawala',
      category: 'Education',
      type: 'Full-time',
      workMode: 'On-site',
      experience: 'Associate',
      location: 'Bandung',
      salaryMin: 7000000,
      salaryMax: 9500000,
      summary: 'Teach inquiry-based biology to Grades 10–12 and co-design hands-on lab experiences with our science team.',
      description:
        'Cakrawala Edu is looking for a Biology Teacher who believes students learn science best by asking questions, designing experiments, and explaining their thinking. You will teach Grades 10–12 and collaborate with a team of six science educators.\n\nWe invest heavily in professional growth: weekly co-planning time, a research budget, and mentorship from experienced master teachers.',
      responsibilities: [
        'Plan and teach inquiry-based biology lessons for Grades 10–12.',
        'Design and supervise practical lab activities with clear safety routines.',
        'Assess student learning through projects, rubrics, and thoughtful feedback.',
        'Communicate regularly with parents and guardians.',
        'Contribute to curriculum reviews and school science events.',
      ],
      requirements: [
        'Bachelor’s degree in Biology, Biology Education, or a related field.',
        '2+ years of teaching experience at the secondary level.',
        'Strong classroom management and collaborative planning habits.',
        'Willing to work on-site in Bandung.',
      ],
      benefits: ['Term breaks and paid leave', 'Tuition discount for children', 'Research and conference budget', 'Mentorship from master teachers'],
      skills: ['Biology', 'Lesson Planning', 'Classroom Management', 'Assessment'],
      featured: false,
      status: 'published',
    },
    {
      ...(base(13) as Job),
      id: 'job_nurse_coordinator',
      title: 'Telehealth Nurse Coordinator',
      slug: 'telehealth-nurse-coordinator',
      companyId: 'co_kirana',
      category: 'Healthcare',
      type: 'Contract',
      workMode: 'Remote',
      experience: 'Mid level',
      location: 'Bandung',
      salaryMin: 7500000,
      salaryMax: 9500000,
      summary: 'Coordinate virtual care journeys, triage patient messages, and help patients navigate follow-up visits across our clinic network.',
      description:
        'Kirana Health is expanding its telehealth services. As a Telehealth Nurse Coordinator, you will be a calm, knowledgeable presence for patients before and after their virtual consultations.\n\nThis is a 12-month renewable contract with flexible shifts. You will work from home with occasional in-person training days in Bandung.',
      responsibilities: [
        'Triage incoming patient messages using our clinical protocols.',
        'Coordinate follow-up appointments and referrals across clinics.',
        'Support doctors during busy virtual clinic sessions.',
        'Document care accurately and maintain patient confidentiality.',
      ],
      requirements: [
        'Valid Indonesian nursing licence (STR) and 2+ years of clinical experience.',
        'Comfortable with digital health tools and clear written communication.',
        'Reliable internet connection and a quiet home workspace.',
      ],
      benefits: ['Health coverage for dependents', 'Free annual health screening', 'Predictable shift rotations', 'Continuing education budget'],
      skills: ['Triage', 'Patient Communication', 'Telehealth', 'Clinical Documentation'],
      featured: false,
      status: 'published',
    },
    {
      ...(base(14) as Job),
      id: 'job_growth_marketing_lead',
      title: 'Growth Marketing Lead',
      slug: 'growth-marketing-lead',
      companyId: 'co_nusantara',
      category: 'Marketing',
      type: 'Full-time',
      workMode: 'Hybrid',
      experience: 'Lead / Manager',
      location: 'Jakarta',
      salaryMin: 25000000,
      salaryMax: 35000000,
      summary: 'Own the growth roadmap for our consumer apps — from acquisition experiments to retention loops and brand storytelling.',
      description:
        'Nusantara Digital is hiring a Growth Marketing Lead to scale two consumer products from hundreds of thousands to millions of active users. You will lead a small team of performance marketers, content specialists, and analysts.\n\nThis role suits someone who is equally comfortable reading a funnel dashboard, coaching a writer, and presenting a quarterly growth plan to the leadership team.',
      responsibilities: [
        'Set the growth strategy and quarterly roadmap across acquisition, activation, and retention.',
        'Lead, coach, and hire a team of four marketers and analysts.',
        'Design and prioritise experiments with clear hypotheses and success metrics.',
        'Partner with product and data teams on onboarding and lifecycle messaging.',
        'Own the growth marketing budget and report on efficiency (CAC, LTV, payback).',
      ],
      requirements: [
        '6+ years in digital growth marketing, with 2+ years managing people.',
        'Proven record scaling a consumer product or app in Indonesia or Southeast Asia.',
        'Fluency with analytics tools, attribution, and experimentation methods.',
        'Strong storytelling and stakeholder communication skills.',
      ],
      benefits: ['Hybrid work with flexible hours', 'Private health insurance for you and family', 'Annual learning stipend', '14 days paid leave plus collective leave'],
      skills: ['Growth Strategy', 'Experimentation', 'Analytics', 'Team Leadership', 'Lifecycle Marketing'],
      featured: true,
      status: 'published',
      closingAt: daysFromNowISO(18),
    },
    {
      ...(base(15) as Job),
      id: 'job_mobile_engineer',
      title: 'Mobile Engineer (Flutter)',
      slug: 'mobile-engineer-flutter',
      companyId: 'co_garuda',
      category: 'Technology',
      type: 'Contract',
      workMode: 'Remote',
      experience: 'Mid level',
      location: 'Jakarta',
      salaryMin: 14000000,
      salaryMax: 20000000,
      summary: 'Build the Garuda Cloud companion app for iOS and Android, helping engineers monitor services and incidents on the go.',
      description:
        'We are building a companion mobile app for Garuda Cloud customers. This is a 12-month contract with the possibility of extension. You will work with one senior designer and two backend engineers.\n\nThis listing is currently a draft — publish it from the admin panel to make it visible to candidates.',
      responsibilities: [
        'Build and ship features in Flutter for iOS and Android.',
        'Integrate with our REST APIs and real-time alert streams.',
        'Set up CI, automated tests, and release pipelines.',
      ],
      requirements: [
        '3+ years of mobile development, including 1+ year with Flutter.',
        'Experience publishing apps to the App Store and Google Play.',
        'Solid understanding of state management and offline-first patterns.',
      ],
      benefits: ['Remote-first setup', 'Stock options', 'Certification budget', 'Quarterly team offsites'],
      skills: ['Flutter', 'Dart', 'REST APIs', 'CI/CD'],
      featured: false,
      status: 'draft',
    },
    {
      ...(base(24) as Job),
      id: 'job_qa_engineer',
      title: 'Junior QA Engineer',
      slug: 'junior-qa-engineer',
      companyId: 'co_lumina',
      category: 'Technology',
      type: 'Full-time',
      workMode: 'On-site',
      experience: 'Entry level',
      location: 'Semarang',
      salaryMin: 5500000,
      salaryMax: 7000000,
      summary: 'Test our internal dispatch and tracking tools, write clear bug reports, and help the team release with confidence.',
      description:
        'This role has been archived and is kept for historical reference. It was a junior QA position supporting our dispatch platform in Semarang.',
      responsibilities: [
        'Execute test plans for dispatch and tracking releases.',
        'Document reproducible bug reports with clear steps.',
        'Support regression testing before each release.',
      ],
      requirements: [
        '1+ year of software testing experience or a relevant internship.',
        'Familiarity with API testing tools such as Postman.',
      ],
      benefits: ['BPJS plus private insurance', 'Training and certification support', 'Annual bonus'],
      skills: ['Manual Testing', 'API Testing', 'Bug Tracking'],
      featured: false,
      status: 'archived',
      closingAt: daysAgoISO(5),
    },
  ] as Job[];
}

function seedArticles(): Article[] {
  const base = (days: number, extra?: Partial<Article>): Partial<Article> => ({
    coverUrl: '',
    tags: [],
    featured: false,
    status: 'published',
    publishedAt: daysAgoISO(days, 8),
    createdAt: daysAgoISO(days, 8),
    updatedAt: daysAgoISO(Math.max(0, days - 1), 8),
    ...extra,
  });

  return [
    {
      ...(base(2) as Article),
      id: 'art_resume_scan',
      title: 'How to Write a Resume That Passes the 6-Second Scan',
      slug: 'resume-that-passes-the-six-second-scan',
      excerpt:
        'Recruiters skim before they read. Here is a practical structure that makes your strongest evidence impossible to miss — without gimmicks.',
      category: 'Career Advice',
      author: 'Maya Kusuma',
      authorRole: 'Former Tech Recruiter, Nusantara Digital',
      tags: ['Resume', 'Job Search', 'Entry Level'],
      featured: true,
      content: `Most recruiters spend under ten seconds on a first pass. That is not carelessness — it is triage. Your resume’s job is to make the next ten seconds easy: clear role fit, credible evidence, and zero guesswork.

## Lead with a signal, not a summary

Replace the generic objective (“seeking a challenging role…”) with a single line that names the role you want and the strongest proof you can offer. Compare these:

- Weak: “Motivated graduate seeking opportunities in marketing.”
- Strong: “Marketing graduate with two campaign internships, 18% average lift in email click-through, looking for a growth role in Jakarta.”

The second version tells a recruiter what to verify and gives them a reason to keep reading.

## Structure that survives the skim

Use a single-column layout, a clean sans-serif font at 10–11pt, and four sections in this order: **Contact**, **Experience**, **Skills**, **Education**. Recruiters look for those headings in predictable places.

For each role, write three short lines: what the company does, what you owned, and what changed because of your work. Numbers help, but honest scales work too — “a 5-person team” or “weekly newsletter to 2,000 subscribers” is evidence.

## Show outcomes, not duties

> Duty: “Responsible for social media.” Outcome: “Grew Instagram engagement by 34% in five months by testing three content formats.”

Keep a “brag file” as you work: one note per week with what you shipped and any measurable result. When it is time to update your resume, you will never stare at a blank page again.

## Keywords, honestly

Many companies use an applicant tracking system to search for skills. Mirror the vocabulary from the job description where it is truthful — if the posting says “stakeholder management”, and you have done it, use that phrase rather than a creative synonym. Never list a skill you cannot discuss for two minutes in an interview.

## Final check in two minutes

- Is your email address professional and your phone number reachable?
- Is the file a PDF named Name-Role-2027.pdf?
- Could a stranger explain what you are good at after reading the top third?
- Did you remove the photo, birth date, and “references available on request”?

A resume is a working document, not a work of art. Make it accurate, make it scannable, and make it easy to say yes to.`,
    },
    {
      ...(base(5) as Article),
      id: 'art_remote_teams',
      title: 'Remote Work in Indonesia: 7 Habits of Highly Effective Teams',
      slug: 'remote-work-indonesia-seven-habits',
      excerpt:
        'Across Jakarta, Yogyakarta, and Makassar, distributed teams thrive on a few unglamorous habits. Here is what we learned from remote-first studios.',
      category: 'Workplace',
      author: 'Dimas Anggara',
      authorRole: 'Operations Lead, Selaras Studio',
      tags: ['Remote Work', 'Productivity', 'Team Culture'],
      featured: true,
      content: `Remote work in Indonesia comes with its own realities: three time zones, neighbourhood internet that occasionally blinks, and homes that double as offices. The teams that do it well are not the ones with the fanciest tools — they are the ones with reliable habits.

## 1. Write the update before the meeting

A short written update — done, next, blocked — posted at the start of the day replaces a dozen status questions. Meetings then start with decisions, not recaps.

## 2. Default to overlapping hours, not identical hours

A remote-first team with members in Bandung, Bali, and Balikpapan should agree on a four-hour window for collaboration and protect the rest for focused work. Document the window in your handbook.

## 3. Make work visible

Use a shared board with clear owners and due dates. If a task lives only in a private chat, it does not exist.

## 4. Treat documentation as a deliverable

Whenever someone asks the same question twice, write the answer down. Good documentation replaces interruptions and makes onboarding new teammates dramatically easier.

## 5. Protect the end of the day

Remote work blurs boundaries. Simple rituals help: no routine messages after 7 pm, a shared “offline” note, and managers who model logging off.

## 6. Create low-pressure social contact

A fifteen-minute virtual coffee every two weeks, or a shared channel for wins and weekend stories, keeps trust from eroding. When people join a team, pair them with a buddy for their first month.

## 7. Invest in the basics

A reliable laptop, a stipend for co-working or internet, and a headset matter more than most perks. At Selaras Studio, we pay for the tools and keep the process light.

> A distributed team is not a team that works apart. It is a team that has agreed, explicitly, how it will work together.

Start with one habit. The second one gets easier.`,
    },
    {
      ...(base(8) as Article),
      id: 'art_star_method',
      title: 'Acing the Behavioral Interview with the STAR Method',
      slug: 'acing-behavioral-interview-star-method',
      excerpt:
        '“Tell me about a time when…” trips up even strong candidates. Use this simple story framework to answer with clarity and confidence.',
      category: 'Interview Tips',
      author: 'Rani Wijaya',
      authorRole: 'People Partner, Aurora Fintech',
      tags: ['Interview', 'Job Search'],
      featured: false,
      content: `Behavioral interviews are interviews with evidence. Interviewers are not asking whether you have heard of teamwork; they want a concrete story about what you actually did. The STAR method gives that story a shape.

## What STAR stands for

- **Situation** — the context in one or two sentences. Where were you, what was at stake?
- **Task** — the specific responsibility you had. “I” is fine here; this is about your role.
- **Action** — what you did, step by step, including the trade-offs you considered.
- **Result** — what changed, ideally with a number or a clear before-and-after.

## A worked example

Question: “Tell me about a time you had to influence someone without authority.”

> **Situation:** “Our monthly report took three days to prepare, and the finance team had stopped using it. I was a junior analyst with no direct authority over the data team.”

> **Task:** “I wanted to cut preparation time and get the report trusted again.”

> **Action:** “I interviewed four users, found most of the delay came from one manual export, and built a small prototype dashboard. I brought the prototype — and a time-saving estimate — to the data team lead and asked for 30 minutes to review it together.”

> **Result:** “The dashboard cut preparation from three days to half a day, and within two months our manager used it in her weekly review.”

## Prepare six stories, not sixty

Most behavioral questions map onto a handful of themes: leadership, conflict, failure, prioritisation, ambiguity, and impact. Write six honest stories with two or three numbers each, and practise them out loud until they take under two minutes.

## What interviewers notice

- **Structure.** A clear beginning and end signals you can communicate under pressure.
- **Ownership.** Say “I” when describing your actions, and “we” when describing the team’s result.
- **Reflection.** A short line about what you would do differently is almost always a strength.

Do not memorise a script word-for-word. Memorise the skeleton, then let the conversation be a conversation.`,
    },
    {
      ...(base(11) as Article),
      id: 'art_salary_negotiation',
      title: 'Salary Negotiation: A Practical Script for Your Next Offer',
      slug: 'salary-negotiation-practical-script',
      excerpt:
        'Negotiation is a two-way conversation, not a standoff. Here is how to prepare your numbers and what to actually say when an offer arrives.',
      category: 'Career Growth',
      author: 'Arif Setiawan',
      authorRole: 'Career Coach at Cakrawala Edu',
      tags: ['Salary', 'Negotiation', 'Career Growth'],
      featured: false,
      content: `The moment an offer arrives, many candidates freeze. Saying yes quickly feels polite; asking for more feels risky. In practice, a clear and respectful counter-offer is normal — most employers expect a conversation.

## Know the market before you talk

Use job postings with published salary ranges, industry salary reports, and conversations with three peers in similar roles. Write down a range for yourself. Your target should be the middle of the range you would happily accept, and your walk-away number should be the minimum that makes the role worthwhile.

## The three-part counter

A counter-offer works best when it is brief, specific, and appreciative.

> “Thank you — I’m genuinely excited about this role and the team. Based on my experience in [specific skill] and the scope we discussed, I was hoping for a base of Rp X. Is there flexibility there?”

Then stop talking. Silence is part of the script.

## If the base is fixed

Ask about the whole package: signing bonus, learning budget, flexible or remote work, extra leave, a review at six months, or an early salary review tied to clear goals. A no on base pay is rarely a no on everything.

## Do the maths in writing

If you receive an offer, put the components side by side: base, allowances, bonus potential, insurance, pension contributions, leave, and commute costs. Compare the monthly net figure so you are deciding with your eyes open.

## Keep the relationship intact

Negotiation is not a fight and it is not a test of how much they love you. State your case once, with warmth and clarity. If the answer is a reasoned no and the rest of the offer is strong, it is perfectly fine to accept enthusiastically.`,
    },
    {
      ...(base(15) as Article),
      id: 'art_career_switch',
      title: 'Career Switching at 27: A Roadmap from Finance to Product',
      slug: 'career-switching-roadmap-finance-to-product',
      excerpt:
        'You do not need another degree to change lanes. A narrative, a portfolio, and a deliberate search can take you further than you expect.',
      category: 'Career Growth',
      author: 'Nadia Putri',
      authorRole: 'Product Manager & Mentor',
      tags: ['Career Change', 'Product Management'],
      featured: false,
      content: `Three years ago I was reconciling ledgers at a bank. Today I am a product manager at a fintech company. The transition was neither lucky nor overnight — it was a sequence of deliberate, small steps.

## Translate your existing skills

Finance taught me rigor, stakeholder management, and how to read a P&L. Those are product skills. Spend an evening listing everything you do well — writing clearly, running a meeting, simplifying a spreadsheet — and ask which of them a product team would pay for.

## Build one real thing

You do not need a startup. Pick a problem you understand, interview five people who have it, sketch a solution, and write a one-page product brief. This single artefact gave me more to talk about than any course certificate.

## Learn the language, lightly

Read two good books, follow practitioners in your target industry, and learn the vocabulary — discovery, hypothesis, activation, trade-off. You do not need to know everything; you need to be able to follow a conversation and ask useful questions.

## Tell a coherent story

The best transition cover letters connect the old world to the new one. Mine went something like:

> “In finance I learned how money moves and why numbers lie. In product I want to make those numbers easier for ordinary people to act on.”

That paragraph drew more interview questions than my entire CV.

## Expect the messy middle

I applied to 31 roles, heard back from seven, and received two offers. The gap was not wasted time; it was practice. Start before you feel ready, and let the first ten conversations teach you what the work really demands.`,
    },
    {
      ...(base(1) as Article),
      id: 'art_hiring_trends',
      title: 'Hiring Trends 2027: What Employers Are Looking For',
      slug: 'hiring-trends-2027',
      excerpt:
        'A draft round-up of the skills, team structures, and expectations shaping hiring conversations across Southeast Asia this year.',
      category: 'Industry Insights',
      author: 'Editorial Team',
      authorRole: 'Karira Insights',
      tags: ['Hiring Trends', 'Industry Insights'],
      featured: false,
      status: 'draft',
      content: `This article is currently a draft. Publish it from the admin panel to make it visible on the public Career Journal.

## The short version

Employers are prioritising demonstrated problem-solving, written communication, and the ability to learn quickly alongside traditional role requirements.

## What we are watching

- AI-assisted workflows changing entry-level expectations.
- More transparent salary ranges in job postings.
- Hybrid schedules settling into structured, predictable patterns.

_Publish this draft in the admin panel to replace these notes with the full report._`,
    },
  ] as Article[];
}

function seedApplications(): Application[] {
  return [
    {
      id: 'app_seed_nadia',
      jobId: 'job_frontend_senior',
      jobTitle: 'Senior Frontend Engineer',
      companyId: 'co_nusantara',
      companyName: 'Nusantara Digital',
      applicantName: 'Nadia Putri',
      applicantEmail: 'nadia.putri@example.com',
      applicantPhone: '+62 812 3344 5566',
      resumeName: 'Nadia-Putri-CV.pdf',
      answers: {
        full_name: 'Nadia Putri',
        email: 'nadia.putri@example.com',
        phone: '+62 812 3344 5566',
        current_city: 'Jakarta Selatan',
        years_experience: '6',
        portfolio_url: 'https://github.com/nadiaputri',
        work_authorization: 'Yes',
        expected_salary: '24000000',
        start_date: daysFromNowISO(30),
        privacy_consent: true,
      },
      status: 'shortlisted',
      submittedAt: daysAgoISO(1, 10),
    },
    {
      id: 'app_seed_raka',
      jobId: 'job_product_designer',
      jobTitle: 'Product Designer',
      companyId: 'co_selaras',
      companyName: 'Selaras Studio',
      applicantName: 'Raka Pratama',
      applicantEmail: 'raka.pratama@example.com',
      applicantPhone: '+62 813 2211 9087',
      resumeName: 'Raka-Pratama-Portfolio.pdf',
      answers: {
        full_name: 'Raka Pratama',
        email: 'raka.pratama@example.com',
        phone: '+62 813 2211 9087',
        current_city: 'Yogyakarta',
        years_experience: '4',
        portfolio_url: 'https://raka.design',
        work_authorization: 'Yes',
        expected_salary: '14000000',
        start_date: daysFromNowISO(21),
        privacy_consent: true,
      },
      status: 'new',
      submittedAt: daysAgoISO(0, 8),
    },
    {
      id: 'app_seed_siti',
      jobId: 'job_data_analyst',
      jobTitle: 'Data Analyst',
      companyId: 'co_aurora',
      companyName: 'Aurora Fintech',
      applicantName: 'Siti Rahmawati',
      applicantEmail: 'siti.rahmawati@example.com',
      applicantPhone: '+62 857 7712 3344',
      resumeName: 'Siti-Rahmawati-Resume.pdf',
      answers: {
        full_name: 'Siti Rahmawati',
        email: 'siti.rahmawati@example.com',
        phone: '+62 857 7712 3344',
        current_city: 'Depok',
        years_experience: '2',
        portfolio_url: 'https://linkedin.com/in/sitirahmawati',
        work_authorization: 'Yes',
        expected_salary: '11500000',
        start_date: daysFromNowISO(45),
        privacy_consent: true,
      },
      status: 'reviewing',
      submittedAt: daysAgoISO(2, 14),
    },
    {
      id: 'app_seed_bagas',
      jobId: 'job_cs_associate',
      jobTitle: 'Customer Success Associate',
      companyId: 'co_aurora',
      companyName: 'Aurora Fintech',
      applicantName: 'Bagas Saputra',
      applicantEmail: 'bagas.saputra@example.com',
      applicantPhone: '+62 856 1100 2233',
      answers: {
        full_name: 'Bagas Saputra',
        email: 'bagas.saputra@example.com',
        phone: '+62 856 1100 2233',
        current_city: 'Bekasi',
        years_experience: '1',
        portfolio_url: '',
        work_authorization: 'Yes',
        expected_salary: '6500000',
        start_date: '',
        privacy_consent: true,
      },
      status: 'rejected',
      submittedAt: daysAgoISO(5, 11),
    },
    {
      id: 'app_seed_kevin',
      jobId: 'job_backend_engineer',
      jobTitle: 'Backend Engineer (Node.js)',
      companyId: 'co_garuda',
      companyName: 'Garuda Cloud',
      applicantName: 'Kevin Hartono',
      applicantEmail: 'kevin.hartono@example.com',
      applicantPhone: '+62 811 9090 1212',
      resumeName: 'Kevin-Hartono-CV.docx',
      answers: {
        full_name: 'Kevin Hartono',
        email: 'kevin.hartono@example.com',
        phone: '+62 811 9090 1212',
        current_city: 'Bandung',
        years_experience: '4',
        portfolio_url: 'https://github.com/kevinhartono',
        work_authorization: 'Yes',
        expected_salary: '20000000',
        start_date: daysFromNowISO(60),
        privacy_consent: true,
      },
      status: 'new',
      submittedAt: daysAgoISO(1, 16),
    },
  ];
}

export function seedUsers(): User[] {
  const now = new Date().toISOString();
  return [
    {
      id: SEED_ADMIN_ID,
      name: 'Karira Admin',
      email: SEED_ADMIN_EMAIL,
      passwordHash: SEED_ADMIN_PASSWORD_HASH,
      role: 'admin',
      isCore: true,
      profile: {
        headline: 'Platform administrator',
        bio: 'Keeper of the Karira workspace.',
        location: 'Jakarta',
        phone: '',
        website: '',
        skills: [],
        avatarUrl: '',
      },
      portfolio: [],
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function createSeedSnapshot(): DatabaseSnapshot {
  return {
    jobs: seedJobs(),
    companies: seedCompanies(),
    articles: seedArticles(),
    customFields: DEFAULT_CUSTOM_FIELDS.map((f) => ({ ...f, options: [...f.options] })),
    applications: seedApplications(),
    appearance: { ...DEFAULT_APPEARANCE },
    navItems: DEFAULT_NAV.map((n) => ({ ...n })),
    savedJobIds: [],
    users: seedUsers(),
  };
}
