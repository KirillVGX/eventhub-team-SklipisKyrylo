import { Controller, Get, HttpCode, Logger, Post, Query, Req, Res, UseGuards } from "@nestjs/common";
import type { CookieOptions, Request, Response } from "express";
import { OAuthStateMismatch } from "../common/problem/domain-errors";
import { toProblem } from "../common/problem/problem";
import { env } from "../config/env";
import { setRefreshCookie } from "./auth.controller";
import { AuthService } from "./auth.service";
import { CurrentUser } from "./current-user.decorator";
import { GoogleService } from "./google.service";
import { AuthUser, JwtAuthGuard } from "./jwt-auth.guard";
import { TokenService } from "./token.service";

const FLOW_COOKIE = "oauthFlow";
const flowCookie: CookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  // Lax, а не Strict: повернення з Google — перехід з іншого сайту
  sameSite: "lax",
  path: "/auth",
};

@Controller("auth/google")
export class GoogleController {
  private readonly logger = new Logger(GoogleController.name);

  constructor(
    private readonly google: GoogleService,
    private readonly auth: AuthService,
    private readonly tokens: TokenService,
  ) {}

  @Get()
  async start(@Res() res: Response): Promise<void> {
    try {
      const { url, cookie } = await this.google.start();
      res.cookie(FLOW_COOKIE, cookie, { ...flowCookie, maxAge: 600_000 });
      res.redirect(url);
    } catch (err) {
      res.redirect(`/login?oauthError=${this.codeOf(err)}`);
    }
  }

  // Прив'язування: користувач уже довів, хто він, своєю сесією, а Google — поштою.
  @Post("link")
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  async link(@CurrentUser() user: AuthUser, @Res({ passthrough: true }) res: Response) {
    const { url, cookie } = await this.google.start(user.id);
    res.cookie(FLOW_COOKIE, cookie, { ...flowCookie, maxAge: 600_000 });
    return { url };
  }

  // Маршрут відкривається переходом браузера, тому помилки — перенаправлення, а не JSON.
  @Get("callback")
  async callback(
    @Query("code") code: string | undefined,
    @Query("state") state: string | undefined,
    @Query("error") error: string | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    const flow = await this.google.readFlow(req.cookies[FLOW_COOKIE]);
    res.clearCookie(FLOW_COOKIE, flowCookie); // одноразово
    try {
      if (error) throw new OAuthStateMismatch(); // натиснули «Скасувати»
      if (!flow || !code || state !== flow.state) throw new OAuthStateMismatch();
      const claims = await this.google.finish(code, flow);
      if (flow.linkUserId) {
        await this.auth.linkGoogle(flow.linkUserId, claims.sub);
        res.redirect("/me?linked=1");
        return;
      }
      const user = await this.auth.loginWithGoogle(claims);
      const { refreshToken } = await this.tokens.issuePair(user);
      setRefreshCookie(res, refreshToken);
      res.redirect("/me");
    } catch (err) {
      res.redirect(`${flow?.linkUserId ? "/me" : "/login"}?oauthError=${this.codeOf(err)}`);
    }
  }

  private codeOf(err: unknown): string {
    const { type, status } = toProblem(err);
    if (status === 500) this.logger.error(err);
    return encodeURIComponent(type.replace("/errors/", ""));
  }
}
