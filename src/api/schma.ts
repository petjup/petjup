import { sqliteTable, integer, text, numeric } from "drizzle-orm/sqlite-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// 1. 상태(status)에 사용할 유니온 타입 정의 (SQLite는 ENUM이 없으므로 애플리게이션 단에서 관리)
export const findTypeValues = [
    "dog-find",
    "cat-find",
    "dog-pickup",
    "cat-pickup",
    "dog-adopt",
    "cat-adopt"
] as const;

export type FindType = (typeof findTypeValues)[number];

// 2. Drizzle ORM 테이블 정의 (board_find)
export const boardFind = sqliteTable("board_find", {
    id: integer("id").primaryKey({ autoIncrement: true }),

    // SQLite CHECK 제약조건 대신 애플리게이션 레이어(Zod) 및 DB 기본값 지정
    status: text("status").$type<FindType>().notNull().default("dog-find"),
    informant: text("informant").notNull().default("익명"),

    // 🛠️ 해결: .default(null)을 지우면 자동으로 NULL 허용 컬럼이 됩니다.

    title: text("title").notNull(),
    petName: text("pet_name"),
    breed: text("breed").default("믹스(모름)"),
    age: integer("age"),
    description: text("description").notNull(),

    // 위치 정보 (D1/SQLite 환경에 맞춰 numeric으로 매핑)
    latitude: numeric("latitude").notNull(),
    longitude: numeric("longitude").notNull(),
    addressName: text("address_name"),

    // 💡 미디어 정보 (0번 인덱스가 대표 이미지인 최대 3개의 배열 구조)
    imageUrls: text("image_urls", { mode: "json" })
        .$type<string[]>()
        .notNull()
        .default([]),
    videoUrl: text("video_url"),

    views: integer("views").default(0),
    likes: integer("likes").default(0),

    // 시간 정보 (D1이 지원하는 SQLite의 CURRENT_TIMESTAMP 문자열 연동)
    createdAt: text("created_at").default("(CURRENT_TIMESTAMP)"),
    updatedAt: text("updated_at").default("(CURRENT_TIMESTAMP)")
});

// 3. Zod 스키마 정의 (데이터 검증 및 타입 추론용)

// [Insert] 게시물 등록 시 검증 규칙
export const insertBoardFindSchema = createInsertSchema(boardFind, {
    status: z.enum(findTypeValues),
    title: z.string().min(1, "제목을 입력해주세요."),
    description: z.string().min(1, "상황 설명을 입력해주세요."),
    // 위/경도는 클라이언트에서 숫자로 올 수 있으므로 변환 처리
    latitude: z.union([z.number(), z.string()]).transform((val) => String(val)),
    longitude: z
        .union([z.number(), z.string()])
        .transform((val) => String(val)),
    // 💡 이미지 최대 3개 제한 및 URL 형식 검증 추가
    imageUrls: z
        .array(z.string().url("올바른 URL 형식이 아닙니다."))
        .max(3, "이미지는 최대 3개까지 등록 가능합니다.")
        .default([]),
    videoUrl: z
        .string()
        .url("올바른 URL 형식이 아닙니다.")
        .nullable()
        .optional()
});

// [Select] 데이터베이스 조회 결과 검증 및 타입 추론용
export const selectBoardFindSchema = createSelectSchema(boardFind);

// 4. TypeScript 타입 추출 (Hono, Astro 등에서 import하여 사용 가능)
export type BoardFind = z.infer<typeof selectBoardFindSchema>;
export type NewBoardFind = z.infer<typeof insertBoardFindSchema>;
