import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivityModule } from './activity/activity.module';
import { AgentsModule } from './agents/agents.module';
import { AuthModule } from './auth/auth.module';
import { MachinesModule } from './machines/machines.module';
import { PresenceModule } from './realtime/presence.module';
import { RealtimeModule } from './realtime/realtime.module';
import { SeedModule } from './seed/seed.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (config: ConfigService) => {
        const databaseUrl = config.get<string>('DATABASE_URL');
        const base = {
          type: 'postgres' as const,
          autoLoadEntities: true,
          synchronize: true,
        };
        if (databaseUrl?.trim()) {
          return { ...base, url: databaseUrl.trim() };
        }
        return {
          ...base,
          host: config.get<string>('DATABASE_HOST', 'localhost'),
          port: config.get<number>('DATABASE_PORT', 5432),
          username: config.get<string>('DATABASE_USER', 'remoteops'),
          password: config.get<string>('DATABASE_PASSWORD', 'remoteops'),
          database: config.get<string>('DATABASE_NAME', 'remoteops'),
        };
      },
      inject: [ConfigService],
    }),
    PresenceModule,
    ActivityModule,
    MachinesModule,
    AuthModule,
    AgentsModule,
    RealtimeModule,
    SeedModule,
  ],
})
export class AppModule {}
