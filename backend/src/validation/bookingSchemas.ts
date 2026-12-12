import { z } from "zod";

const BAD_TICKETS = "Tickets must be a whole number of at least 1";

/** Body of POST /api/events/:id/book. */
export const bookTicketsSchema = z.object({
  tickets: z.int({ error: BAD_TICKETS }).min(1, BAD_TICKETS),
});

export type BookTicketsInput = z.infer<typeof bookTicketsSchema>;
