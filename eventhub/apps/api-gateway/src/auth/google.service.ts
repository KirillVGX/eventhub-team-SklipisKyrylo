import { createHash, randomBytes } from "node:crypto";
import { Injectable } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { OAuth2Client, CodeChallengeMethod, TokenPayload } from "google-auth-library";
import { OAuthNotConfigured, OAuthStateMismatch } from "../common/problem/domain-errors";
import { env } from "../config/env";

export interface OAuthFlow {
  state: string; // захист від login CSRF
  verifier: string; // PKCE: секрет, що лишається в нас
  nonce: string; // захист від повторного використання id_token
  linkUserId?: string; // лише для прив'язування з кабінету
}

const random = () => randomBytes(32).toString("base64url");
const FLOW_SECRET = `${env.JWT_ACCESS_SECRET}:oauth-flow`;

@Injectable()
export class GoogleService {
  constructor(private readonly jwt: JwtService) {}

  private client(): OAuth2Client {
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) throw new OAuthNotConfigured();
    return new OAuth2Client(env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET, env.GOOGLE_REDIRECT_URI);
  }

  /** Адреса сторінки згоди та вміст cookie потоку. */
  async start(linkUserId?: string): Promise<{ url: string; cookie: string }> {
    const client = this.client();
    const flow: OAuthFlow = { state: random(), verifier: random(), nonce: random(), linkUserId };
    const url = client.generateAuthUrl({
      response_type: "code",
      scope: ["openid", "email", "profile"],
      state: flow.state,
      nonce: flow.nonce,
      code_challenge: createHash("sha256").update(flow.verifier).digest("base64url"),
      code_challenge_method: CodeChallengeMethod.S256,
      prompt: "select_account",
    });
    // cookie підписана: користувач не може підставити чужий linkUserId
    return { url, cookie: await this.jwt.signAsync({ ...flow }, { secret: FLOW_SECRET, expiresIn: 600 }) };
  }

  async readFlow(cookie: unknown): Promise<OAuthFlow | undefined> {
    if (typeof cookie !== "string") return undefined;
    return this.jwt.verifyAsync<OAuthFlow>(cookie, { secret: FLOW_SECRET }).catch(() => undefined);
  }

  async finish(code: string, flow: OAuthFlow): Promise<TokenPayload> {
    const client = this.client();
    const { tokens } = await client.getToken({ code, codeVerifier: flow.verifier });
    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token!,
      audience: env.GOOGLE_CLIENT_ID!, // без audience підійшов би токен, виданий іншому сайту
    });
    const claims = ticket.getPayload();
    if (!claims || claims.nonce !== flow.nonce) throw new OAuthStateMismatch();
    return claims;
  }
}
