import { Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { GoogleController } from "./google.controller";
import { GoogleService } from "./google.service";
import { JwtAuthGuard } from "./jwt-auth.guard";
import { TokenService } from "./token.service";

@Module({
  imports: [JwtModule.register({})],
  controllers: [AuthController, GoogleController],
  providers: [AuthService, GoogleService, TokenService, JwtAuthGuard],
  exports: [JwtModule, JwtAuthGuard],
})
export class AuthModule {}
