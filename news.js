const FEED_URL = "https://en.wikipedia.org/api/rest_v1/feed/featured/";

function pad(n) {
  return String(n).padStart(2, "0");
}

async function fetchFeed() {
  for (const daysAgo of [0, 1]) {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - daysAgo);
    const path = `${d.getUTCFullYear()}/${pad(d.getUTCMonth() + 1)}/${pad(d.getUTCDate())}`;
    try {
      const response = await fetch(FEED_URL + path);
      if (response.ok) return await response.json();
    } catch (error) {
      console.error("error with news fetching:", error);
    }
  }
  return null;
}

function randomItem(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function htmlToText(html) {
  return new DOMParser().parseFromString(html, "text/html").body.textContent;
}

function pageTitle(page) {
  return page.titles?.normalized || page.title || "";
}

function pageUrl(page) {
  return page.content_urls?.desktop?.page;
}

function makeArticle(label, headline, text, pages) {
  const article = document.createElement("article");
  article.className = "paper-article";

  const labelEl = document.createElement("div");
  labelEl.className = "paper-label";
  labelEl.textContent = label;

  const headlineEl = document.createElement("h2");
  headlineEl.textContent = headline;

  article.append(labelEl, headlineEl);

  const withImage = pages.find((p) => p.thumbnail?.source);
  if (withImage) {
    const img = document.createElement("img");
    img.src = withImage.thumbnail.source;
    img.alt = pageTitle(withImage);
    article.appendChild(img);
  }

  const textEl = document.createElement("p");
  textEl.textContent = text;
  article.appendChild(textEl);

  const url = pages[0] && pageUrl(pages[0]);
  if (url) {
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener";
    link.textContent = "Read more (Wikipedia)";
    article.appendChild(link);
  }

  return article;
}

async function loadNews() {
  const left = document.getElementById("news-left");
  const right = document.getElementById("news-right");

  const feed = await fetchFeed();
  if (!feed) {
    left.textContent = "Nie udało się pobrać wiadomości.";
    return;
  }

  // lewa kolumna: losowa wiadomość (a gdyby jej nie było, artykuł dnia)
  const stories = (feed.news || []).filter((n) => n.story && n.links?.length);
  if (stories.length > 0) {
    const item = randomItem(stories);
    left.replaceChildren(
      makeArticle("World news", pageTitle(item.links[0]), htmlToText(item.story), item.links)
    );
  } else if (feed.tfa) {
    left.replaceChildren(
      makeArticle("Article of the day", pageTitle(feed.tfa), feed.tfa.extract || "", [feed.tfa])
    );
  }

  // prawa kolumna: losowe wydarzenie "tego dnia w historii"
  const events = (feed.onthisday || []).filter((e) => e.text && e.pages?.length);
  if (events.length > 0) {
    const event = randomItem(events);
    right.replaceChildren(
      makeArticle(`Hot news · ${event.year}`, pageTitle(event.pages[0]), event.text, event.pages)
    );
  }
}

loadNews();