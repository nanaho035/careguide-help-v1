import { z } from 'zod';

export const AssessInput = z.object({
  ageBand: z.enum(['65+', '50-64', '<50']).optional().default('65+'),
  economy: z.enum(['general','mid-low','low']),
  hasForeignCaregiver: z.boolean(),
  adlCount: z.number().int().min(0).max(5),
  recentHospitalization: z.boolean()
});
export type TAssessInput = z.infer<typeof AssessInput>;

export const CopayInput = z.object({
  level: z.enum(['L2','L3','L4','L5','L6','L7','L8']),
  economy: z.enum(['general','mid-low','low']),
  services: z.array(z.object({
    code: z.enum(['home','daycare','respite']),
    freqPerWeek: z.number().int().min(0).max(7)
  })),
  rural: z.boolean().optional().default(false),
  hasForeignCaregiver: z.boolean().optional().default(false)
});
export type TCopayInput = z.infer<typeof CopayInput>;

export const LeadInput = z.object({
  name: z.string().min(1),
  phone: z.string().min(6),
  email: z.string().email().optional().or(z.literal('')),
  city: z.string(),
  service: z.string(),
  providerId: z.string().optional(),
  extra: z.record(z.string(), z.unknown()).optional()
});
export type TLeadInput = z.infer<typeof LeadInput>;
