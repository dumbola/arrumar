import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

import { PrismaLogger } from './logger/prisma.logger';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';
import { HttpAdapterHost } from '@nestjs/core';

async function bootstrap() {
    const app = await NestFactory.create(AppModule, { bufferLogs: true });

    const logger = app.get(PrismaLogger);
    app.useLogger(logger);

    const httpAdapter = app.get(HttpAdapterHost);
    app.useGlobalFilters(new AllExceptionsFilter(httpAdapter, logger));

    app.enableCors({
        origin: '*',
        methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
        credentials: true,
    });
    await app.listen(4000);
    console.log('API is running on http://localhost:4000');
}
bootstrap();
