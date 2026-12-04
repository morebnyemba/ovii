import {
  Home, Send, Store, Banknote, History, Users, Gift, ShieldCheck, UserRound,
  HandCoins, Briefcase, Building2, ArrowDownToLine, Inbox, Receipt, Code2, Settings, Percent, IdCard, type LucideIcon,
} from 'lucide-react';
import type { User } from '@/lib/store/useUserStore';

export interface NavItem {
  name: string;
  href: string;
  icon: LucideIcon;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

/** Sidebar navigation, grouped, and adapted to the user's role. */
export function getNavGroups(user: User | null): NavGroup[] {
  const groups: NavGroup[] = [
    {
      label: 'Overview',
      items: [
        { name: 'Home', href: '/dashboard', icon: Home },
        { name: 'Activity', href: '/history', icon: History },
      ],
    },
    {
      label: 'Move money',
      items: [
        { name: 'Send money', href: '/send', icon: Send },
        { name: 'Request money', href: '/request', icon: ArrowDownToLine },
        { name: 'Pay merchant', href: '/transfer', icon: Store },
        { name: 'Payment requests', href: '/payments', icon: Inbox },
        { name: 'Cash out', href: '/cashout', icon: Banknote },
        { name: 'Beneficiaries', href: '/beneficiaries', icon: Users },
      ],
    },
  ];

  const business: NavItem[] = [];
  if (user?.role === 'AGENT') {
    business.push(
      { name: 'Agent hub', href: '/agents', icon: Briefcase },
      { name: 'Cash in', href: '/agents/cash-in-out', icon: HandCoins },
      { name: 'Commissions', href: '/agents/commissions', icon: Percent },
      { name: 'Agent profile', href: '/agents/profile', icon: IdCard },
    );
  }
  if (user?.role === 'MERCHANT') {
    business.push(
      { name: 'Merchant hub', href: '/merchants', icon: Building2 },
      { name: 'Payments', href: '/merchants/transactions', icon: Receipt },
      { name: 'Developers', href: '/merchants/api-keys', icon: Code2 },
      { name: 'Settings', href: '/merchants/settings', icon: Settings },
    );
  }
  if (business.length) groups.push({ label: 'Business', items: business });

  groups.push({
    label: 'Account',
    items: [
      { name: 'Rewards', href: '/referrals', icon: Gift },
      { name: 'Verification', href: '/kyc', icon: ShieldCheck },
      { name: 'Profile', href: '/profile', icon: UserRound },
    ],
  });

  return groups;
}

/** The four most-used destinations, shown in the mobile bottom bar. */
export const MOBILE_TABS: NavItem[] = [
  { name: 'Home', href: '/dashboard', icon: Home },
  { name: 'Send', href: '/send', icon: Send },
  { name: 'Pay', href: '/transfer', icon: Store },
  { name: 'Activity', href: '/history', icon: History },
];

/** True when `pathname` is `href` or one of its sub-pages. */
export function isActivePath(pathname: string, href: string): boolean {
  if (href === '/dashboard') return pathname === '/dashboard';
  // /agents must not light up for /agents/cash-in-out etc. when both are listed.
  if (href === '/merchants') return pathname === '/merchants';
  if (href === '/agents') return pathname === '/agents';
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Human title for the top bar. */
export function getPageTitle(pathname: string, user: User | null): string {
  for (const group of getNavGroups(user)) {
    for (const item of group.items) {
      if (isActivePath(pathname, item.href)) return item.name;
    }
  }
  return 'Ovii';
}
