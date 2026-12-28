import { randomBytes } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { Prisma, User } from "@prisma/client";
import argon2 from "argon2";
import type { TokenPayload } from "google-auth-library";
import type { LoginBody, RegisterBody, User as UserDto } from "@eventhub/contracts";
import {
  AccountExistsWithPassword,
  AuthenticationRequired,
  EmailTaken,
  GoogleAlreadyLinked,
  InvalidCredentials,
  OAuthEmailNotVerified,
} from "../common/problem/domain-errors";
import { PrismaService } from "../prisma/prisma.service";
import { TokenService } from "./token.service";

const ARGON = { type: argon2.argon2id, memoryCost: 65536, timeCost: 3 } as const;

// назовні — лише ці поля: passwordHash не повинен залишати сервер
export const toUserDto = (user: User): UserDto => ({
  id: user.id,
  email: user.email,
  role: user.role.toLowerCase() as UserDto["role"],
});

@Injectable()
export class AuthService {
  private dummyHash?: Promise<string>;

  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokenService,
  ) {}

  async register(body: RegisterBody) {
    const passwordHash = await argon2.hash(body.password, ARGON);
    try {
      const user = await this.prisma.user.create({ data: { email: body.email, passwordHash } });
      return { ...(await this.tokens.issuePair(user)), user };
    } catch (err) {
      // унікальність перевіряє база: findUnique перед create програв би гонку
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw new EmailTaken();
      }
      throw err;
    }
  }

  async login(body: LoginBody) {
    const user = await this.prisma.user.findUnique({ where: { email: body.email } });
    // пароль перевіряється завжди, щоб час відповіді не видав, чи є така пошта
    this.dummyHash ??= argon2.hash(randomBytes(16).toString("hex"), ARGON);
    const ok = await argon2.verify(user?.passwordHash ?? (await this.dummyHash), body.password);
    if (!user || !ok) throw new InvalidCredentials();
    return { ...(await this.tokens.issuePair(user)), user };
  }

  async loginWithGoogle(claims: TokenPayload): Promise<User> {
    // 1. уже прив'язаний — за парою «провайдер + sub», а не за поштою
    const linked = await this.prisma.oAuthAccount.findUnique({
      where: { provider_providerSubject: { provider: "google", providerSubject: claims.sub } },
      include: { user: true },
    });
    if (linked) return linked.user;

    if (!claims.email || claims.email_verified !== true) throw new OAuthEmailNotVerified();
    const email = claims.email.toLowerCase();
    const account = { provider: "google", providerSubject: claims.sub };

    // 2. пошта вже є: прив'язуємо, лише якщо її підтверджено з обох боків
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      if (!existing.emailVerified) throw new AccountExistsWithPassword();
      await this.prisma.oAuthAccount.create({ data: { ...account, userId: existing.id } });
      return existing;
    }

    // 3. новий користувач — без пароля
    return this.prisma.user.create({
      data: { email, emailVerified: true, oauthAccounts: { create: account } },
    });
  }

  async linkGoogle(userId: string, providerSubject: string): Promise<void> {
    const where = { provider_providerSubject: { provider: "google", providerSubject } };
    const linked = await this.prisma.oAuthAccount.findUnique({ where });
    if (linked && linked.userId !== userId) throw new GoogleAlreadyLinked();
    if (!linked) await this.prisma.oAuthAccount.create({ data: { userId, provider: "google", providerSubject } });
  }

  async me(id: string): Promise<User> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new AuthenticationRequired();
    return user;
  }
}
