import React, { useState } from 'react';
import {
  Check,
  History,
  Minus,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { BusinessRole, TeamMember } from '../domain/types';
import { getRolePermissions, ROLE_LABELS } from '../domain/business';
import { useApp } from '../contexts/AppContext';
import { ConfirmDialog } from './ConfirmDialog';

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
    removeTeamMember,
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
  const [removeTarget, setRemoveTarget] = useState<TeamMember | null>(null);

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
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            Team, Roles &amp; Audit History
          </h1>
          <p className="mt-1 text-sm text-[#475569] dark:text-[#94A3B8]">
            {biz.organizationName} · Role-based access preview and append-only financial action log.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <label
              htmlFor="team-actor-select"
              className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap"
            >
              Active user:
            </label>
            <select
              id="team-actor-select"
              value={activeActor?.id ?? ''}
              onChange={(e) => setActiveBusinessActor(e.target.value)}
              className="min-h-[42px] px-3 py-2 rounded-xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#232F46] text-xs sm:text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]"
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
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer shadow-xs"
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
          className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#4338CA]/40 dark:border-[#6366F1]/40 p-5 sm:p-6 space-y-4"
          noValidate
        >
          <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
            Add Team Member (Local Demo Directory)
          </h2>
          {formError && (
            <p role="alert" className="text-xs font-medium text-[#BE123C] dark:text-[#FB7185]">
              {formError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="tm-name" className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5">
                Full Name
              </label>
              <input
                id="tm-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Rohan Kulkarni"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              />
            </div>
            <div>
              <label htmlFor="tm-email" className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5">
                Work Email
              </label>
              <input
                id="tm-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="rohan@meridianstudio.in"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              />
            </div>
            <div>
              <label htmlFor="tm-role" className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5">
                Role
              </label>
              <select
                id="tm-role"
                value={role}
                onChange={(e) => setRole(e.target.value as BusinessRole)}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              >
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="tm-dept" className="block text-xs font-medium text-[#475569] dark:text-[#94A3B8] mb-1.5">
                Department
              </label>
              <input
                id="tm-dept"
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="Product"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E6E4DD] dark:border-[#232F46] text-sm font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[42px] px-5 py-2 rounded-xl bg-[#4338CA] hover:bg-[#3730A3] dark:bg-[#6366F1] dark:hover:bg-[#818CF8] text-white text-sm font-semibold cursor-pointer"
            >
              Add to Workspace
            </button>
          </div>
        </form>
      )}

      {/* Team Members Directory */}
      <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E6E4DD] dark:border-[#1E293B] flex items-center justify-between">
          <h2 className="text-sm font-semibold inline-flex items-center gap-2 text-[#0F172A] dark:text-[#F8FAFC]">
            <Users className="w-4 h-4 text-[#4338CA] dark:text-[#818CF8]" aria-hidden="true" />
            <span>Team Members ({biz.teamMembers.length})</span>
          </h2>
          {!canManageTeam && (
            <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              Switch to Owner or Org Admin to edit roles
            </span>
          )}
        </div>
        <ul className="divide-y divide-[#E6E4DD] dark:divide-[#1E293B]">
          {biz.teamMembers.map((member) => {
            const isSelf = member.id === activeActor?.id;
            return (
              <li
                key={member.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    {member.name}
                    {isSelf && (
                      <span className="ml-2 text-xs font-medium text-[#4338CA] dark:text-[#A5B4FC]">
                        (Active)
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[#64748B] dark:text-[#94A3B8]">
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
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#F8F7F4] dark:bg-[#171F30] border border-[#E6E4DD] dark:border-[#232F46] text-xs font-medium text-[#0F172A] dark:text-[#F8FAFC] disabled:opacity-65"
                  >
                    {ALL_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {ROLE_LABELS[r]}
                      </option>
                    ))}
                  </select>

                  {canManageTeam && !isSelf && biz.teamMembers.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setRemoveTarget(member)}
                      aria-label={`Remove ${member.name}`}
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl border border-[#E6E4DD] dark:border-[#232F46] text-[#64748B] hover:text-[#BE123C] dark:hover:text-[#FB7185] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Role Permission Matrix */}
      <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] p-5 sm:p-6">
        <div className="mb-4">
          <h2 className="text-base font-semibold inline-flex items-center gap-2 text-[#0F172A] dark:text-[#F8FAFC]">
            <ShieldCheck className="w-4 h-4 text-[#4338CA] dark:text-[#818CF8]" aria-hidden="true" />
            <span>Role Permission Matrix</span>
          </h2>
          <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
            Enforced in client domain logic in this local demo; server-side RBAC &amp; SSO enforcement is planned for production backend deployment.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E6E4DD] dark:border-[#1E293B] text-[#64748B] dark:text-[#94A3B8]">
                <th className="py-2.5 pr-4 font-semibold">Role</th>
                <th className="py-2.5 px-2 text-center font-semibold">Submit Expense</th>
                <th className="py-2.5 px-2 text-center font-semibold">Approve Expense</th>
                <th className="py-2.5 px-2 text-center font-semibold">Manage Invoices</th>
                <th className="py-2.5 px-2 text-center font-semibold">Manage Team</th>
                <th className="py-2.5 pl-2 text-center font-semibold">Audit &amp; Export</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6E4DD] dark:divide-[#1E293B]">
              {ALL_ROLES.map((r) => {
                const p = getRolePermissions(r);
                const cell = (ok: boolean) =>
                  ok ? (
                    <Check className="w-4 h-4 mx-auto text-[#047857] dark:text-[#34D399]" aria-label="Allowed" />
                  ) : (
                    <Minus className="w-4 h-4 mx-auto text-[#94A3B8]/40" aria-label="Not allowed" />
                  );
                return (
                  <tr key={r}>
                    <td className="py-2.5 pr-4 font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                      {ROLE_LABELS[r]}
                    </td>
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
      <section className="pace-card rounded-2xl bg-white dark:bg-[#111623] border border-[#E6E4DD] dark:border-[#1E293B] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E6E4DD] dark:border-[#1E293B] flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold inline-flex items-center gap-2 text-[#0F172A] dark:text-[#F8FAFC]">
            <History className="w-4 h-4 text-[#4338CA] dark:text-[#818CF8]" aria-hidden="true" />
            <span>Audit History ({biz.auditLog.length})</span>
          </h2>
          <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            Append-only workspace trail
          </span>
        </div>

        <ul className="divide-y divide-[#E6E4DD] dark:divide-[#1E293B]">
          {biz.auditLog.map((ev) => (
            <li key={ev.id} className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-sm font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                  {ev.summary}
                </div>
                <div className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8] flex flex-wrap items-center gap-1.5">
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
              <span className="font-mono text-xs text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap">
                {ev.timestampIso.slice(0, 10)}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <ConfirmDialog
        open={removeTarget !== null}
        title="Remove team member?"
        body={
          removeTarget
            ? `Remove ${removeTarget.name} (${ROLE_LABELS[removeTarget.role]}) from ${biz.organizationName}?`
            : ''
        }
        confirmLabel="Remove"
        destructive
        onCancel={() => setRemoveTarget(null)}
        onConfirm={() => {
          if (removeTarget) removeTeamMember(removeTarget.id);
          setRemoveTarget(null);
        }}
      />
    </div>
  );
};
