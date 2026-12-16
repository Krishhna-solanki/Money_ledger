import type { Database } from './database.types';
import type { Customer } from '../finance';

export const customerColumns = 'id,created_by,name,mobile,address,notes,visibility';
type CustomerRow = Pick<Database['public']['Tables']['customers']['Row'],
  'id' | 'created_by' | 'name' | 'mobile' | 'address' | 'notes' | 'visibility'>;

export function toCustomer({ created_by, ...fields }: CustomerRow): Customer {
  return { ...fields, owner_id: created_by };
}
