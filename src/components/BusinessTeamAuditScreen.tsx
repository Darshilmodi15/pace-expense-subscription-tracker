import React, { useState } from 'react';
import {
  Check,
  History,
  Minus,
  ShieldCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { BusinessRole } from '../domain/types';
import { getRolePermissions, ROLE_LABELS } from '../domain/business';
import { useApp } from '../contexts/AppContext';

const ALL_ROLES: BusinessRole[] = [
  'owner',
  'org_admin',
  'finance_admin',
  'finance_manager',
  'accountant',
  'approver',
  'employee',
  'viewer',
];

export const BusinessTeamAuditScreen: React.FC = () => {
  const {
    state,
    setActiveBusinessActor,
    addTeamMember,
    updateTeamMemberRole,
  } = useApp();

  const biz = state.business;
  const activeActor =
    biz.teamMembers.find((m) => m.id === biz.activeActorMemberId) ?? biz.teamMembers[0];
  const canManageTeam = activeActor
    ? getRolePermissions(activeActor.role).canManageTeam
    : false;

  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<BusinessRole>('employee');
  const [department, setDepartment] = useState('Operations');
  const [formError, setFormError] = useState('');

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !email.includes('@')) {
      setFormError('Enter a valid name and work email address.');
      return;
    }
    addTeamMember({
      name: name.trim(),
      email: email.trim(),
      role,
      department: department.trim() || 'Operations',
    });
    setName('');
    setEmail('');
    setRole('employee');
    setDepartment('Operations');
    setFormError('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Team, Roles &amp; Audit History
          </h1>
          <p className="mt-1 text-sm text-[#4B5563] dark:text-[#9AA3B2]">
            {biz.organizationName} · Role-based access preview and append-only financial action log.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <label
              htmlFor="team-actor-select"
              className="text-xs font-medium text-[#6B7280] dark:text-[#848E9F] whitespace-nowrap"
            >
              Active user:
            </label>
            <select
              id="team-actor-select"
              value={activeActor?.id ?? ''}
              onChange={(e) => setActiveBusinessActor(e.target.value)}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#2C323E] text-xs sm:text-sm font-medium"
            >
              {biz.teamMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({ROLE_LABELS[m.role]})
                </option>
              ))}
            </select>
          </div>

          {canManageTeam && (
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0A875D] hover:bg-[#08714D] dark:bg-[#2EE6A6] dark:hover:bg-[#24D396] text-white dark:text-[#062017] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              {showAddForm ? (
                <>
                  <X className="w-4 h-4" aria-hidden="true" />
                  <span>Close</span>
                </>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  <span>Add Member</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Add Member Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddMember}
          className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#0A875D]/40 dark:border-[#2EE6A6]/40 p-5 sm:p-6 space-y-4"
          noValidate
        >
          <h2 className="text-base font-semibold">Add Team Member (Local Demo Directory)</h2>
          {formError && (
            <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {formError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="tm-name" className="block text-xs font-medium text-[#4B5563] dark:text-[#9AA3B2] mb-1.5">
                Full Name
              </label>
              <input
                id="tm-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Rohan Kulkarni"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-sm"
              />
            </div>
            <div>
              <label htmlFor="tm-email" className="block text-xs font-medium text-[#4B5563] dark:text-[#9AA3B2] mb-1.5">
                Work Email
              </label>
              <input
                id="tm-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="rohan@meridianstudio.in"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-sm"
              />
            </div>
            <div>
              <label htmlFor="tm-role" className="block text-xs font-medium text-[#4B5563] dark:text-[#9AA3B2] mb-1.5">
                Role
              </label>
              <select
                id="tm-role"
                value={role}
                onChange={(e) => setRole(e.target.value as BusinessRole)}
                className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-sm"
              >
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="tm-dept" className="block text-xs font-medium text-[#4B5563] dark:text-[#9AA3B2] mb-1.5">
                Department
              </label>
              <input
                id="tm-dept"
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="Product"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-sm"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E4E7EC] dark:border-[#2C323E] text-sm font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#0A875D] hover:bg-[#08714D] dark:bg-[#2EE6A6] dark:hover:bg-[#24D396] text-white dark:text-[#062017] text-sm font-semibold cursor-pointer"
            >
              Add to Workspace
            </button>
          </div>
        </form>
      )}

      {/* Team Members Directory */}
      <section className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E7EC] dark:border-[#252A34] flex items-center justify-between">
          <h2 className="text-sm font-semibold inline-flex items-center gap-2">
            <Users className="w-4 h-4 text-[#0A875D] dark:text-[#2EE6A6]" aria-hidden="true" />
            <span>Team Members ({biz.teamMembers.length})</span>
          </h2>
          {!canManageTeam && (
            <span className="text-xs text-[#6B7280] dark:text-[#848E9F]">
              Switch to Owner or Org Admin to edit roles
            </span>
          )}
        </div>
        <ul className="divide-y divide-[#E4E7EC] dark:divide-[#252A34]">
          {biz.teamMembers.map((member) => (
            <li
              key={member.id}
              className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <div className="text-sm font-semibold">
                  {member.name}
                  {member.id === activeActor?.id && (
                    <span className="ml-2 text-xs font-medium text-[#0A875D] dark:text-[#2EE6A6]">
                      (Active)
                    </span>
                  )}
                </div>
                <div className="text-xs text-[#6B7280] dark:text-[#848E9F]">
                  {member.email} · {member.department}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor={`role-${member.id}`} className="sr-only">
                  Role for {member.name}
                </label>
                <select
                  id={`role-${member.id}`}
                  value={member.role}
                  disabled={!canManageTeam}
                  onChange={(e) =>
                    updateTeamMemberRole(member.id, e.target.value as BusinessRole)
                  }
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#F6F7F9] dark:bg-[#1C2028] border border-[#E4E7EC] dark:border-[#2C323E] text-xs font-medium disabled:opacity-65"
                >
                  {ALL_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Role Permission Matrix */}
      <section className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="text-base font-semibold inline-flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#0A875D] dark:text-[#2EE6A6]" aria-hidden="true" />
            <span>Role Permission Matrix</span>
          </h2>
          <p className="mt-0.5 text-xs text-[#6B7280] dark:text-[#848E9F]">
            Enforced in client domain logic in this local demo; server-side RBAC &amp; SSO enforcement is planned for production backend deployment.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E4E7EC] dark:border-[#252A34] text-[#6B7280] dark:text-[#848E9F]">
                <th className="py-2.5 pr-4 font-semibold">Role</th>
                <th className="py-2.5 px-2 text-center font-semibold">Submit Expense</th>
                <th className="py-2.5 px-2 text-center font-semibold">Approve Expense</th>
                <th className="py-2.5 px-2 text-center font-semibold">Manage Invoices</th>
                <th className="py-2.5 px-2 text-center font-semibold">Manage Team</th>
                <th className="py-2.5 pl-2 text-center font-semibold">Audit &amp; Export</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E7EC] dark:divide-[#252A34]">
              {ALL_ROLES.map((r) => {
                const p = getRolePermissions(r);
                const cell = (ok: boolean) =>
                  ok ? (
                    <Check className="w-4 h-4 mx-auto text-[#0A875D] dark:text-[#2EE6A6]" aria-label="Allowed" />
                  ) : (
                    <Minus className="w-4 h-4 mx-auto text-[#9AA3B2]/50" aria-label="Not allowed" />
                  );
                return (
                  <tr key={r}>
                    <td className="py-2.5 pr-4 font-medium">{ROLE_LABELS[r]}</td>
                    <td className="py-2.5 px-2">{cell(p.canSubmitExpenses)}</td>
                    <td className="py-2.5 px-2">{cell(p.canApproveExpenses)}</td>
                    <td className="py-2.5 px-2">{cell(p.canManageInvoices)}</td>
                    <td className="py-2.5 px-2">{cell(p.canManageTeam)}</td>
                    <td className="py-2.5 pl-2">{cell(p.canViewAuditLog)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Immutable Audit History */}
      <section className="rounded-2xl bg-white dark:bg-[#15181E] border border-[#E4E7EC] dark:border-[#252A34] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E4E7EC] dark:border-[#252A34] flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold inline-flex items-center gap-2">
            <History className="w-4 h-4 text-[#0A875D] dark:text-[#2EE6A6]" aria-hidden="true" />
            <span>Audit History ({biz.auditLog.length})</span>
          </h2>
          <span className="text-xs text-[#6B7280] dark:text-[#848E9F]">
            Append-only workspace trail
          </span>
        </div>

        <ul className="divide-y divide-[#E4E7EC] dark:divide-[#252A34]">
          {biz.auditLog.map((ev) => (
            <li key={ev.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-sm font-medium">{ev.summary}</div>
                <div className="mt-0.5 text-xs text-[#6B7280] dark:text-[#848E9F] flex flex-wrap items-center gap-1.5">
                  <span>{ev.actorName}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {ev.actorRole === 'personal_user'
                      ? 'Personal User'
                      : ROLE_LABELS[ev.actorRole]}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{ev.action}</span>
                </div>
              </div>
              <span className="font-mono text-xs text-[#6B7280] dark:text-[#848E9F] whitespace-nowrap">
                {ev.timestampIso.slice(0, 10)}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};
