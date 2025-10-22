import { Metadata } from 'next';
import { SettingsPageClient } from './SettingsPageClient';

export const metadata: Metadata = {
  title: 'Settings',
  description: 'Manage your account settings and preferences',
};

export default function SettingsPage() {
  return <SettingsPageClient />;
}