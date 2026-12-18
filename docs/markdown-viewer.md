# Markdown Viewer

Pass untrusted text as `source`. This is a preview-oriented Markdown subset,
not CommonMark or GFM. It supports single-line ATX headings, paragraphs, flat
ordered or unordered lists, simple inline links/emphasis/code, and fenced code.
It does not render HTML, images, tables, nested links or nested lists. Input is
bounded to 200,000 characters and 5,000 lines. Oversized previews are labeled.

Links allow `http://`, `https://`, simple `mailto:` addresses, and relative or
fragment links (no protocol-relative URLs). Unsafe links remain text. Content
does not make network requests until someone follows a link.

`renderers` lets trusted application code override headings, paragraphs, safe
links or fenced code. Custom renderers receive safe React children or code as
plain text; don't insert those strings as HTML. Default fenced code uses the
existing Code View with its Copy action.
