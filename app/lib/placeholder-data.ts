// This file contains placeholder data for the /seed route (development only).
// Ids are fixed, so links keep working after you seed again. Pickup days are
// counted from the day you seed, so there are always upcoming pickup times;
// /seed turns them into real Dates with app/lib/pickup.ts. The emails use the
// word "placeholder" so they are unlikely to belong to a real student.
import { ONE_SIZE } from '@/app/lib/definitions';

// `image` is a file in public/img, or null for an item without a photo.
const items = [
  {
    _id: '6760a1b2c3d4e5f601230001',
    name: 'Huskie T-Shirt',
    description: 'Navy cotton tee with the Huskie mascot on the front.',
    priceCents: 1500,
    sizes: [
      { name: 'Small', stock: 8 },
      { name: 'Medium', stock: 10 },
      { name: 'Large', stock: 6 },
      { name: 'X-Large', stock: 2 },
    ],
    image: 'Mascot.png',
  },
  {
    _id: '6760a1b2c3d4e5f601230002',
    name: 'Huskie Hoodie',
    description: 'Warm pullover hoodie in Huskie navy.',
    priceCents: 3000,
    sizes: [
      { name: 'Small', stock: 3 },
      { name: 'Medium', stock: 5 },
      { name: 'Large', stock: 4 },
    ],
    image: 'Mascot.png',
  },
  {
    _id: '6760a1b2c3d4e5f601230003',
    name: 'Huskie Beanie',
    description: 'Knit winter hat with an orange stripe.',
    priceCents: 1200,
    sizes: [{ name: ONE_SIZE, stock: 12 }],
    image: 'Mascot.png',
  },
  {
    _id: '6760a1b2c3d4e5f601230004',
    name: 'Water Bottle',
    description: '24 oz reusable bottle.',
    priceCents: 1000,
    sizes: [{ name: ONE_SIZE, stock: 15 }],
    image: null,
  },
  {
    _id: '6760a1b2c3d4e5f601230005',
    name: 'Spiral Notebook',
    description: 'College-ruled, 70 sheets.',
    priceCents: 300,
    sizes: [{ name: ONE_SIZE, stock: 25 }],
    image: null,
  },
  {
    _id: '6760a1b2c3d4e5f601230006',
    name: 'Pencil Pack',
    description: 'Ten #2 pencils. Out of stock, to show how that looks.',
    priceCents: 150,
    sizes: [{ name: ONE_SIZE, stock: 0 }],
    image: null,
  },
];

const users = [
  {
    _id: '6760a1b2c3d4e5f601230101',
    googleId: 'placeholder-google-id-1',
    email: 'avery.placeholder@stu.naperville203.org',
    name: 'Avery Placeholder',
    cart: [{ itemId: items[3]._id, size: ONE_SIZE, quantity: 1 }],
  },
  {
    _id: '6760a1b2c3d4e5f601230102',
    googleId: 'placeholder-google-id-2',
    email: 'jordan.placeholder@stu.naperville203.org',
    name: 'Jordan Placeholder',
    cart: [],
  },
  {
    _id: '6760a1b2c3d4e5f601230103',
    googleId: 'placeholder-google-id-3',
    email: 'riley.placeholder@stu.naperville203.org',
    name: 'Riley Placeholder',
    cart: [],
  },
];

// Times are 24-hour "HH:MM" on the store's clock.
const pickupWindows = [
  { daysFromToday: 1, start: '09:00', end: '10:30' },
  { daysFromToday: 3, start: '13:00', end: '14:30' },
  { daysFromToday: 5, start: '09:00', end: '10:00' },
];

// /seed fills in each order's name, email, item names, prices and total from
// the users and items above.
const orders = [
  {
    _id: '6760a1b2c3d4e5f601230201',
    orderNumber: 1001,
    userId: users[0]._id,
    items: [
      { itemId: items[0]._id, size: 'Medium', quantity: 1 },
      { itemId: items[4]._id, size: ONE_SIZE, quantity: 2 },
    ],
    note: '',
    status: 'pending' as const,
    pickup: { daysFromToday: 1, start: '09:00', end: '09:30' },
  },
  {
    _id: '6760a1b2c3d4e5f601230202',
    orderNumber: 1002,
    userId: users[1]._id,
    items: [{ itemId: items[1]._id, size: 'Large', quantity: 1 }],
    note: 'My brother may pick this up for me.',
    status: 'pending' as const,
    pickup: { daysFromToday: 3, start: '13:30', end: '14:00' },
  },
  {
    _id: '6760a1b2c3d4e5f601230203',
    orderNumber: 1003,
    userId: users[0]._id,
    items: [{ itemId: items[2]._id, size: ONE_SIZE, quantity: 1 }],
    note: '',
    status: 'completed' as const,
    pickup: { daysFromToday: -7, start: '09:00', end: '09:30' },
  },
  {
    _id: '6760a1b2c3d4e5f601230204',
    orderNumber: 1004,
    userId: users[2]._id,
    items: [
      { itemId: items[0]._id, size: 'Small', quantity: 2 },
      { itemId: items[3]._id, size: ONE_SIZE, quantity: 1 },
    ],
    note: '',
    status: 'completed' as const,
    pickup: { daysFromToday: -2, start: '13:00', end: '13:30' },
  },
];

// The templates the legacy store uses. The tokens in angle brackets are
// replaced when an email is sent.
const emailTemplates = [
  {
    _id: 'orderConfirmationStudent' as const,
    body: `Thank you for your order, <student name>!

Please bring CASH as well as your student ID to the school store to pay for your order at your designated date and period.

<full order>

We appreciate your business!`,
  },
  {
    _id: 'orderConfirmationStore' as const,
    body: `New order received!

<full order>

Please check the order panel for more details.`,
  },
  {
    _id: 'orderCancellation' as const,
    body: `<student name>

We regret to inform you that your pick up time slot is no longer available. We apologize for the inconvenience, please reorder the item(s) and select a new pick up time. We appreciate your business.

Original Order Items:
<order items>`,
  },
  {
    _id: 'pickupReminder' as const,
    body: `Hi <student name>,

This is a reminder that your order will be ready for pickup tomorrow.

<full order>

Thank you!`,
  },
];

export { items, users, pickupWindows, orders, emailTemplates };
