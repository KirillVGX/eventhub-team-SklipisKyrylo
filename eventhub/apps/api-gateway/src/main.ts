import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import cookieParser from "cookie-parser";
import { Logger } from "nestjs-pino";
import { AppModule } from "./app.module";
import { ZodValidationPipe } from "./common/validation/zod-validation.pipe";
import { env } from "./config/env";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get(Logger));
  app.enableShutdownHooks();
  app.use(cookieParser()); // без цього req.cookies буде undefined
  app.useGlobalPipes(new ZodValidationPipe());

  // Дозволяємо запити з dev-сервера Vite.
  app.enableCors({ origin: env.WEB_ORIGIN, credentials: true, exposedHeaders: ["x-request-id"] });

  await app.listen(env.PORT);
  app.get(Logger).log(`api-gateway слухає http://localhost:${env.PORT}`, "Bootstrap");
}

void bootstrap();
