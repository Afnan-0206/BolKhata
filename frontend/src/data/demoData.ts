import { Customer, DemoVoiceScenarioId, Transaction } from '../types';

export const SHOP_CONFIG = {
  shopName: 'Sharma General Store',
  isDemoMode: true,
  defaultTodayEntriesCount: 12,
};

/**
 * Demo customers totaling ₹12,450 across 18 owing customers + 1 settled customer (Anjali ₹0).
 * Includes duplicate first names (Ramesh Kumar vs Ramesh Tailor) to verify disambiguation.
 */
export const INITIAL_DEMO_CUSTOMERS: Customer[] = [
  {
    id: 'cust_ramesh_kumar',
    name: 'Ramesh Kumar',
    tag: 'Sector 4',
    phone: '+91 98765 43210',
    outstanding: 1250,
    lastActivity: 'Today, 11:20 AM',
    lastActivityAt: '2026-11-28T11:20:00+05:30',
  },
  {
    id: 'cust_suresh',
    name: 'Suresh',
    tag: 'Near Post Office',
    phone: '+91 98234 56789',
    outstanding: 850,
    lastActivity: 'Today, 10:45 AM',
    lastActivityAt: '2026-11-28T10:45:00+05:30',
  },
  {
    id: 'cust_priya',
    name: 'Priya',
    tag: 'Block B',
    phone: '+91 97654 32109',
    outstanding: 620,
    lastActivity: 'Today, 9:30 AM',
    lastActivityAt: '2026-11-28T09:30:00+05:30',
  },
  {
    id: 'cust_ramesh_tailor',
    name: 'Ramesh Tailor',
    tag: 'Main Market',
    phone: '+91 98111 22334',
    outstanding: 300,
    lastActivity: 'Yesterday, 6:15 PM',
    lastActivityAt: '2026-11-27T18:15:00+05:30',
  },
  {
    id: 'cust_anjali',
    name: 'Anjali',
    tag: 'Gali No. 2',
    phone: '+91 99887 76655',
    outstanding: 0,
    lastActivity: '26 Nov',
    lastActivityAt: '2026-11-26T17:00:00+05:30',
  },
  { id: 'cust_mahesh', name: 'Mahesh Gupta', phone: '+91 98120 11223', outstanding: 1480, lastActivity: 'Today, 8:50 AM', lastActivityAt: '2026-11-28T08:50:00+05:30' },
  { id: 'cust_sunita', name: 'Sunita Devi', phone: '+91 98120 22334', outstanding: 940, lastActivity: 'Yesterday, 7:40 PM', lastActivityAt: '2026-11-27T19:40:00+05:30' },
  { id: 'cust_vikram', name: 'Vikram Singh', phone: '+91 98120 33445', outstanding: 1120, lastActivity: 'Yesterday, 5:10 PM', lastActivityAt: '2026-11-27T17:10:00+05:30' },
  { id: 'cust_kavita', name: 'Kavita', phone: '+91 98120 44556', outstanding: 760, lastActivity: 'Yesterday, 1:20 PM', lastActivityAt: '2026-11-27T13:20:00+05:30' },
  { id: 'cust_deepak', name: 'Deepak Yadav', phone: '+91 98120 55667', outstanding: 690, lastActivity: '26 Nov', lastActivityAt: '2026-11-26T19:00:00+05:30' },
  { id: 'cust_pooja', name: 'Pooja Verma', phone: '+91 98120 66778', outstanding: 540, lastActivity: '26 Nov', lastActivityAt: '2026-11-26T14:30:00+05:30' },
  { id: 'cust_rajesh', name: 'Rajesh Plumber', phone: '+91 98120 77889', outstanding: 820, lastActivity: '25 Nov', lastActivityAt: '2026-11-25T20:10:00+05:30' },
  { id: 'cust_neha', name: 'Neha', phone: '+91 98120 88990', outstanding: 430, lastActivity: '25 Nov', lastActivityAt: '2026-11-25T16:40:00+05:30' },
  { id: 'cust_amit', name: 'Amit Kumar', phone: '+91 98121 00112', outstanding: 510, lastActivity: '24 Nov', lastActivityAt: '2026-11-24T18:20:00+05:30' },
  { id: 'cust_rekha', name: 'Rekha Sharma', phone: '+91 98121 11223', outstanding: 390, lastActivity: '24 Nov', lastActivityAt: '2026-11-24T12:10:00+05:30' },
  { id: 'cust_manoj', name: 'Manoj Electrician', phone: '+91 98121 22334', outstanding: 610, lastActivity: '23 Nov', lastActivityAt: '2026-11-23T19:15:00+05:30' },
  { id: 'cust_geeta', name: 'Geeta', phone: '+91 98121 33445', outstanding: 470, lastActivity: '23 Nov', lastActivityAt: '2026-11-23T11:00:00+05:30' },
  { id: 'cust_harish', name: 'Harish', phone: '+91 98121 44556', outstanding: 380, lastActivity: '22 Nov', lastActivityAt: '2026-11-22T17:45:00+05:30' },
  { id: 'cust_arjun', name: 'Arjun', phone: '+91 98121 55667', outstanding: 290, lastActivity: '22 Nov', lastActivityAt: '2026-11-22T09:15:00+05:30' },
];
// Sum check: 1250+850+620+300+0+1480+940+1120+760+690+540+820+430+510+390+610+470+380+290 = 12450 across 18 owing customers.

