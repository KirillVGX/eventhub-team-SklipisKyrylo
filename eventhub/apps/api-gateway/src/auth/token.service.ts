import { createHash, randomBytes, randomUUID } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type { User } from "@prisma/client";
import { PinoLogger } from "nestjs-pino";
import { InvalidRefreshToken } from "../common/problem/domain-errors";
import { env } from "../config/env";
import { PrismaService } from "../prisma/prisma.service";

export const REFRESH_TTL_MS = env.REFRESH_TTL_DAYS * 86_400_000;

// Токен — 256 випадкових бітів, тому швидкого sha256 тут достатньо.
const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

@Injectable()
export class TokenService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly logger: PinoLogger,
  ) {}

  async issuePair(user: User, familyId: string = randomUUID()) {
    const accessToken = await this.jwt.signAsync(
      { sub: user.id, role: user.role },
      { secret: env.JWT_ACCESS_SECRET, expiresIn: env.JWT_ACCESS_TTL_SECONDS },
    );
    const refreshToken = randomBytes(32).toString("base64url");
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        familyId,
        tokenHash: sha256(refreshToken),
        expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
      },
    });
    return { accessToken, refreshToken };
  }

  async rotate(raw: string) {
    const token = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: sha256(raw) },
      include: { user: true },
    });
    if (!token || token.revokedAt || token.expiresAt < new Date()) throw new InvalidRefreshToken();
    if (token.usedAt) return this.reuseDetected(token.familyId);

    // умова usedAt: null робить позначку атомарною: із двох паралельних запитів виграє один
    const { count } = await this.prisma.refreshToken.updateMany({
      where: { id: token.id, usedAt: null },
      data: { usedAt: new Date() },
    });
    if (count === 0) return this.reuseDetected(token.familyId);

    return { ...(await this.issuePair(token.user, token.familyId)), user: token.user };
  }

  async revokeByToken(raw: string): Promise<void> {
    const token = await this.prisma.refreshToken.findUnique({ where: { tokenHash: sha256(raw) } });
    if (token) await this.revoke({ familyId: token.familyId });
  }

  async revokeAll(userId: string): Promise<void> {
    await this.revoke({ userId });
  }

  private async revoke(where: { familyId?: string; userId?: string }): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { ...where, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private async reuseDetected(familyId: string): Promise<never> {
    await this.revoke({ familyId });
    this.logger.warn({ familyId }, "refresh token reuse detected");
    throw new InvalidRefreshToken();
  }
}
