// Sending email: order confirmations, cancellations and pickup reminders.
// Every send function returns true or false and never throws, so a Gmail
// problem can't break the action that sent the email.
//
// Outside production, emails are printed to the console instead of being sent
// (EMAIL_MODE=log), so a development database copied from production never
// emails real students. Set EMAIL_MODE=send to really send them.
import nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { EmailTemplateId, ONE_SIZE } from '@/app/lib/definitions';
import { fetchEmailTemplateBody } from '@/app/lib/data/email-templates';
import { formatPickup } from '@/app/lib/pickup';
import { formatCurrency } from '@/app/lib/utils';

// The text used when an admin hasn't saved a template. These are the legacy
// store's templates. The tokens in angle brackets are filled in by renderTemplate().
export const DEFAULT_EMAIL_TEMPLATES: Record<EmailTemplateId, string> = {
  orderConfirmationStudent: `Thank you for your order, <student name>!

Please bring CASH as well as your student ID to the school store to pay for your order at your designated date and period.

<full order>

We appreciate your business!`,
  orderConfirmationStore: `New order received!

<full order>

Please check the order panel for more details.`,
  orderCancellation: `<student name>

We regret to inform you that your pick up time slot is no longer available. We apologize for the inconvenience, please reorder the item(s) and select a new pick up time. We appreciate your business.

Original Order Items:
<order items>`,
  pickupReminder: `Hi <student name>,

This is a reminder that your order will be ready for pickup tomorrow.

<full order>

Thank you!`,
};

// The parts of an order an email needs.
export type EmailOrder = {
  orderNumber: number;
  name: string;
  email: string;
  items: { name: string; size: string; quantity: number }[];
  totalCents: number;
  note: string;
  pickupStart: Date | string;
  pickupEnd: Date | string;
};

function orderItemsText(order: EmailOrder): string {
  return order.items
    .map((line) => `- ${line.quantity} x ${line.size === ONE_SIZE ? '' : `${line.size} `}${line.name}`)
    .join('\n');
}

// Fill in a template's tokens:
//   <student name>  the name on the order
//   <full order>    order number, name, email, pickup time, total, items and note
//   <order items>   just the list of items
export function renderTemplate(body: string, order: EmailOrder): string {
  const fullOrder = [
    `Order number: ${order.orderNumber}`,
    `Student: ${order.name}`,
    `Email: ${order.email}`,
    `Pickup: ${formatPickup(order.pickupStart, order.pickupEnd)}`,
    `Total cost: ${formatCurrency(order.totalCents)}`,
    'Items:',
    orderItemsText(order),
    ...(order.note ? [`Note: ${order.note}`] : []),
  ].join('\n');
  return body
    .replaceAll('<student name>', order.name)
    .replaceAll('<full order>', fullOrder)
    .replaceAll('<order items>', orderItemsText(order));
}

function emailMode(): 'send' | 'log' {
  const mode = process.env.EMAIL_MODE ?? (process.env.NODE_ENV === 'production' ? 'send' : 'log');
  return mode === 'send' ? 'send' : 'log';
}

let transporter: Transporter | undefined;

// Send (or, with EMAIL_MODE=log, print) one email.
async function deliver(message: { to: string; subject: string; text: string }): Promise<boolean> {
  if (emailMode() === 'log') {
    console.log(
      `\n----- Email (EMAIL_MODE=log, not sent) -----\nTo: ${message.to}\nSubject: ${message.subject}\n\n${message.text}\n--------------------------------------------\n`,
    );
    return true;
  }
  try {
    transporter ??= nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASSWORD },
    });
    await transporter.sendMail({ from: process.env.EMAIL_USER, ...message });
    return true;
  } catch (error) {
    console.error('Email Error:', error);
    return false;
  }
}

async function templateBody(id: EmailTemplateId): Promise<string> {
  return (await fetchEmailTemplateBody(id)) ?? DEFAULT_EMAIL_TEMPLATES[id];
}

// To the student, plus a copy for the store's inbox.
export async function sendOrderConfirmation(order: EmailOrder): Promise<boolean> {
  try {
    const [studentBody, storeBody] = await Promise.all([
      templateBody('orderConfirmationStudent'),
      templateBody('orderConfirmationStore'),
    ]);
    const sentToStudent = await deliver({
      to: order.email,
      subject: 'Order Confirmation',
      text: renderTemplate(studentBody, order),
    });
    const sentToStore = await deliver({
      to: process.env.EMAIL_USER ?? '',
      subject: `New Order Received (#${order.orderNumber})`,
      text: renderTemplate(storeBody, order),
    });
    return sentToStudent && sentToStore;
  } catch (error) {
    console.error('Email Error:', error);
    return false;
  }
}

// When the store cancels a student's order.
export async function sendOrderCancellation(order: EmailOrder): Promise<boolean> {
  try {
    return await deliver({
      to: order.email,
      subject: 'Order Canceled',
      text: renderTemplate(await templateBody('orderCancellation'), order),
    });
  } catch (error) {
    console.error('Email Error:', error);
    return false;
  }
}

// The day before pickup (see phase 6), or right away when a student moves a
// pickup after their reminder was already sent.
export async function sendPickupReminder(order: EmailOrder): Promise<boolean> {
  try {
    return await deliver({
      to: order.email,
      subject: `REMINDER: Your order is ready for pickup ${formatPickup(order.pickupStart, order.pickupEnd)}`,
      text: renderTemplate(await templateBody('pickupReminder'), order),
    });
  } catch (error) {
    console.error('Email Error:', error);
    return false;
  }
}