export const INITIAL_DEMO_TRANSACTIONS: Transaction[] = [
  {
    id: 'txn_101',
    customerId: 'cust_ramesh_kumar',
    customerName: 'Ramesh Kumar',
    customerLabel: 'Sector 4',
    type: 'credit',
    amount: 240,
    items: [
      { name: 'Chawal', quantity: '3 kg', amount: 180 },
      { name: 'Cheeni', quantity: '1 kg', amount: 60 },
    ],
    timestamp: '2026-11-28T11:20:00+05:30',
    displayTime: '11:20 AM',
    status: 'confirmed',
    source: 'voice',
  },
  {
    id: 'txn_102',
    customerId: 'cust_suresh',
    customerName: 'Suresh',
    customerLabel: 'Near Post Office',
    type: 'payment',
    amount: 200,
    note: 'Cash received',
    timestamp: '2026-11-28T10:45:00+05:30',
    displayTime: '10:45 AM',
    status: 'confirmed',
    source: 'voice',
  },
  {
    id: 'txn_103',
    customerId: 'cust_priya',
    customerName: 'Priya',
    customerLabel: 'Block B',
    type: 'credit',
    amount: 350,
    items: [
      { name: 'Mustard Oil', quantity: '1 L', amount: 185 },
      { name: 'Toor Dal', quantity: '1 kg', amount: 165 },
    ],
    timestamp: '2026-11-28T09:30:00+05:30',
    displayTime: '9:30 AM',
    status: 'confirmed',
    source: 'voice',
  },
  {
    id: 'txn_104',
    customerId: 'cust_mahesh',
    customerName: 'Mahesh Gupta',
    type: 'credit',
    amount: 180,
    items: [{ name: 'Tea Powder', quantity: '500 g', amount: 180 }],
    timestamp: '2026-11-28T08:50:00+05:30',
    displayTime: '8:50 AM',
    status: 'confirmed',
    source: 'voice',
  },
  {
    id: 'txn_105',
    customerId: 'cust_ramesh_tailor',
    customerName: 'Ramesh Tailor',
    customerLabel: 'Main Market',
    type: 'credit',
    amount: 300,
    items: [
      { name: 'Refined Oil', quantity: '1 L', amount: 155 },
      { name: 'Detergent', quantity: '1 kg', amount: 145 },
    ],
    timestamp: '2026-11-27T18:15:00+05:30',
    displayTime: 'Yesterday',
    status: 'confirmed',
    source: 'voice',
  },
  {
    id: 'txn_106',
    customerId: 'cust_anjali',
    customerName: 'Anjali',
    customerLabel: 'Gali No. 2',
    type: 'payment',
    amount: 450,
    note: 'Full settlement via UPI',
    timestamp: '2026-11-26T17:00:00+05:30',
    displayTime: '26 Nov',
    status: 'confirmed',
    source: 'manual',
  },
];

export const DEMO_VOICE_SCENARIOS: Array<{
  id: DemoVoiceScenarioId;
  label: string;
}> = [
  { id: 'credit_ramesh', label: 'Add Udhaar (Ramesh)' },
  { id: 'payment_suresh', label: 'Payment (Suresh)' },
  { id: 'inquiry_priya', label: 'Check Balance (Priya)' },
  { id: 'ambiguous_ramesh', label: 'Duplicate Name' },
  { id: 'unclear_speech', label: 'Unclear Audio' },
  { id: 'confirm_amount', label: 'Confirm Amount' },
];
