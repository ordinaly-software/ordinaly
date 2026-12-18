import { NextRequest, NextResponse } from "next/server";
import { fetchPostPage } from "@/lib/search-posts";

const DEFAULT_PAGE_SIZE = 6;
const MAX_PAGE_SIZE = 24;

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q");
  const cat = searchParams.get("category");
  const order = searchParams.get("order") === "asc" ? "asc" : "desc";
  const pageParam = Number(searchParams.get("page") || "1");
  const pageSizeParam = Number(searchParams.get("pageSize") || DEFAULT_PAGE_SIZE);

  const page = Number.isFinite(pageParam) && pageParam > 0 ? Math.floor(pageParam) : 1;
  const pageSize = Number.isFinite(pageSizeParam) && pageSizeParam > 0
    ? Math.min(Math.floor(pageSizeParam), MAX_PAGE_SIZE)
    : DEFAULT_PAGE_SIZE;
  const offset = (page - 1) * pageSize;
  const end = offset + pageSize;

  const { items, total } = await fetchPostPage(
    "news",
    { q: q ?? "", cat, order, offset, end },
    { next: { revalidate: 60, tags: ["news"] } },
  );
  return NextResponse.json({ items, total, page, pageSize });
}
