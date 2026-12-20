import { z } from "zod";
import { registry } from "../openapi.ts";
import { UserResponseSchema } from "./auth.validator.ts";

export const AnnouncementParamsSchema = z.object({
  id: z.string().regex(/^[1-9][0-9]*$/),
});

export const CreateAnnouncementSchema = registry.register(
  "CreateAnnouncement",
  z.object({
    title: z.string().min(5).max(50),
    description: z.string().min(10),
    price: z.coerce.number().positive(),
    category: z.enum(["sale", "service", "job", "other"]),
  }),
);

export const UpdateAnnouncementSchema = registry.register(
  "UpdateAnnouncement",
  CreateAnnouncementSchema.partial(),
);

export const GetAnnouncementsQuerySchema = z.object({
  search: z.string().optional(),
  sort: z.enum(["newest", "oldest"]).default("newest"),
  page: z.coerce.number().int().positive().default(1),
});

const CreateAnnouncementFormSchema = registry.register(
  "CreateAnnouncementForm",
  z.object({
    ...CreateAnnouncementSchema.shape,
    image: z
      .string()
      .openapi({
        type: "string",
        format: "binary",
      })
      .optional(),
  }),
);

const UpdateAnnouncementFormSchema = registry.register(
  "UpdateAnnouncementForm",
  z.object({
    ...UpdateAnnouncementSchema.shape,
    image: z
      .string()
      .openapi({
        type: "string",
        format: "binary",
      })
      .optional(),
  }),
);

const AnnouncementResponseSchema = registry.register(
  "AnnouncementResponse",
  z.object({
    id: z.number().int(),
    title: z.string(),
    description: z.string(),
    price: z.number(),
    category: z.enum(["sale", "service", "job", "other"]),
    imageUrl: z.string().nullable(),
    createdAt: z.string().openapi({ format: "date-time" }),
    updatedAt: z.string().openapi({ format: "date-time" }),
    user: UserResponseSchema,
  }),
);

const PaginationSchema = registry.register(
  "Pagination",
  z.object({
    total: z.number().int(),
    page: z.number().int(),
    totalPages: z.number().int(),
    perPage: z.number().int(),
  }),
);

const AnnouncementsResponseSchema = registry.register(
  "AnnouncementsResponse",
  z.object({
    data: z.array(AnnouncementResponseSchema),
    pagination: PaginationSchema,
  }),
);

export type AnnouncementParams = z.infer<typeof AnnouncementParamsSchema>;
export type CreateAnnouncementBody = z.infer<typeof CreateAnnouncementSchema>;
export type UpdateAnnouncementBody = z.infer<typeof UpdateAnnouncementSchema>;
export type GetAnnouncementsQuery = z.infer<typeof GetAnnouncementsQuerySchema>;

registry.registerPath({
  method: "get",
  path: "/announcements",
  tags: ["Announcements"],
  summary: "Get announcements with pagination, search and sorting",
  request: {
    query: GetAnnouncementsQuerySchema,
  },
  responses: {
    200: {
      description: "List of announcements with pagination",
      content: {
        "application/json": { schema: AnnouncementsResponseSchema },
      },
    },
    400: { description: "Invalid query parameters" },
  },
});

registry.registerPath({
  method: "get",
  path: "/announcements/{id}",
  tags: ["Announcements"],
  summary: "Get announcement by ID",
  request: {
    params: AnnouncementParamsSchema,
  },
  responses: {
    200: {
      description: "Announcement retrieved successfully",
      content: {
        "application/json": { schema: AnnouncementResponseSchema },
      },
    },
    400: { description: "Invalid parameters" },
    404: { description: "Announcement not found" },
  },
});

registry.registerPath({
  method: "post",
  path: "/announcements",
  tags: ["Announcements"],
  summary: "Create a new announcement",
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: {
        "multipart/form-data": {
          schema: CreateAnnouncementFormSchema,
        },
      },
    },
  },
  responses: {
    201: {
      description: "Announcement created successfully",
      content: {
        "application/json": { schema: AnnouncementResponseSchema },
      },
    },
    400: { description: "Invalid parameters" },
    401: { description: "Authentication required" },
    422: { description: "Validation failed" },
  },
});

registry.registerPath({
  method: "patch",
  path: "/announcements/{id}",
  tags: ["Announcements"],
  summary: "Update an announcement",
  security: [{ bearerAuth: [] }],
  request: {
    params: AnnouncementParamsSchema,
    body: {
      content: {
        "multipart/form-data": {
          schema: UpdateAnnouncementFormSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: "Announcement updated successfully",
      content: {
        "application/json": { schema: AnnouncementResponseSchema },
      },
    },
    400: { description: "Invalid parameters or file upload error" },
    401: { description: "Authentication required" },
    403: { description: "Access denied" },
    404: { description: "Announcement not found" },
    422: { description: "Validation failed" },
  },
});

registry.registerPath({
  method: "delete",
  path: "/announcements/{id}",
  tags: ["Announcements"],
  summary: "Delete an announcement",
  security: [{ bearerAuth: [] }],
  request: {
    params: AnnouncementParamsSchema,
  },
  responses: {
    204: { description: "Announcement deleted successfully" },
    400: { description: "Invalid file type, size or field" },
    401: { description: "Authentication required" },
    403: { description: "Access denied" },
    404: { description: "Announcement not found" },
  },
});
