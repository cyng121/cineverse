#!/usr/bin/env python3
"""
AnixTV Advanced Sitemap Generator
Fetches live movies, TV shows, anime, and trending titles from the TMDB proxy
and writes a zero-duplicate, image-enriched XML sitemap index for https://anixtv.buzz.

Usage:
    python3 scripts/generate-sitemaps.py
"""

import datetime
import json
import os
import subprocess
import sys
import urllib.parse
import xml.sax.saxutils as sx

SITE = "https://anixtv.buzz"
API_BASE = "https://tmdb.cyngcreator1234.workers.dev/api"
IMG_BASE = "https://image.tmdb.org/t/p"
OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "public")
TODAY = datetime.date.today().isoformat()


def fetch_json(path: str, params: dict | None = None) -> dict:
    url = API_BASE + path
    if params:
        url += "?" + urllib.parse.urlencode(params)
    try:
        res = subprocess.run(
            ["curl", "-sS", "--fail", "--max-time", "15", url],
            capture_output=True,
            text=True,
            check=True,
        )
        return json.loads(res.stdout) if res.stdout.strip() else {}
    except Exception as exc:
        print(f"WARN: failed {url}: {exc}", file=sys.stderr)
        return {}


def esc(text: str) -> str:
    return sx.escape((text or "").strip())


def clip(text: str, limit: int = 180) -> str:
    clean = " ".join((text or "").split())
    if len(clean) <= limit:
        return clean
    return clean[: limit - 1].rsplit(" ", 1)[0] + "..."


def safe_lastmod(date_str: str | None) -> str:
    if not date_str or len(date_str) < 10:
        return TODAY
    candidate = date_str[:10]
    try:
        d = datetime.date.fromisoformat(candidate)
        if d > datetime.date.today():
            return TODAY
        return candidate
    except ValueError:
        return TODAY


def build_images(item: dict, title: str, overview: str, kind_label: str) -> list[str]:
    imgs = []
    caption = clip(overview, 175) or f"Watch {title} ({kind_label}) in HD on AnixTV."
    backdrop = item.get("backdrop_path")
    poster = item.get("poster_path")
    if backdrop:
        imgs.append(
            "    <image:image>\n"
            f"      <image:loc>{IMG_BASE}/w1280{backdrop}</image:loc>\n"
            f"      <image:title>{esc(title + ' — ' + kind_label + ' on AnixTV')}</image:title>\n"
            f"      <image:caption>{esc(caption)}</image:caption>\n"
            "    </image:image>"
        )
    if poster:
        imgs.append(
            "    <image:image>\n"
            f"      <image:loc>{IMG_BASE}/w780{poster}</image:loc>\n"
            f"      <image:title>{esc(title + ' Poster — AnixTV')}</image:title>\n"
            f"      <image:caption>{esc(caption)}</image:caption>\n"
            "    </image:image>"
        )
    return imgs


def make_url_entry(
    loc: str,
    lastmod: str,
    changefreq: str,
    priority: str,
    images: list[str] | None = None,
    include_hreflang: bool = False,
) -> str:
    parts = [
        "  <url>",
        f"    <loc>{esc(loc)}</loc>",
        f"    <lastmod>{lastmod}</lastmod>",
        f"    <changefreq>{changefreq}</changefreq>",
        f"    <priority>{priority}</priority>",
    ]
    if include_hreflang:
        parts.append(f'    <xhtml:link rel="alternate" hreflang="en" href="{esc(loc)}" />')
        parts.append(f'    <xhtml:link rel="alternate" hreflang="x-default" href="{esc(loc)}" />')
    if images:
        parts.extend(images)
    parts.append("  </url>")
    return "\n".join(parts)


def write_urlset(filename: str, entries: list[str], use_xhtml: bool = False) -> tuple[str, int]:
    path = os.path.join(OUT_DIR, filename)
    ns = [
        'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
        'xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"',
    ]
    if use_xhtml:
        ns.append('xmlns:xhtml="http://www.w3.org/1999/xhtml"')
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<?xml-stylesheet type="text/xsl" href="/sitemap.xsl"?>\n'
        f'<urlset {" ".join(ns)}>\n\n'
        + "\n\n".join(entries)
        + "\n\n</urlset>\n"
    )
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(xml)
    return filename, len(entries)


def write_index(items: list[tuple[str, str]]) -> None:
    path = os.path.join(OUT_DIR, "sitemap.xml")
    blocks = [
        f"  <sitemap>\n    <loc>{SITE}/{fname}</loc>\n    <lastmod>{lastmod}</lastmod>\n  </sitemap>"
        for fname, lastmod in items
    ]
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<?xml-stylesheet type="text/xsl" href="/sitemap.xsl"?>\n'
        '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "\n".join(blocks)
        + "\n</sitemapindex>\n"
    )
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(xml)


def collect_pages(path: str, pages: range, extra_params: dict | None = None) -> list[dict]:
    results = []
    for p in pages:
        params = dict(extra_params or {})
        params["page"] = p
        data = fetch_json(path, params)
        batch = data.get("results") or []
        if not batch:
            break
        results.extend(batch)
    return results


def is_anime(item: dict) -> bool:
    genres = item.get("genre_ids") or []
    lang = item.get("original_language") or ""
    origins = item.get("origin_country") or []
    return 16 in genres and (lang == "ja" or "JP" in origins)


def movie_entry(item: dict, priority: str, changefreq: str, force_today: bool = False) -> str:
    mid = item["id"]
    title = item.get("title") or f"Movie {mid}"
    overview = item.get("overview") or ""
    lastmod = TODAY if force_today else safe_lastmod(item.get("release_date"))
    imgs = build_images(item, title, overview, "HD Movie")
    return make_url_entry(f"{SITE}/movies/{mid}", lastmod, changefreq, priority, imgs)


