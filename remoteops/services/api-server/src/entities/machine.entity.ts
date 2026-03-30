import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

/** Accès non assisté autorisé vs assistance ponctuelle uniquement (base produit). */
export type MachineAccessMode = 'on_demand' | 'unattended_allowed';

@Entity('machines')
export class Machine {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  hostname: string;

  @Column({ type: 'varchar', length: 128, nullable: true })
  osVersion: string | null;

  /** Dernier état persisté (présence temps réel via WebSocket en complément). */
  @Column({ type: 'varchar', length: 16, default: 'offline' })
  status: 'online' | 'offline';

  @Column({ type: 'timestamptz', nullable: true })
  lastSeenAt: Date | null;

  @Column({ type: 'varchar', length: 32, default: 'unattended_allowed' })
  accessMode: MachineAccessMode;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
