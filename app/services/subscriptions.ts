import "server-only";
import { db } from "@/app/lib/db";
import { parseBoard, type Board } from "@/app/services/boards";
import { parseCategory, titleMatchesCategory, type Category } from "@/app/services/categories";

export interface Subscription {
  userId: string;
  board: Board;
  keyword: string;
  category: Category;
  /** PTT ID（小寫）；'' = 不限作者 */
  author: string;
  active: boolean;
  createdAt: string;
}

interface SubscriptionRow {
  user_id: string;
  board: string;
  keyword: string;
  category: string;
  author: string;
  active: boolean;
  created_at: Date;
}

function toSubscription(row: SubscriptionRow): Subscription {
  return {
    userId: row.user_id,
    board: parseBoard(row.board),
    keyword: row.keyword,
    category: parseCategory(row.category),
    author: row.author,
    active: row.active,
    createdAt: row.created_at.toISOString(),
  };
}

export function normalizeKeyword(keyword: string): string {
  return keyword.trim().toLowerCase();
}

export function normalizeAuthor(author: string): string {
  return author.trim().toLowerCase();
}

export interface SubscriptionKey {
  board: Board;
  keyword: string;
  category: Category;
  author: string;
}

export async function listSubscriptions(userId: string): Promise<Subscription[]> {
  const { rows } = await db.query<SubscriptionRow>(
    "SELECT * FROM subscriptions WHERE user_id = $1 ORDER BY board, created_at",
    [userId]
  );
  return rows.map(toSubscription);
}

export async function subscribe(userId: string, { board, keyword, category, author }: SubscriptionKey): Promise<void> {
  await db.query(
    `INSERT INTO subscriptions (user_id, board, keyword, category, author) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (user_id, board, keyword, category, author) DO UPDATE SET active = true`,
    [userId, board, normalizeKeyword(keyword), category, normalizeAuthor(author)]
  );
}

export async function unsubscribe(userId: string, { board, keyword, category, author }: SubscriptionKey): Promise<void> {
  await db.query(
    "DELETE FROM subscriptions WHERE user_id = $1 AND board = $2 AND keyword = $3 AND category = $4 AND author = $5",
    [userId, board, normalizeKeyword(keyword), category, normalizeAuthor(author)]
  );
}

/** 關鍵字（'' = 不限）跟作者（'' = 不限）都要符合 */
export async function findSubscriptionsForArticle(board: string, title: string, author: string): Promise<Subscription[]> {
  const { rows } = await db.query<SubscriptionRow>(
    `SELECT * FROM subscriptions WHERE active AND board = $1
       AND (keyword = '' OR strpos(lower($2), keyword) > 0)
       AND (author = '' OR author = lower($3))`,
    [board, title, author.trim()]
  );
  return rows.map(toSubscription).filter((sub) => titleMatchesCategory(title, sub.category));
}
