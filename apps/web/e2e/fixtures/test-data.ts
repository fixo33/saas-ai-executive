export interface TestUser {
  email: string;
  password: string;
  name: string;
}

export interface TestDocument {
  id: string;
  title: string;
  content: string;
  tenant_id: string;
}

export interface TestDocumentGroup {
  id: string;
  name: string;
  description: string;
  color: string;
  icon: string;
  tenant_id: string;
}

export const testUsers: TestUser[] = [
  {
    email: 'test@example.com',
    password: 'Test123!',
    name: 'Test User',
  },
  {
    email: 'premium@example.com',
    password: 'Premium123!',
    name: 'Premium User',
  },
];

export const testDocuments: TestDocument[] = [
  {
    id: 'doc-1',
    title: 'Marketing Strategy 2024',
    content: 'This document outlines our comprehensive marketing strategy for 2024, including digital campaigns, social media approach, and budget allocation.',
    tenant_id: 'tenant-1',
  },
  {
    id: 'doc-2',
    title: 'Financial Report Q1',
    content: 'Q1 financial performance analysis showing revenue growth of 15% and improved profit margins. Key metrics and KPIs included.',
    tenant_id: 'tenant-1',
  },
  {
    id: 'doc-3',
    title: 'Product Roadmap',
    content: 'Technical product roadmap for the next 12 months, including feature development timeline and resource planning.',
    tenant_id: 'tenant-1',
  },
];

export const testDocumentGroups: TestDocumentGroup[] = [
  {
    id: 'group-1',
    name: 'Marketing',
    description: 'Marketing materials and strategies',
    color: 'blue',
    icon: 'megaphone',
    tenant_id: 'tenant-1',
  },
  {
    id: 'group-2',
    name: 'Finance',
    description: 'Financial reports and analysis',
    color: 'green',
    icon: 'chart-bar',
    tenant_id: 'tenant-1',
  },
  {
    id: 'group-3',
    name: 'Product',
    description: 'Product development and planning',
    color: 'purple',
    icon: 'lightbulb',
    tenant_id: 'tenant-1',
  },
];

export const stripeTestCards = {
  success: '4242424242424242',
  decline: '4000000000000002',
  requires3ds: '4000002760003184',
  insufficientFunds: '4000000000009995',
};

export const baseUrl = 'http://localhost:3000';