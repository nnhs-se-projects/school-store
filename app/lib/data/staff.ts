// Reads for the staff list (volunteers and admins).
import { getStaffCollection } from '@/app/lib/db';
import { StaffMember, StaffRole } from '@/app/lib/definitions';

// The staff role for an email, or null if they aren't on the staff list.
export async function fetchRoleForEmail(email: string): Promise<StaffRole | null> {
  try {
    const collection = await getStaffCollection();
    const doc = await collection.findOne({ _id: email.toLowerCase() });
    return doc?.role ?? null;
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch the staff role.');
  }
}

// Everyone on the staff list, sorted by email.
export async function fetchStaff(): Promise<StaffMember[]> {
  try {
    const collection = await getStaffCollection();
    const docs = await collection.find({}).sort({ _id: 1 }).toArray();
    return docs.map((doc) => ({ email: doc._id, role: doc.role }));
  } catch (error) {
    console.error('Database Error:', error);
    throw new Error('Failed to fetch the staff list.');
  }
}
