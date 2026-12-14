import { normalizeTagName, TAG_MESSAGES } from '@repo/shared';
import { z } from 'zod';

export const renameTagSchema = z.object({
  name: z.string(TAG_MESSAGES.nameInvalid).transform((value, context) => {
    const name = normalizeTagName(value);
    if (name !== null) return name;
    context.addIssue({ code: 'custom', message: TAG_MESSAGES.nameInvalid });
    return z.NEVER;
  }),
});

export const tagParamsSchema = z.object({
  id: z.uuid(TAG_MESSAGES.tagNotFound),
});

export type RenameTagInput = z.infer<typeof renameTagSchema>;
export type TagParams = z.infer<typeof tagParamsSchema>;
