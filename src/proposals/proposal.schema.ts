import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type ProposalDocument = HydratedDocument<Proposal>;

@Schema({ timestamps: { createdAt: true, updatedAt: false }, toJSON: { virtuals: true }, toObject: { virtuals: true } })
export class Proposal {
  @Prop({ required: true })
  userId: string;

  @Prop({ required: true })
  jobId: string;

  @Prop({ required: true })
  jobTitle: string;

  @Prop({ required: true })
  jobDescription: string;

  @Prop({ type: [String] })
  jobSkills: string[];

  @Prop({ required: true })
  content: string;

  @Prop()
  bidAmount: number;

  @Prop({ default: 'professional' })
  tone: string;

  createdAt: Date;
}

export const ProposalSchema = SchemaFactory.createForClass(Proposal);
