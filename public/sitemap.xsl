<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet version="2.0"
                xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
                xmlns:sitemap="http://www.sitemaps.org/schemas/sitemap/0.9"
                xmlns:image="http://www.google.com/schemas/sitemap-image/1.1"
                xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <xsl:output method="html" version="1.0" encoding="UTF-8" indent="yes"/>
  <xsl:template match="/">
    <html lang="en">
      <head>
        <title>AnixTV XML Sitemap</title>
        <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
        <style>
          * { box-sizing: border-box; }
          body { margin: 0; font-family: Inter, system-ui, -apple-system, sans-serif; background: #101010; color: #e5e5e5; }
          .wrap { max-width: 1180px; margin: 0 auto; padding: 36px 20px 64px; }
          .topbar { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 16px; margin-bottom: 24px; }
          .brand { font-size: 30px; font-weight: 900; letter-spacing: 0.08em; color: #E50914; margin: 0; line-height: 1; }
          h1 { font-size: 20px; font-weight: 600; margin: 8px 0 6px; color: #ffffff; }
          .meta { color: #a0a0a0; font-size: 13px; margin: 0; }
          .meta a, .links a { color: #ff5c64; text-decoration: none; }
          .meta a:hover, .links a:hover { text-decoration: underline; }
          .links { display: flex; flex-wrap: wrap; gap: 12px; font-size: 12px; }
          .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; margin-bottom: 20px; }
          .card { background: #181818; border: 1px solid #282828; border-radius: 10px; padding: 14px 16px; }
          .card-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #8c8c8c; margin-bottom: 4px; }
          .card-value { font-size: 22px; font-weight: 700; color: #ffffff; }
          .controls { display: flex; flex-wrap: wrap; gap: 10px; margin-bottom: 14px; }
          .search { flex: 1; min-width: 220px; background: #181818; border: 1px solid #2c2c2c; color: #fff; border-radius: 8px; padding: 10px 14px; font-size: 13px; outline: none; }
          .search:focus { border-color: #E50914; }
          .table-wrap { overflow-x: auto; border: 1px solid #262626; border-radius: 10px; background: #161616; }
          table { width: 100%; border-collapse: collapse; min-width: 680px; }
          th { text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #9ca3af; background: #1d1d1d; padding: 12px 14px; border-bottom: 1px solid #2a2a2a; }
          td { padding: 11px 14px; font-size: 13px; border-bottom: 1px solid #222222; vertical-align: middle; }
          tr:last-child td { border-bottom: none; }
          tr:hover td { background: #1f1f1f; }
          a.loc { color: #f5f5f5; text-decoration: none; word-break: break-all; }
          a.loc:hover { color: #ff5c64; }
          .badge { display: inline-block; font-size: 11px; padding: 2px 8px; border-radius: 6px; font-weight: 600; }
          .prio-hi { background: rgba(229,9,20,0.18); color: #ff6b72; }
          .prio-md { background: rgba(250,204,21,0.14); color: #facc15; }
          .prio-std { background: rgba(148,163,184,0.14); color: #cbd5e1; }
          .img-tag { display: inline-block; font-size: 11px; padding: 2px 7px; border-radius: 6px; background: rgba(34,197,94,0.14); color: #4ade80; font-weight: 600; }
          .muted { color: #9ca3af; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="wrap">
          <div class="topbar">
            <div>
              <p class="brand">ANIXTV</p>
              <h1>XML Sitemap Explorer</h1>
              <p class="meta">
                Structured XML sitemap for <a href="https://anixtv.buzz/">anixtv.buzz</a>
                <xsl:if test="not(sitemap:sitemapindex)">
                  &#183; <a href="/sitemap.xml">&#8592; Back to Sitemap Index</a>
                </xsl:if>
              </p>
            </div>
            <div class="links">
              <a href="/sitemap.xml">Sitemap Index</a>
              <a href="/robots.txt">robots.txt</a>
              <a href="/llms.txt">llms.txt</a>
              <a href="https://anixtv.buzz/">Open AnixTV</a>
            </div>
          </div>

          <xsl:choose>
            <xsl:when test="sitemap:sitemapindex">
              <div class="stats">
                <div class="card">
                  <div class="card-label">Child Sitemaps</div>
                  <div class="card-value"><xsl:value-of select="count(sitemap:sitemapindex/sitemap:sitemap)"/></div>
                </div>
                <div class="card">
                  <div class="card-label">Format</div>
                  <div class="card-value">Index</div>
                </div>
                <div class="card">
                  <div class="card-label">Domain</div>
                  <div class="card-value" style="font-size:17px;">anixtv.buzz</div>
                </div>
              </div>
              <div class="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Child Sitemap URL</th>
                      <th>Last Modified</th>
                    </tr>
                  </thead>
                  <tbody>
                    <xsl:for-each select="sitemap:sitemapindex/sitemap:sitemap">
                      <tr>
                        <td><a class="loc" href="{sitemap:loc}"><xsl:value-of select="sitemap:loc"/></a></td>
                        <td class="muted"><xsl:value-of select="sitemap:lastmod"/></td>
                      </tr>
                    </xsl:for-each>
                  </tbody>
                </table>
              </div>
            </xsl:when>
            <xsl:otherwise>
              <div class="stats">
                <div class="card">
                  <div class="card-label">Indexed URLs</div>
                  <div class="card-value"><xsl:value-of select="count(sitemap:urlset/sitemap:url)"/></div>
                </div>
                <div class="card">
                  <div class="card-label">Total Images</div>
                  <div class="card-value"><xsl:value-of select="count(sitemap:urlset/sitemap:url/image:image)"/></div>
                </div>
                <div class="card">
                  <div class="card-label">Hreflang Links</div>
                  <div class="card-value"><xsl:value-of select="count(sitemap:urlset/sitemap:url/xhtml:link)"/></div>
                </div>
                <div class="card">
                  <div class="card-label">Visible Rows</div>
                  <div class="card-value" id="visCount"><xsl:value-of select="count(sitemap:urlset/sitemap:url)"/></div>
                </div>
              </div>

              <div class="controls">
                <input id="filterInput" class="search" type="search" placeholder="Filter URLs or titles (e.g. /movies/, /tv/, /trending)..." />
              </div>

              <div class="table-wrap">
                <table id="urlTable">
                  <thead>
                    <tr>
                      <th>URL &amp; Primary Title</th>
                      <th>Priority</th>
                      <th>Freq</th>
                      <th>Images</th>
                      <th>Last Modified</th>
                    </tr>
                  </thead>
                  <tbody>
                    <xsl:for-each select="sitemap:urlset/sitemap:url">
                      <tr>
                        <td>
                          <a class="loc" href="{sitemap:loc}"><xsl:value-of select="sitemap:loc"/></a>
                          <xsl:if test="image:image[1]/image:title">
                            <div class="muted" style="margin-top:3px;"><xsl:value-of select="image:image[1]/image:title"/></div>
                          </xsl:if>
                        </td>
                        <td>
                          <xsl:choose>
                            <xsl:when test="sitemap:priority &gt;= 0.9">
                              <span class="badge prio-hi"><xsl:value-of select="sitemap:priority"/></span>
                            </xsl:when>
                            <xsl:when test="sitemap:priority &gt;= 0.8">
                              <span class="badge prio-md"><xsl:value-of select="sitemap:priority"/></span>
                            </xsl:when>
                            <xsl:otherwise>
                              <span class="badge prio-std"><xsl:value-of select="sitemap:priority"/></span>
                            </xsl:otherwise>
                          </xsl:choose>
                        </td>
                        <td class="muted"><xsl:value-of select="sitemap:changefreq"/></td>
                        <td>
                          <xsl:choose>
                            <xsl:when test="count(image:image) &gt; 0">
                              <span class="img-tag"><xsl:value-of select="count(image:image)"/> img</span>
                            </xsl:when>
                            <xsl:otherwise>
                              <span class="muted">0</span>
                            </xsl:otherwise>
                          </xsl:choose>
                        </td>
                        <td class="muted"><xsl:value-of select="sitemap:lastmod"/></td>
                      </tr>
                    </xsl:for-each>
                  </tbody>
                </table>
              </div>
              <script>
                (function() {
                  var input = document.getElementById('filterInput');
                  var rows = Array.prototype.slice.call(document.querySelectorAll('#urlTable tbody tr'));
                  var vis = document.getElementById('visCount');
                  if (!input) return;
                  input.addEventListener('input', function() {
                    var q = input.value.toLowerCase().trim();
                    var shown = 0;
                    rows.forEach(function(row) {
                      var match = !q || row.textContent.toLowerCase().indexOf(q) !== -1;
                      row.style.display = match ? '' : 'none';
                      if (match) shown++;
                    });
                    if (vis) vis.textContent = String(shown);
                  });
                })();
              </script>
            </xsl:otherwise>
          </xsl:choose>
        </div>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
