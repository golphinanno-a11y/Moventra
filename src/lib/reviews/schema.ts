import { z } from "zod";

export const ReviewSortSchema = z.enum(["helpful", "recent", "controversial"]);

export const CreateReviewSchema = z.object({
  content: z.string().trim().min(1).max(3000),
  rating: z.number().int().min(1).max(10),
  authorName: z.string().trim().min(2).max(40),
});

export const UpdateReviewSchema = CreateReviewSchema.extend({
  expectedUpdatedAt: z.string().datetime(),
});

export const ReviewCursorSchema = z.string().max(512).optional();

export const ReviewLimitSchema = z.coerce.number().int().min(1).max(50);

export const ReviewVoteSchema = z.object({
  helpful: z.boolean(),
});

export const ReviewFlagReasonSchema = z.enum([
  "spam",
  "harassment",
  "spoilers",
  "profanity",
  "other",
]);

export const ReviewFlagSchema = z.object({
  reason: ReviewFlagReasonSchema.optional(),
});

export const ReviewUndoSchema = z.object({
  undoToken: z.string().uuid(),
});

export const ReviewSessionSchema = z.object({
  token: z.string().min(1).max(256),
  name: z.string().trim().min(2).max(40),
});

export type ReviewSort = z.infer<typeof ReviewSortSchema>;
export type CreateReview = z.infer<typeof CreateReviewSchema>;
export type UpdateReview = z.infer<typeof UpdateReviewSchema>;
export type ReviewVote = z.infer<typeof ReviewVoteSchema>;
export type ReviewFlag = z.infer<typeof ReviewFlagSchema>;
