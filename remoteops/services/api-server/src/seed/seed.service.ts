import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';

@Injectable()
export class SeedService implements OnModuleInit {
  private readonly log = new Logger(SeedService.name);

  constructor(
    @InjectRepository(User)
    private readonly users: Repository<User>,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit(): Promise<void> {
    const count = await this.users.count();
    if (count > 0) return;

    const email =
      this.config.get<string>('ADMIN_EMAIL') ?? 'admin@remoteops.local';
    const password =
      this.config.get<string>('ADMIN_PASSWORD') ?? 'changeme';
    const hash = await bcrypt.hash(password, 10);

    await this.users.save(
      this.users.create({
        email,
        passwordHash: hash,
        name: 'Administrateur',
        role: 'admin',
      }),
    );

    this.log.warn(
      `Utilisateur initial créé : ${email} / ${password} — changez le mot de passe en production.`,
    );
  }
}
