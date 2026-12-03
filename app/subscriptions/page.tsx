import type { Metadata } from "next";
import InviteNotice from "@/app/components/InviteNotice";
import { getSession } from "@/app/lib/session";
import { subscribeAction, unsubscribeAction } from "@/app/actions/subscriptions";
import { recordPageView } from "@/app/lib/pageview";
import { listArticles } from "@/app/services/articles";
import { BOARDS, DEFAULT_BOARD } from "@/app/services/boards";
import { CATEGORIES, CATEGORY_LABELS } from "@/app/services/categories";
import { listSubscriptions } from "@/app/services/subscriptions";

export const metadata: Metadata = {
  title: "訂閱管理｜PTT 二手雷達",
  description: "用 Discord 帳號登入,訂閱 PTT MacShop、HardwareSale 版關鍵字(例如 iPhone、顯示卡),符合的新文章立即在 Discord 頻道 @ 你。",
};

export default async function SubscriptionsPage() {
  const session = await getSession();
  await recordPageView("/subscriptions");

  if (!session) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-10 flex-1 w-full">
        <h1 className="text-2xl font-semibold tracking-tight mb-2">關鍵字訂閱管理</h1>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-6">
          用 Discord 帳號登入,管理你的關鍵字訂閱——符合的新文章會在 Discord 通知頻道 @ 你。
        </p>
        <InviteNotice />
        <a
          href="/api/auth/discord"
          className="inline-flex items-center gap-2 rounded-lg bg-[#5865F2] px-4 py-2 text-sm font-medium text-white hover:opacity-90"
        >
          用 Discord 登入
        </a>
      </main>
    );
  }

  const subscriptions = await listSubscriptions(session.userId);
  const articlesByKeyword = await Promise.all(
    subscriptions.map(async (sub) => ({
      board: sub.board,
      keyword: sub.keyword,
      category: sub.category,
      author: sub.author,
      articles: await listArticles({
        board: sub.board,
        keyword: sub.keyword,
        category: sub.category,
        author: sub.author,
        limit: 10,
      }),
    }))
  );

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 flex-1 w-full">
      <h1 className="text-2xl font-semibold tracking-tight mb-1">關鍵字訂閱管理</h1>
      <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
        符合的新文章會在 Discord 通知頻道 @ 你({session.username})
      </p>

      <InviteNotice />

      <form action={subscribeAction} className="mb-2 flex flex-col gap-2">
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            name="keyword"
            placeholder="關鍵字,例如 iphone 17"
            className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
          />
          <input
            type="text"
            name="author"
            pattern="[A-Za-z0-9]{1,12}"
            title="PTT ID(英文字母、數字,最多 12 字)"
            placeholder="作者 PTT ID(選填)"
            className="min-w-0 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 sm:w-48 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
          />
        </div>
        <div className="flex gap-2">
          <select
            name="board"
            aria-label="看板"
            defaultValue={DEFAULT_BOARD}
            className="flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 sm:flex-none dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
          >
            {BOARDS.map((board) => (
              <option key={board} value={board}>
                {board}
              </option>
            ))}
          </select>
          <select
            name="category"
            aria-label="文章分類"
            defaultValue=""
            className="flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 sm:flex-none dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
          >
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category ? `只看${CATEGORY_LABELS[category]}` : "販售+徵求都要"}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="shrink-0 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            訂閱
          </button>
        </div>
      </form>
      <p className="mb-8 text-xs text-gray-500 dark:text-gray-400">
        關鍵字、作者至少填一個。只填作者＝追蹤這個人在該看板的所有新文章；兩個都填＝這個人發的、標題又有關鍵字才通知。
      </p>

      {subscriptions.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">還沒有訂閱任何關鍵字。</p>
      ) : (
        <div className="flex flex-col gap-6">
          {articlesByKeyword.map(({ board, keyword, category, author, articles }) => (
            <section
              key={`${board}|${keyword}|${category}|${author}`}
              className="rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-4 py-3 dark:border-gray-800">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                    {board}
                  </span>
                  {author && (
                    <span className="shrink-0 rounded-full bg-violet-100 px-2.5 py-0.5 text-xs font-medium text-violet-700 dark:bg-violet-900/40 dark:text-violet-300">
                      作者 {author}
                    </span>
                  )}
                  {keyword && (
                    <span className="shrink-0 rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                      {keyword}
                    </span>
                  )}
                  {category && (
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                        category === "販售"
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
                          : "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
                      }`}
                    >
                      只看{CATEGORY_LABELS[category]}
                    </span>
                  )}
                  <span className="truncate text-xs text-gray-400">
                    {articles.length > 0 ? `符合 ${articles.length} 篇` : "還沒抓到符合的文章"}
                  </span>
                </div>
                <form action={unsubscribeAction} className="shrink-0">
                  <input type="hidden" name="board" value={board} />
                  <input type="hidden" name="keyword" value={keyword} />
                  <input type="hidden" name="category" value={category} />
                  <input type="hidden" name="author" value={author} />
                  <button type="submit" className="text-xs text-red-600 hover:underline">
                    取消訂閱
                  </button>
                </form>
              </div>

              {articles.length > 0 && (
                <ul className="divide-y divide-gray-100 dark:divide-gray-800">
                  {articles.map((article) => (
                    <li key={article.articleId} className="px-4 py-3">
                      <a
                        href={article.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm font-medium text-gray-900 hover:text-blue-700 dark:text-gray-100 dark:hover:text-blue-400"
                      >
                        {article.title}
                      </a>
                      <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        {article.author} · {article.postTime || article.postDate}
                        {article.pushCount ? ` · 推 ${article.pushCount}` : ""}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}
    </main>
  );
}
