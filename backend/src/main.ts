import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Allow the frontend to call this API
  app.enableCors({
    origin: [
      'http://localhost:3000',
      'https://careflow-marufbytes.vercel.app',
      ...(process.env.FRONTEND_URL
        ? process.env.FRONTEND_URL.split(',')
            .map((u) => u.trim().replace(/\/$/, ''))
            .filter(Boolean)
        : []),
    ],
    credentials: true,
  });

  // Validate every request body using the DTO classes
  // whitelist: strips unknown fields, transform: converts payloads into DTO instances
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  // Swagger API docs at /api/docs
  const swaggerConfig = new DocumentBuilder()
    .setTitle('CareFlow API')
    .setDescription('Multi-Branch Healthcare & Live Queue System')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  const port = process.env.PORT || 3001;
  await app.listen(port, '0.0.0.0');
  console.log(`CareFlow API running on http://localhost:${port}`);
  console.log(`Swagger docs at http://localhost:${port}/api/docs`);
}
void bootstrap();