def tv_entry(item: dict, label: str, priority: str, changefreq: str, force_today: bool = False) -> str:
    tid = item["id"]
    title = item.get("name") or f"Series {tid}"
    overview = item.get("overview") or ""
    lastmod = TODAY if force_today else safe_lastmod(item.get("first_air_date"))
    imgs = build_images(item, title, overview, label)
    return make_url_entry(f"{SITE}/tv/{tid}", lastmod, changefreq, priority, imgs)


def main() -> None:
    seen_movie_ids: set[int] = set()
    seen_tv_ids: set[int] = set()

    # 1. Core public hub pages (excludes /notifications which is noindex)
    hub_specs = [
        ("/", "daily", "1.0", f"{SITE}/images/spiderman.png", "AnixTV – Watch Free Movies, TV Shows & Anime in HD"),
        ("/movies", "daily", "0.95", None, None),
        ("/tv", "daily", "0.95", None, None),
        ("/anime", "daily", "0.95", None, None),
        ("/trending", "daily", "0.9", None, None),
        ("/search", "weekly", "0.85", None, None),
        ("/feedback", "weekly", "0.55", None, None),
    ]
    page_entries = []
    for route, freq, prio, img_url, img_title in hub_specs:
        imgs = None
        if img_url and img_title:
            imgs = [
                "    <image:image>\n"
                f"      <image:loc>{esc(img_url)}</image:loc>\n"
                f"      <image:title>{esc(img_title)}</image:title>\n"
                "      <image:caption>Discover, stream, and track trending movies, TV series, and anime in HD on AnixTV.</image:caption>\n"
                "    </image:image>"
            ]
        page_entries.append(
            make_url_entry(SITE + route, TODAY, freq, prio, imgs, include_hreflang=True)
        )

    # 2. Trending movies & TV (crawled daily, highest priority; deduplicated from other files)
    trending_entries = []
    for item in collect_pages("/trending/movie/week", range(1, 3)):
        mid = item.get("id")
        if not mid or mid in seen_movie_ids:
            continue
        seen_movie_ids.add(mid)
        trending_entries.append(movie_entry(item, "0.9", "daily", force_today=True))

    for item in collect_pages("/trending/tv/week", range(1, 3)):
        tid = item.get("id")
        if not tid or tid in seen_tv_ids:
            continue
        seen_tv_ids.add(tid)
        label = "Anime Series" if is_anime(item) else "TV Series"
        trending_entries.append(tv_entry(item, label, "0.9", "daily", force_today=True))

    # 3. Anime catalog (Japanese animation; excludes trending already listed)
    anime_raw = []
    anime_raw.extend(collect_pages("/discover/tv", range(1, 6), {"with_genres": "16", "with_original_language": "ja", "sort_by": "popularity.desc"}))
    anime_raw.extend(collect_pages("/discover/tv", range(1, 4), {"with_genres": "16", "with_original_language": "ja", "sort_by": "vote_average.desc", "vote_count.gte": "200"}))
    anime_entries = []
    for item in anime_raw:
        tid = item.get("id")
        if not tid or tid in seen_tv_ids:
            continue
        seen_tv_ids.add(tid)
        anime_entries.append(tv_entry(item, "Anime Series", "0.8", "weekly"))

    # 4. Movies catalog (now playing, upcoming, popular, top rated; excludes trending)
    movies_raw = []
    movies_raw.extend(collect_pages("/movie/now_playing", range(1, 3)))
    movies_raw.extend(collect_pages("/movie/upcoming", range(1, 3)))
    movies_raw.extend(collect_pages("/movie/popular", range(1, 7)))
    movies_raw.extend(collect_pages("/movie/top_rated", range(1, 6)))
    movie_entries = []
    for item in movies_raw:
        mid = item.get("id")
        if not mid or mid in seen_movie_ids:
            continue
        seen_movie_ids.add(mid)
        prio = "0.82" if (item.get("popularity") or 0) >= 50 else "0.75"
        movie_entries.append(movie_entry(item, prio, "weekly"))

    # 5. TV catalog (airing today, on the air, popular, top rated; excludes trending + anime)
    tv_raw = []
    tv_raw.extend(collect_pages("/tv/airing_today", range(1, 2)))
    tv_raw.extend(collect_pages("/tv/on_the_air", range(1, 3)))
    tv_raw.extend(collect_pages("/tv/popular", range(1, 7)))
    tv_raw.extend(collect_pages("/tv/top_rated", range(1, 5)))
    tv_entries = []
    for item in tv_raw:
        tid = item.get("id")
        if not tid or tid in seen_tv_ids or is_anime(item):
            continue
        seen_tv_ids.add(tid)
        prio = "0.82" if (item.get("popularity") or 0) >= 50 else "0.75"
        tv_entries.append(tv_entry(item, "TV Series", prio, "weekly"))

    # Write all sub-sitemaps and index
    summary = [
        write_urlset("sitemap-pages.xml", page_entries, use_xhtml=True),
        write_urlset("sitemap-trending.xml", trending_entries),
        write_urlset("sitemap-movies.xml", movie_entries),
        write_urlset("sitemap-tv.xml", tv_entries),
        write_urlset("sitemap-anime.xml", anime_entries),
    ]
    write_index([(fname, TODAY) for fname, _ in summary])

    total = sum(count for _, count in summary)
    for fname, count in summary:
        print(f"Wrote public/{fname}: {count} URLs")
    print(f"Wrote public/sitemap.xml: {len(summary)} sitemaps, {total} total unique URLs")


if __name__ == "__main__":
    main()
