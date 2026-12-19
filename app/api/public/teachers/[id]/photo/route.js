import { API_URL } from "@/lib/api";

// Teacher photos go through the website, so Vercel keeps a copy and can show them while the free
// API server is asleep. Safe to keep for a year: a new photo gets a new ?v= in its address.
export async function GET(request, { params }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) return new Response(null, { status: 404 });

  // No time limit: the first visitor after a deploy may have to wait for the API to wake up
  const res = await fetch(`${API_URL}/public/teachers/${id}/photo/`).catch(() => null);
  if (!res?.ok) return new Response(null, { status: res?.status === 404 ? 404 : 502, headers: { "Cache-Control": "no-store" } });
  return new Response(res.body, {
    headers: {
      "Content-Type": res.headers.get("Content-Type"),
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
    },
  });
}
