import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from "@nestjs/common";
import type { CookieOptions, Request, Response } from "express";
import type { User } from "@prisma/client";
import { InvalidRefreshToken } from "../common/problem/domain-errors";
import { env } from "../config/env";
import { LoginDto, RegisterDto } from "./auth.dto";
import { AuthService, toUserDto } from "./auth.service";
import { CurrentUser } from "./current-user.decorator";
import { AuthUser, JwtAuthGuard } from "./jwt-auth.guard";
import { REFRESH_TTL_MS, TokenService } from "./token.service";

const COOKIE = "refreshToken";
const cookieOptions: CookieOptions = {
  httpOnly: true, // JavaScript на сторінці не має доступу
  secure: env.NODE_ENV === "production",
  sameSite: "strict", // захист від CSRF
  path: "/auth",
};

export function setRefreshCookie(res: Response, token: string): void {
  res.cookie(COOKIE, token, { ...cookieOptions, maxAge: REFRESH_TTL_MS });
}

interface Session {
  accessToken: string;
  refreshToken: string;
  user: User;
}

@Controller("auth")
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly tokens: TokenService,
  ) {}

  @Post("register")
  async register(@Body() body: RegisterDto, @Res({ passthrough: true }) res: Response) {
    return this.respond(res, await this.auth.register(body));
  }

  @Post("login")
  @HttpCode(200)
  async login(@Body() body: LoginDto, @Res({ passthrough: true }) res: Response) {
    return this.respond(res, await this.auth.login(body));
  }

  @Post("refresh")
  @HttpCode(200)
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const raw: unknown = req.cookies[COOKIE];
    if (typeof raw !== "string") throw new InvalidRefreshToken();
    return this.respond(res, await this.tokens.rotate(raw));
  }

  @Post("logout")
  @HttpCode(204)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response): Promise<void> {
    const raw: unknown = req.cookies[COOKIE];
    if (typeof raw === "string") await this.tokens.revokeByToken(raw);
    res.clearCookie(COOKIE, cookieOptions);
  }

  // Access-токени інших пристроїв ще діють до кінця свого TTL: guard не ходить у базу.
  @Post("logout-all")
  @HttpCode(204)
  @UseGuards(JwtAuthGuard)
  async logoutAll(@CurrentUser() user: AuthUser, @Res({ passthrough: true }) res: Response): Promise<void> {
    await this.tokens.revokeAll(user.id);
    res.clearCookie(COOKIE, cookieOptions);
  }

  @Get("me")
  @UseGuards(JwtAuthGuard)
  async me(@CurrentUser() user: AuthUser) {
    return toUserDto(await this.auth.me(user.id));
  }

  /** Refresh-токен іде лише в cookie, у тіло відповіді не потрапляє. */
  private respond(res: Response, { accessToken, refreshToken, user }: Session) {
    setRefreshCookie(res, refreshToken);
    return { accessToken, user: toUserDto(user) };
  }
}
