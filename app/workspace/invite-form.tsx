'use client';

import { useActionState } from 'react';
import { createInvitation } from './actions';

export default function InviteForm({ workspace }: { workspace: string }) {
  const [state, action, pending] = useActionState(createInvitation, { message: '' });
  return <form action={action} className="form">
    <input type="hidden" name="workspace" value={workspace} />
    <label className="field"><span>Teammate email</span><input type="email" name="email" maxLength={254} required /></label>
    <label className="field"><span>Role</span><select name="role" defaultValue="viewer">
      <option value="viewer">Viewer</option><option value="staff">Staff</option>
      <option value="accountant">Accountant</option><option value="manager">Manager</option>
    </select></label>
    <button className="primary" type="submit" disabled={pending}>Create invitation</button>
    {state.message && <p role="status">{state.message}</p>}
    {state.code && <label className="field"><span>Invitation code</span><input value={state.code} readOnly /></label>}
  </form>;
}
