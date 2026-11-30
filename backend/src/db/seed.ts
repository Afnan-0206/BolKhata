import { db } from './index.js';

export function seedDatabase() {
  console.log('🌱 Seeding BolKhata SQLite database with kirana demo data...');

  const clearTransactions = db.prepare('DELETE FROM transactions');
  const clearDrafts = db.prepare('DELETE FROM drafts');
  const clearCustomers = db.prepare('DELETE FROM customers');

  db.transaction(() => {
    clearTransactions.run();
    clearDrafts.run();
    clearCustomers.run();

    const insertCustomer = db.prepare(`
      INSERT INTO customers (id, name, tag, phone, outstanding, last_activity, last_activity_at, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const customers = [
      { id: 'cust_ramesh_kumar', name: 'Ramesh Kumar', tag: 'Sector 4', phone: '+91 98765 43210', outstanding: 1250, last_activity: 'Today, 11:20 AM', last_activity_at: '2026-11-28T11:20:00+05:30' },
      { id: 'cust_suresh', name: 'Suresh', tag: 'Near Post Office', phone: '+91 98234 56789', outstanding: 850, last_activity: 'Today, 10:45 AM', last_activity_at: '2026-11-28T10:45:00+05:30' },
      { id: 'cust_priya', name: 'Priya', tag: 'Block B', phone: '+91 97654 32109', outstanding: 620, last_activity: 'Today, 9:30 AM', last_activity_at: '2026-11-28T09:30:00+05:30' },
      { id: 'cust_ramesh_tailor', name: 'Ramesh Tailor', tag: 'Main Market', phone: '+91 98111 22334', outstanding: 300, last_activity: 'Yesterday, 6:15 PM', last_activity_at: '2026-11-27T18:15:00+05:30' },
      { id: 'cust_anjali', name: 'Anjali', tag: 'Gali No. 2', phone: '+91 99887 76655', outstanding: 0, last_activity: '26 Nov', last_activity_at: '2026-11-26T17:00:00+05:30' },
      { id: 'cust_mahesh', name: 'Mahesh Gupta', tag: 'Chowk', phone: '+91 98120 11223', outstanding: 1480, last_activity: 'Today, 8:50 AM', last_activity_at: '2026-11-28T08:50:00+05:30' },
      { id: 'cust_sunita', name: 'Sunita Devi', tag: 'Station Road', phone: '+91 98120 22334', outstanding: 940, last_activity: 'Yesterday, 7:40 PM', last_activity_at: '2026-11-27T19:40:00+05:30' },
      { id: 'cust_vikram', name: 'Vikram Singh', tag: 'Near School', phone: '+91 98120 33445', outstanding: 1120, last_activity: 'Yesterday, 5:10 PM', last_activity_at: '2026-11-27T17:10:00+05:30' },
      { id: 'cust_kavita', name: 'Kavita', tag: 'Block A', phone: '+91 98120 44556', outstanding: 760, last_activity: 'Yesterday, 1:20 PM', last_activity_at: '2026-11-27T13:20:00+05:30' },
      { id: 'cust_deepak', name: 'Deepak Yadav', tag: 'Sector 2', phone: '+91 98120 55667', outstanding: 690, last_activity: '26 Nov', last_activity_at: '2026-11-26T19:00:00+05:30' },
      { id: 'cust_pooja', name: 'Pooja Verma', tag: 'Market Lane', phone: '+91 98120 66778', outstanding: 540, last_activity: '26 Nov', last_activity_at: '2026-11-26T14:30:00+05:30' },
      { id: 'cust_rajesh', name: 'Rajesh Plumber', tag: 'Gali 4', phone: '+91 98120 77889', outstanding: 820, last_activity: '25 Nov', last_activity_at: '2026-11-25T20:10:00+05:30' },
      { id: 'cust_neha', name: 'Neha', tag: 'Block C', phone: '+91 98120 88990', outstanding: 430, last_activity: '25 Nov', last_activity_at: '2026-11-25T16:40:00+05:30' },
      { id: 'cust_amit', name: 'Amit Kumar', tag: 'Bus Stand', phone: '+91 98121 00112', outstanding: 510, last_activity: '24 Nov', last_activity_at: '2026-11-24T18:20:00+05:30' },
      { id: 'cust_rekha', name: 'Rekha Sharma', tag: 'Hospital Road', phone: '+91 98121 11223', outstanding: 390, last_activity: '24 Nov', last_activity_at: '2026-11-24T12:10:00+05:30' },
      { id: 'cust_manoj', name: 'Manoj Electrician', tag: 'Subzi Mandi', phone: '+91 98121 22334', outstanding: 610, last_activity: '23 Nov', last_activity_at: '2026-11-23T19:15:00+05:30' },
      { id: 'cust_geeta', name: 'Geeta', tag: 'Lane 1', phone: '+91 98121 33445', outstanding: 470, last_activity: '23 Nov', last_activity_at: '2026-11-23T11:00:00+05:30' },
      { id: 'cust_harish', name: 'Harish', tag: 'Near Park', phone: '+91 98121 44556', outstanding: 380, last_activity: '22 Nov', last_activity_at: '2026-11-22T17:45:00+05:30' },
      { id: 'cust_arjun', name: 'Arjun', tag: 'Sector 5', phone: '+91 98121 55667', outstanding: 290, last_activity: '22 Nov', last_activity_at: '2026-11-22T09:15:00+05:30' }
    ];

    const now = new Date().toISOString();
    for (const c of customers) {
      insertCustomer.run(c.id, c.name, c.tag, c.phone, c.outstanding, c.last_activity, c.last_activity_at, now);
    }

    const insertTransaction = db.prepare(`
      INSERT INTO transactions (id, customer_id, customer_name, customer_label, type, amount, items_json, note, timestamp, display_time, status, undone_at, source)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const transactions = [
      {
        id: 'txn_101',
        customer_id: 'cust_ramesh_kumar',
        customer_name: 'Ramesh Kumar',
        customer_label: 'Sector 4',
        type: 'credit',
        amount: 240,
        items_json: JSON.stringify([
          { name: 'Chawal', quantity: '3 kg', amount: 180 },
          { name: 'Cheeni', quantity: '1 kg', amount: 60 }
        ]),
        note: null,
        timestamp: '2026-11-28T11:20:00+05:30',
        display_time: '11:20 AM',
        status: 'confirmed',
        undone_at: null,
        source: 'voice'
      },
      {
        id: 'txn_102',
        customer_id: 'cust_suresh',
        customer_name: 'Suresh',
        customer_label: 'Near Post Office',
        type: 'payment',
        amount: 200,
        items_json: null,
        note: 'Cash received',
        timestamp: '2026-11-28T10:45:00+05:30',
        display_time: '10:45 AM',
        status: 'confirmed',
        undone_at: null,
        source: 'voice'
      },
      {
        id: 'txn_103',
        customer_id: 'cust_priya',
        customer_name: 'Priya',
        customer_label: 'Block B',
        type: 'credit',
        amount: 350,
        items_json: JSON.stringify([
          { name: 'Mustard Oil', quantity: '1 L', amount: 185 },
          { name: 'Toor Dal', quantity: '1 kg', amount: 165 }
        ]),
        note: null,
        timestamp: '2026-11-28T09:30:00+05:30',
        display_time: '9:30 AM',
        status: 'confirmed',
        undone_at: null,
        source: 'voice'
      },
      {
        id: 'txn_104',
        customer_id: 'cust_mahesh',
        customer_name: 'Mahesh Gupta',
        customer_label: 'Chowk',
        type: 'credit',
        amount: 180,
        items_json: JSON.stringify([
          { name: 'Tea Powder', quantity: '500 g', amount: 180 }
        ]),
        note: null,
        timestamp: '2026-11-28T08:50:00+05:30',
        display_time: '8:50 AM',
        status: 'confirmed',
        undone_at: null,
        source: 'voice'
      },
      {
        id: 'txn_105',
        customer_id: 'cust_ramesh_tailor',
        customer_name: 'Ramesh Tailor',
        customer_label: 'Main Market',
        type: 'credit',
        amount: 300,
        items_json: JSON.stringify([
          { name: 'Refined Oil', quantity: '1 L', amount: 155 },
          { name: 'Detergent', quantity: '1 kg', amount: 145 }
        ]),
        note: null,
        timestamp: '2026-11-27T18:15:00+05:30',
        display_time: 'Yesterday',
        status: 'confirmed',
        undone_at: null,
        source: 'voice'
      },
      {
        id: 'txn_106',
        customer_id: 'cust_anjali',
        customer_name: 'Anjali',
        customer_label: 'Gali No. 2',
        type: 'payment',
        amount: 450,
        items_json: null,
        note: 'Full settlement via UPI',
        timestamp: '2026-11-26T17:00:00+05:30',
        display_time: '26 Nov',
        status: 'confirmed',
        undone_at: null,
        source: 'manual'
      },
      {
        id: 'txn_107',
        customer_id: 'cust_harish',
        customer_name: 'Harish',
        customer_label: 'Near Park',
        type: 'credit',
        amount: 120,
        items_json: JSON.stringify([
          { name: 'Biscuits', quantity: '4 packets', amount: 120 }
        ]),
        note: 'Wrong customer entered',
        timestamp: '2026-11-26T11:00:00+05:30',
        display_time: '26 Nov',
        status: 'undone',
        undone_at: '2026-11-26T11:05:00+05:30',
        source: 'voice'
      }
    ];

    for (const t of transactions) {
      insertTransaction.run(
        t.id,
        t.customer_id,
        t.customer_name,
        t.customer_label,
        t.type,
        t.amount,
        t.items_json,
        t.note,
        t.timestamp,
        t.display_time,
        t.status,
        t.undone_at,
        t.source
      );
    }

    const insertDraft = db.prepare(`
      INSERT INTO drafts (id, intent, transcript, customer_id, customer_name, customer_tag, current_outstanding, amount, items_json, confirmation_prompt, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertDraft.run(
      'draft_sample_init',
      'credit',
      'Ramesh ke khate mein 2 kilo aata aur ek namak likh do.',
      'cust_ramesh_kumar',
      'Ramesh Kumar',
      'Sector 4',
      1250,
      105,
      JSON.stringify([
        { name: 'Aata', quantity: '2 kg', amount: 80 },
        { name: 'Namak', quantity: '1 packet', amount: 25 }
      ]),
      'Ramesh, 2 kilo aata aur ek namak. Total 105 rupaye. Save karun?',
      'pending',
      now
    );
  })();

  console.log('✅ Database seeded successfully: 19 customers, 7 transactions (including 1 undone), 1 pending draft.');
}

if (process.argv[1] && process.argv[1].endsWith('seed.ts')) {
  seedDatabase();
}
