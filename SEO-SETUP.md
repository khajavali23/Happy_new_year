# SEO setup

No one can promise a ranking or a date. These steps let search engines find and understand the site.

## 1. Set the domain

`https://YOUR-DOMAIN.example` is a placeholder in `index.html`, `robots.txt` and `sitemap.xml`. Replace it everywhere **before** launch: a canonical URL pointing at the wrong address can keep the page out of search results.

macOS, from this folder, with your real address:

```bash
sed -i '' 's#https://YOUR-DOMAIN.example#https://www.example.com#g' index.html robots.txt sitemap.xml
grep -rn "YOUR-DOMAIN" index.html robots.txt sitemap.xml   # should print nothing
```

On Linux use `sed -i` without the `''`.

- Use the exact address visitors end up on: `https`, and with or without `www`.
- In a sub-folder (`https://name.github.io/2027`), include the folder.

This updates the canonical URL, share tags, structured data, robots and sitemap together.

## 2. Sitemap and robots

- `sitemap.xml` lists the one page. Change `<lastmod>` when the content really changes.
- `robots.txt` only works at the root of a domain. In a sub-folder it is ignored, so submit the sitemap by hand (step 3).

## 3. Google Search Console

1. Go to https://search.google.com/search-console and add a property.
2. **Domain** property: add the DNS TXT record Google gives you at your domain provider. **URL prefix** property (needed on github.io or netlify.app): use the HTML file or HTML tag method.
3. Open **Sitemaps** and submit `sitemap.xml`.

## 4. Request indexing

1. Paste the page address into the inspection bar at the top of Search Console.
2. Choose **Test live URL** and check the screenshot and HTML.
3. Choose **Request indexing**. It can take from days to weeks.

## 5. Check the share preview and structured data

- Structured data: https://search.google.com/test/rich-results and https://validator.schema.org
- Share card: https://www.linkedin.com/post-inspector/

The share card and page title do not mention the creator, so the reveal stays a surprise. The name is in the page text, the author tag and the structured data for search engines.

## 6. Share it

This page is a wish, not a portfolio, so it has no links to your other sites. To help people who search for the creator, link to it from your GitHub, LinkedIn, Instagram and current portfolio.
