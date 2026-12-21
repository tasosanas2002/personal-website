import type { Config } from '@netlify/functions';
import { getStore } from '@netlify/blobs';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const LIMITS = { firstName: 100, lastName: 100, email: 254, message: 5000 } as const;

export default async (req: Request) => {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const firstName = String(body['firstName'] ?? '').trim();
  const lastName = String(body['lastName'] ?? '').trim();
  const email = String(body['email'] ?? '').trim();
  const message = String(body['message'] ?? '').trim();

  if (!firstName || !lastName || !email || !message) {
    return Response.json({ error: 'All fields are required.' }, { status: 400 });
  }
  if (!EMAIL_PATTERN.test(email)) {
    return Response.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }
  if (
    firstName.length > LIMITS.firstName ||
    lastName.length > LIMITS.lastName ||
    email.length > LIMITS.email ||
    message.length > LIMITS.message
  ) {
    return Response.json({ error: 'One or more fields are too long.' }, { status: 400 });
  }

  try {
    const createdAt = new Date().toISOString();
    const id = `${createdAt}-${crypto.randomUUID()}`;
    await getStore('contact-messages').setJSON(id, { id, firstName, lastName, email, message, createdAt });
  } catch (error) {
    console.error('Failed to save contact message', error);
    return Response.json({ error: 'Could not send your message. Please try again later.' }, { status: 500 });
  }

  return Response.json({ ok: true }, { status: 201 });
};

export const config: Config = {
  path: '/api/contact',
};
