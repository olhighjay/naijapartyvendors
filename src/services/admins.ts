/**
 * Administrator accounts: list, invite, activate, suspend, delete, password flows.
 * SUPER_ADMIN exists only via seed — never created or removed from the UI.
 */
import bcrypt from "bcryptjs";
import type { AdminRole, AdminStatus } from "@/generated/prisma/client";
import { prisma } from "@/services/db";
import { DomainError } from "@/utils/errors";
import { MIN_PASSWORD_LENGTH } from "@/utils/constants";
import {
  issueAdminAuthToken,
  findValidAdminAuthToken,
  markAdminAuthTokenUsed,
  requireAssignableInternalRole,
  revokeAdminInviteTokens,
} from "@/services/admin-auth-tokens";
import {
  sendAdminInviteEmail,
  sendAdminPasswordChangedEmail,
  sendAdminPasswordResetEmail,
} from "@/services/admin-auth-mail";

export { MIN_PASSWORD_LENGTH };
const BCRYPT_ROUNDS = 12;

/** Never include passwordHash in anything returned to callers. */
const safeSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  status: true,
  avatarPath: true,
  note: true,
  invitedAt: true,
  activatedAt: true,
  createdAt: true,
  updatedAt: true,
} as const;

export type SafeAdmin = {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  status: AdminStatus;
  avatarPath: string | null;
  note: string | null;
  invitedAt: Date | null;
  activatedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

const normEmail = (e: string) => e.trim().toLowerCase();

function checkPassword(password: string) {
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new DomainError(
      `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
      "password",
    );
  }
}

/** Unusable hash so INVITED users cannot sign in until they activate. */
async function placeholderPasswordHash() {
  return bcrypt.hash(randomInvitePlaceholder(), BCRYPT_ROUNDS);
}

function randomInvitePlaceholder() {
  return `invite-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export async function listAdmins(): Promise<SafeAdmin[]> {
  return prisma.adminUser.findMany({
    select: safeSelect,
    orderBy: [{ createdAt: "asc" }],
  });
}

export async function getAdminById(id: string): Promise<SafeAdmin | null> {
  return prisma.adminUser.findUnique({ where: { id }, select: safeSelect });
}

export async function countActiveSuperAdmins() {
  return prisma.adminUser.count({
    where: { role: "SUPER_ADMIN", status: "ACTIVE" },
  });
}

export type InviteAdminInput = {
  name: string;
  email: string;
  role: "ADMIN" | "SUPPORT";
  note?: string | null;
};

/**
 * Create an INVITED admin (Admin or Support only) and email an activation link.
 */
export async function inviteAdmin(
  input: InviteAdminInput,
): Promise<{ admin: SafeAdmin; emailSent: boolean; emailError?: string }> {
  requireAssignableInternalRole(input.role);
  const name = input.name.trim();
  if (!name) throw new DomainError("Name is required.", "name");
  const email = normEmail(input.email);
  if (!email) throw new DomainError("Email is required.", "email");
  const note = input.note?.trim() || null;

  if (await prisma.adminUser.findUnique({ where: { email }, select: { id: true } })) {
    throw new DomainError("An administrator with that email already exists.", "email");
  }

  const admin = await prisma.adminUser.create({
    data: {
      name,
      email,
      passwordHash: await placeholderPasswordHash(),
      role: input.role,
      status: "INVITED",
      note,
      invitedAt: new Date(),
    },
    select: safeSelect,
  });

  const token = await issueAdminAuthToken({ adminId: admin.id, type: "INVITE" });
  const mail = await sendAdminInviteEmail({
    to: email,
    name,
    token: token.token,
    note,
  });

  return {
    admin,
    emailSent: mail.ok,
    emailError: mail.ok ? undefined : mail.error,
  };
}

/** Resend invite email for an INVITED user (new token). */
export async function resendAdminInvite(adminId: string) {
  const admin = await prisma.adminUser.findUnique({ where: { id: adminId } });
  if (!admin) throw new DomainError("Administrator not found.");
  if (admin.role === "SUPER_ADMIN") {
    throw new DomainError("The Super Admin account cannot be invited.");
  }
  if (admin.status !== "INVITED") {
    throw new DomainError("Only pending invitations can be resent.");
  }

  const token = await issueAdminAuthToken({ adminId: admin.id, type: "INVITE" });
  const mail = await sendAdminInviteEmail({
    to: admin.email,
    name: admin.name,
    token: token.token,
    note: admin.note,
  });
  if (!mail.ok) {
    throw new DomainError(mail.error || "Could not send the invitation email.");
  }
  return getAdminById(adminId);
}

/** Revoke a pending invite: invalidate tokens and delete the INVITED user. */
export async function revokeAdminInvite(adminId: string) {
  const admin = await prisma.adminUser.findUnique({
    where: { id: adminId },
    select: { id: true, role: true, status: true, avatarPath: true },
  });
  if (!admin) throw new DomainError("Administrator not found.");
  if (admin.role === "SUPER_ADMIN") {
    throw new DomainError("The Super Admin account cannot be revoked.");
  }
  if (admin.status !== "INVITED") {
    throw new DomainError("Only pending invitations can be revoked.");
  }
  await revokeAdminInviteTokens(adminId);
  await prisma.adminUser.delete({ where: { id: adminId } });
  return { id: admin.id, avatarPath: admin.avatarPath };
}

/** Consume invite token and set the first password → ACTIVE. */
export async function activateAdminWithInvite(opts: {
  token: string;
  password: string;
}) {
  checkPassword(opts.password);
  const found = await findValidAdminAuthToken(opts.token, "INVITE");
  if (!found) throw new DomainError("This invitation link is invalid.");
  if (found.state === "used") {
    throw new DomainError("This invitation has already been used.");
  }
  if (found.state === "expired") {
    throw new DomainError("This invitation has expired. Ask an admin to resend it.");
  }

  const { record } = found;
  if (record.admin.status !== "INVITED") {
    throw new DomainError("This account is no longer awaiting activation.");
  }

  const passwordHash = await bcrypt.hash(opts.password, BCRYPT_ROUNDS);
  await prisma.$transaction([
    prisma.adminUser.update({
      where: { id: record.adminId },
      data: {
        passwordHash,
        status: "ACTIVE",
        activatedAt: new Date(),
      },
    }),
    prisma.adminAuthToken.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    }),
  ]);

  return getAdminById(record.adminId);
}

export type UpdateAdminInput = {
  name?: string;
  email?: string;
  role?: AdminRole;
  status?: AdminStatus;
  password?: string;
};

async function assertNotLastSuperAdmin(
  target: { id: string; role: AdminRole; status: AdminStatus },
  next: { role: AdminRole; status: AdminStatus },
) {
  const wasActiveSuper = target.role === "SUPER_ADMIN" && target.status === "ACTIVE";
  const staysActiveSuper = next.role === "SUPER_ADMIN" && next.status === "ACTIVE";
  if (wasActiveSuper && !staysActiveSuper && (await countActiveSuperAdmins()) <= 1) {
    throw new DomainError(
      "This is the only active Super Admin. Create another Super Admin first.",
    );
  }
}

export async function updateAdmin(id: string, input: UpdateAdminInput): Promise<SafeAdmin> {
  const target = await prisma.adminUser.findUnique({ where: { id } });
  if (!target) throw new DomainError("Administrator not found.");

  if (input.role !== undefined && input.role === "SUPER_ADMIN" && target.role !== "SUPER_ADMIN") {
    throw new DomainError("Super Admin cannot be assigned from the app.");
  }
  if (target.role === "SUPER_ADMIN" && input.role !== undefined && input.role !== "SUPER_ADMIN") {
    throw new DomainError("The Super Admin role cannot be changed.");
  }
  if (target.role === "SUPER_ADMIN" && input.name !== undefined && input.name.trim() !== target.name) {
    throw new DomainError("Super Admin name cannot be changed.");
  }
  if (input.email !== undefined && normEmail(input.email) !== target.email) {
    throw new DomainError("Email cannot be changed.");
  }

  await assertNotLastSuperAdmin(target, {
    role: input.role ?? target.role,
    status: input.status ?? target.status,
  });

  const data: {
    name?: string;
    role?: AdminRole;
    status?: AdminStatus;
    passwordHash?: string;
  } = {};

  if (input.name !== undefined && target.role !== "SUPER_ADMIN") {
    const name = input.name.trim();
    if (!name) throw new DomainError("Name is required.", "name");
    data.name = name;
  }
  if (input.role !== undefined) {
    if (input.role !== "ADMIN" && input.role !== "SUPPORT" && input.role !== "SUPER_ADMIN") {
      throw new DomainError("Choose a valid role.", "role");
    }
    data.role = input.role;
  }
  if (input.status !== undefined) data.status = input.status;
  if (input.password) {
    checkPassword(input.password);
    data.passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  }

  return prisma.adminUser.update({ where: { id }, data, select: safeSelect });
}

export async function setAdminAvatarPath(
  adminId: string,
  avatarPath: string | null,
): Promise<SafeAdmin> {
  const existing = await prisma.adminUser.findUnique({
    where: { id: adminId },
    select: { id: true },
  });
  if (!existing) throw new DomainError("Administrator not found.");

  return prisma.adminUser.update({
    where: { id: adminId },
    data: { avatarPath },
    select: safeSelect,
  });
}

export async function disableAdmin(id: string): Promise<SafeAdmin> {
  const target = await prisma.adminUser.findUnique({ where: { id } });
  if (!target) throw new DomainError("Administrator not found.");
  if (target.role === "SUPER_ADMIN") {
    throw new DomainError("The Super Admin account cannot be suspended.");
  }
  if (target.status === "INVITED") {
    throw new DomainError("Pending invitations cannot be suspended. Revoke them instead.");
  }
  return updateAdmin(id, { status: "DISABLED" });
}

export async function enableAdmin(id: string): Promise<SafeAdmin> {
  const target = await prisma.adminUser.findUnique({ where: { id } });
  if (!target) throw new DomainError("Administrator not found.");
  if (target.status === "INVITED") {
    throw new DomainError("Pending invitations must be activated by the invitee.");
  }
  return updateAdmin(id, { status: "ACTIVE" });
}

export async function deleteAdmin(id: string): Promise<{ id: string; avatarPath: string | null }> {
  const target = await prisma.adminUser.findUnique({
    where: { id },
    select: { id: true, role: true, status: true, avatarPath: true },
  });
  if (!target) throw new DomainError("Administrator not found.");
  if (target.role === "SUPER_ADMIN") {
    throw new DomainError("The Super Admin account cannot be removed.");
  }

  await prisma.adminUser.delete({ where: { id } });
  return { id: target.id, avatarPath: target.avatarPath };
}

/**
 * Change password for the signed-in admin (requires current password).
 * Emails a cancel link that can restore the previous hash.
 */
export async function changeOwnPassword(opts: {
  adminId: string;
  currentPassword: string;
  newPassword: string;
}) {
  checkPassword(opts.newPassword);
  const admin = await prisma.adminUser.findUnique({ where: { id: opts.adminId } });
  if (!admin || admin.status !== "ACTIVE") {
    throw new DomainError("Administrator not found.");
  }

  const currentOk = await bcrypt.compare(opts.currentPassword, admin.passwordHash);
  if (!currentOk) {
    throw new DomainError("Current password is incorrect.", "currentPassword");
  }

  const previousPasswordHash = admin.passwordHash;
  const passwordHash = await bcrypt.hash(opts.newPassword, BCRYPT_ROUNDS);
  await prisma.adminUser.update({
    where: { id: admin.id },
    data: { passwordHash },
  });

  const cancelToken = await issueAdminAuthToken({
    adminId: admin.id,
    type: "PASSWORD_CHANGE_CANCEL",
    previousPasswordHash,
  });

  const mail = await sendAdminPasswordChangedEmail({
    to: admin.email,
    name: admin.name,
    cancelToken: cancelToken.token,
  });

  return {
    emailSent: mail.ok,
    emailError: mail.ok ? undefined : mail.error,
  };
}

/** Restore previous password via cancel-change email link. */
export async function cancelPasswordChange(token: string) {
  const found = await findValidAdminAuthToken(token, "PASSWORD_CHANGE_CANCEL");
  if (!found) throw new DomainError("This link is invalid.");
  if (found.state === "used") {
    throw new DomainError("This link has already been used.");
  }
  if (found.state === "expired") {
    throw new DomainError("This link has expired.");
  }
  if (!found.record.previousPasswordHash) {
    throw new DomainError("This link cannot restore a password.");
  }

  await prisma.$transaction([
    prisma.adminUser.update({
      where: { id: found.record.adminId },
      data: { passwordHash: found.record.previousPasswordHash },
    }),
    prisma.adminAuthToken.update({
      where: { id: found.record.id },
      data: { usedAt: new Date() },
    }),
  ]);

  return getAdminById(found.record.adminId);
}

/** Start forgot-password: always succeeds publicly; only emails if account is ACTIVE. */
export async function requestAdminPasswordReset(emailRaw: string) {
  const email = normEmail(emailRaw);
  const admin = await prisma.adminUser.findUnique({ where: { email } });
  if (!admin || admin.status !== "ACTIVE") {
    return { ok: true as const };
  }

  const token = await issueAdminAuthToken({
    adminId: admin.id,
    type: "PASSWORD_RESET",
  });
  const mail = await sendAdminPasswordResetEmail({
    to: admin.email,
    name: admin.name,
    token: token.token,
  });
  if (!mail.ok) {
    throw new DomainError(mail.error || "Could not send the reset email.");
  }
  return { ok: true as const };
}

export async function resetAdminPasswordWithToken(opts: {
  token: string;
  password: string;
}) {
  checkPassword(opts.password);
  const found = await findValidAdminAuthToken(opts.token, "PASSWORD_RESET");
  if (!found) throw new DomainError("This reset link is invalid.");
  if (found.state === "used") {
    throw new DomainError("This reset link has already been used.");
  }
  if (found.state === "expired") {
    throw new DomainError("This reset link has expired. Request a new one.");
  }
  if (found.record.admin.status !== "ACTIVE") {
    throw new DomainError("This account cannot reset a password right now.");
  }

  const passwordHash = await bcrypt.hash(opts.password, BCRYPT_ROUNDS);
  await prisma.$transaction([
    prisma.adminUser.update({
      where: { id: found.record.adminId },
      data: { passwordHash },
    }),
    prisma.adminAuthToken.update({
      where: { id: found.record.id },
      data: { usedAt: new Date() },
    }),
  ]);

  return getAdminById(found.record.adminId);
}

// Used to keep response time similar when the email is unknown.
let dummyHash: Promise<string> | undefined;
const getDummyHash = () =>
  (dummyHash ??= bcrypt.hash("not-a-real-password", BCRYPT_ROUNDS));

/** Returns the admin for correct credentials of an ACTIVE account, else null. */
export async function verifyPassword(
  email: string,
  password: string,
): Promise<SafeAdmin | null> {
  const admin = await prisma.adminUser.findUnique({
    where: { email: normEmail(email) },
  });
  const ok = await bcrypt.compare(
    password,
    admin?.passwordHash ?? (await getDummyHash()),
  );
  if (!admin || !ok || admin.status !== "ACTIVE") return null;

  const { passwordHash: _omit, ...safe } = admin;
  void _omit;
  return safe;
}
