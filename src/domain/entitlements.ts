import type { PlanId } from './types';

export type EntitlementFeature =
  | 'unlimited_accounts'
  | 'unlimited_goals'
  | 'pdf_reports'
  | 'advanced_analytics'
  | 'business_workspace'
  | 'approval_workflows'
  | 'audit_history'
  | 'sso_governance_roadmap';

export interface PlanDefinition {
  id: PlanId;
  name: string;
  tagline: string;
  monthlyPriceInr: number | null; // null = custom enterprise
  yearlyPriceInr: number | null;
  maxAccounts: number; // Infinity for unlimited
  maxGoals: number;
  maxTeamMembers: number;
  features: Record<EntitlementFeature, boolean>;
  highlights: string[];
}

export const PLAN_DEFINITIONS: Record<PlanId, PlanDefinition> = {
  free: {
    id: 'free',
    name: 'Free',
    tagline: 'Essential personal cash flow, budgets, and renewal protection.',
    monthlyPriceInr: 0,
    yearlyPriceInr: 0,
    maxAccounts: 2,
    maxGoals: 2,
    maxTeamMembers: 1,
    features: {
      unlimited_accounts: false,
      unlimited_goals: false,
      pdf_reports: false,
      advanced_analytics: false,
      business_workspace: false,
      approval_workflows: false,
      audit_history: false,
      sso_governance_roadmap: false,
    },
    highlights: [
      'Safe-to-Spend daily guidance & carry-over budgets',
      'Up to 2 tracked accounts & 2 savings goals',
      'Subscription renewal alerts & 1-click Mark Paid',
      'CSV import/export & English, Hindi, Gujarati UI',
    ],
  },
  personal_pro: {
    id: 'personal_pro',
    name: 'Personal Pro',
    tagline: 'Deep forecasting, unlimited accounts & goals, and downloadable PDF statements.',
    monthlyPriceInr: 399,
    yearlyPriceInr: 3_999,
    maxAccounts: Infinity,
    maxGoals: Infinity,
    maxTeamMembers: 2,
    features: {
      unlimited_accounts: true,
      unlimited_goals: true,
      pdf_reports: true,
      advanced_analytics: true,
      business_workspace: false,
      approval_workflows: false,
      audit_history: false,
      sso_governance_roadmap: false,
    },
    highlights: [
      'Everything in Free, plus unlimited accounts & goals',
      'Account reconciliation & internal transfer tracking',
      'Date-range analytics (30D–12M) & anomaly alerts',
      'Downloadable branded monthly PDF reports',
    ],
  },
  business: {
    id: 'business',
    name: 'Business',
    tagline: 'Multi-user cash flow, expense approvals, invoicing, and audit history for teams.',
    monthlyPriceInr: 1_999,
    yearlyPriceInr: 19_990,
    maxAccounts: Infinity,
    maxGoals: Infinity,
    maxTeamMembers: 25,
    features: {
      unlimited_accounts: true,
      unlimited_goals: true,
      pdf_reports: true,
      advanced_analytics: true,
      business_workspace: true,
      approval_workflows: true,
      audit_history: true,
      sso_governance_roadmap: false,
    },
    highlights: [
      'Dedicated Business workspace with Personal switcher',
      'Role-based expense submission & approval workflows',
      'Payables/receivables invoices, customers & vendors',
      'Immutable audit log & up to 25 team seats',
    ],
  },
  enterprise: {
    id: 'enterprise',
    name: 'Enterprise',
    tagline: 'Multi-entity controls, custom governance, and dedicated deployment architecture.',
    monthlyPriceInr: null,
    yearlyPriceInr: null,
    maxAccounts: Infinity,
    maxGoals: Infinity,
    maxTeamMembers: Infinity,
    features: {
      unlimited_accounts: true,
      unlimited_goals: true,
      pdf_reports: true,
      advanced_analytics: true,
      business_workspace: true,
      approval_workflows: true,
      audit_history: true,
      sso_governance_roadmap: true,
    },
    highlights: [
      'Unlimited workspaces, seats, and custom approval rules',
      'Planned SSO/SAML, MFA & PostgreSQL tenant isolation',
      'Custom ERP/accounting integrations & retention policies',
      'Dedicated onboarding & enterprise SLA inquiry',
    ],
  },
};

export function checkEntitlement(
  planId: PlanId,
  feature: EntitlementFeature
): { allowed: boolean; requiredPlan: PlanId } {
  const plan = PLAN_DEFINITIONS[planId];
  if (plan.features[feature]) {
    return { allowed: true, requiredPlan: planId };
  }
  const order: PlanId[] = ['free', 'personal_pro', 'business', 'enterprise'];
  const requiredPlan =
    order.find((id) => PLAN_DEFINITIONS[id].features[feature]) ?? 'enterprise';
  return { allowed: false, requiredPlan };
}
