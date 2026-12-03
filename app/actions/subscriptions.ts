"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { deleteSession, getSession } from "@/app/lib/session";
import { parseBoard } from "@/app/services/boards";
import { parseCategory } from "@/app/services/categories";
import { subscribe, unsubscribe, type SubscriptionKey } from "@/app/services/subscriptions";

function readKey(formData: FormData): SubscriptionKey {
  return {
    board: parseBoard(formData.get("board")),
    keyword: formData.get("keyword")?.toString().trim() ?? "",
    category: parseCategory(formData.get("category")),
    author: formData.get("author")?.toString().trim() ?? "",
  };
}

export async function subscribeAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/api/auth/discord");

  const key = readKey(formData);
  // 關鍵字、作者至少要填一個；PTT ID 只會是英數字
  if (!key.keyword && !key.author) return;
  if (key.author && !/^[A-Za-z0-9]{1,12}$/.test(key.author)) return;

  await subscribe(session.userId, key);
  revalidatePath("/subscriptions");
}

export async function unsubscribeAction(formData: FormData) {
  const session = await getSession();
  if (!session) redirect("/api/auth/discord");

  const key = readKey(formData);
  if (!key.keyword && !key.author) return;

  await unsubscribe(session.userId, key);
  revalidatePath("/subscriptions");
}

export async function logoutAction() {
  await deleteSession();
  redirect("/");
}
