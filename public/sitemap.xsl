<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="2.0"
                xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
                xmlns:sitemap="http://www.sitemaps.org/schemas/sitemap/0.9"
                xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <xsl:output method="html" version="1.0" encoding="UTF-8" indent="yes"/>
  <xsl:template match="/">
    <html lang="en">
      <head>
        <title>AnixTV XML Sitemap</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
        <style>
          body { margin: 0; font-family: Inter, system-ui, -apple-system, sans-serif; background: #141414; color: #e5e5e5; }
          .wrap { max-width: 1100px; margin: 0 auto; padding: 36px 20px 60px; }
          .brand { font-size: 28px; font-weight: 800; letter-spacing: 0.08em; color: #E50914; margin: 0; }
          h1 { font-size: 20px; font-weight: 600; margin: 6px 0 8px; color: #fff; }
          .meta { color: #a0a0a0; font-size: 13px; margin-bottom: 24px; }
          .meta a { color: #E50914; text-decoration: none; }
          .meta a:hover { text-decoration: underline; }
          table { width: 100%; border-collapse: collapse; background: #1b1b1b; border: 1px solid #2b2b2b; border-radius: 10px; overflow: hidden; }
          th { text-align: left; font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: #9ca3af; background: #202020; padding: 12px 14px; border-bottom: 1px solid #2e2e2e; }
          td { padding: 11px 14px; font-size: 13px; border-bottom: 1px solid #252525; vertical-align: middle; }
          tr:last-child td { border-bottom: none; }
          tr:hover td { background: #232323; }
          a { color: #f5f5f5; text-decoration: none; }
          a:hover { color: #E50914; }
          .badge { display: inline-block; font-size: 11px; padding: 2px 8px; border-radius: 6px; background: rgba(229,9,20,0.16); color: #ff6b72; font-weight: 600; }
          .muted { color: #9ca3af; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="wrap">
          <p class="brand">ANIXTV</p>
          <h1>XML Sitemap</h1>
          <p class="meta">
            <xsl:choose>
              <xsl:when test="sitemap:sitemapindex">
                Sitemap Index containing <strong><xsl:value-of select="count(sitemap:sitemapindex/sitemap:sitemap)"/></strong> sitemaps for <a href="https://anixtv.buzz/">anixtv.buzz</a>.
              </xsl:when>
              <xsl:otherwise>
                Contains <strong><xsl:value-of select="count(sitemap:urlset/sitemap:url)"/></strong> indexed URLs · <a href="/sitemap.xml">Back to Sitemap Index</a>
              </xsl:otherwise>
            </xsl:choose>
          </p>

          <xsl:choose>
            <xsl:when test="sitemap:sitemapindex">
              <table>
                <thead>
                  <tr>
                    <th>Sitemap</th>
                    <th>Last Modified</th>
                  </tr>
                </thead>
                <tbody>
                  <xsl:for-each select="sitemap:sitemapindex/sitemap:sitemap">
                    <tr>
                      <td><a href="{sitemap:loc}"><xsl:value-of select="sitemap:loc"/></a></td>
                      <td class="muted"><xsl:value-of select="sitemap:lastmod"/></td>
                    </tr>
                  </xsl:for-each>
                </tbody>
              </table>
            </xsl:when>
            <xsl:otherwise>
              <table>
                <thead>
                  <tr>
                    <th>URL</th>
                    <th>Priority</th>
                    <th>Change Freq</th>
                    <th>Images</th>
                    <th>Last Modified</th>
                  </tr>
                </thead>
                <tbody>
                  <xsl:for-each select="sitemap:urlset/sitemap:url">
                    <tr>
                      <td><a href="{sitemap:loc}"><xsl:value-of select="sitemap:loc"/></a></td>
                      <td><span class="badge"><xsl:value-of select="sitemap:priority"/></span></td>
                      <td class="muted"><xsl:value-of select="sitemap:changefreq"/></td>
                      <td class="muted"><xsl:value-of select="count(image:image)"/></td>
                      <td class="muted"><xsl:value-of select="sitemap:lastmod"/></td>
                    </tr>
                  </xsl:for-each>
                </tbody>
              </table>
            </xsl:otherwise>
          </xsl:choose>
        </div>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
