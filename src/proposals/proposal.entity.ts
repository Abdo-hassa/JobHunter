import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../users/user.entity';

@Entity('proposals')
export class Proposal {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  jobId: string;

  @Column()
  jobTitle: string;

  @Column('text')
  jobDescription: string;

  @Column('simple-array', { nullable: true })
  jobSkills: string[];

  @Column('text')
  content: string;

  @Column({ nullable: true })
  bidAmount: number;

  @Column({ default: 'professional' })
  tone: string;

  @CreateDateColumn()
  createdAt: Date;
}
