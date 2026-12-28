import { SetMetadata } from "@nestjs/common";
import type { Role } from "@prisma/client";

export const ROLES_KEY = "roles";

// Декоратор нічого не перевіряє — лише записує список ролей у метадані.
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
