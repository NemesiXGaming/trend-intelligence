"use strict";

/* =========================================
   TREND INTELLIGENCE
   Frontend application
========================================= */

const API_ENDPOINT = "/analyze-trends";
const HISTORY_KEY = "trend-intelligence-history";
const MAX_HISTORY = 20;

const elements = {
    form: document.getElementById("trend-form"),
    input: document.getElementById("niche-input"),
    analyzeButton: document.getElementById("analyze-button"),
    buttonLabel: document.getElementById("button-label"),
    clearSearch: document.getElementById("clear-search"),
    searchError: document.getElementById("search-error"),

    historyToggle: document.getElementById("history-toggle"),
    historySection: document.getElementById("history-section"),
    historyList: document.getElementById("history-list"),
    clearHistory: document.getElementById("clear-history"),

    resultsSection: document.getElementById("results-section"),
    resultsTitle: document.getElementById("results-title"),
    newSearchButton: document.getElementById("new-search-button"),

    trendingTopics: document.getElementById("trending-topics"),
    seoTitles: document.getElementById("seo-titles"),
    keywords: document.getElementById("keywords"),
    hashtags: document.getElementById("hashtags"),
    contentAngles: document.getElementById("content-angles"),

    copyNotice: document.getElementById("copy-notice")
};

let copyNoticeTimer = null;

/* =========================================
   SAFE TEXT AND ELEMENT HELPERS
========================================= */

function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined && text !== null) {
        element.textContent = String(text);
    }

    return element;
}

function clearElement(element) {
    element.replaceChildren();
}

function showSearchError(message) {
    elements.searchError.textContent = message;
    elements.searchError.hidden = false;
}

function hideSearchError() {
    elements.searchError.textContent = "";
    elements.searchError.hidden = true;
}

function showCopyNotice(message) {
    elements.copyNotice.textContent = message;
    elements.copyNotice.hidden = false;

    clearTimeout(copyNoticeTimer);

    copyNoticeTimer = setTimeout(() => {
        elements.copyNotice.hidden = true;
    }, 2200);
}

/* =========================================
   LOADING STATE
========================================= */

function setLoading(isLoading) {
    elements.analyzeButton.disabled = isLoading;
    elements.analyzeButton.classList.toggle("is-loading", isLoading);

    elements.input.disabled = isLoading;

    elements.buttonLabel.textContent = isLoading
        ? "Analysing trends..."
        : "Analyse trends";

    document.querySelectorAll(".category-chip").forEach((button) => {
        button.disabled = isLoading;
    });
}

/* =========================================
   NORMALISE API VALUES
   Gemini may return arrays of strings
   or arrays of structured objects.
========================================= */

function asArray(value) {
    if (Array.isArray(value)) {
        return value;
    }

    if (value === undefined || value === null || value === "") {
        return [];
    }

    if (typeof value === "string") {
        return [value];
    }

    return [value];
}

function getText(item, possibleKeys) {
    if (typeof item === "string" || typeof item === "number") {
        return String(item);
    }

    if (!item || typeof item !== "object") {
        return "";
    }

    for (const key of possibleKeys) {
        if (
            item[key] !== undefined &&
            item[key] !== null &&
            typeof item[key] !== "object"
        ) {
            return String(item[key]);
        }
    }

    return "";
}

function getDescription(item, possibleKeys) {
    if (!item || typeof item !== "object") {
        return "";
    }

    for (const key of possibleKeys) {
        if (
            item[key] !== undefined &&
            item[key] !== null &&
            typeof item[key] !== "object"
        ) {
            return String(item[key]);
        }
    }

    return "";
}

function getAnalysis(data) {
    if (!data || typeof data !== "object") {
        return {};
    }

    let analysis = data.analysis;

    // Some APIs return the analysis as a JSON string.
    if (typeof analysis === "string") {
        try {
            analysis = JSON.parse(analysis);
        } catch {
            return {};
        }
    }

    if (analysis && typeof analysis === "object") {
        return analysis;
    }

    // Fallback if the API returns the analysis fields
    // directly in the response.
    return data;
}

/* =========================================
   RENDER EMPTY STATES
========================================= */

function renderEmpty(container, message) {
    clearElement(container);

    container.appendChild(
        createElement("div", "empty-result", message)
    );
}

/* =========================================
   TRENDING TOPICS
========================================= */

function renderTopics(items) {
    clearElement(elements.trendingTopics);

    const topics = asArray(items);

    if (!topics.length) {
        renderEmpty(
            elements.trendingTopics,
            "No trending topics were returned for this report."
        );
        return;
    }

    topics.forEach((item) => {
        const name = getText(item, [
            "topic",
            "name",
            "title",
            "trend",
            "keyword"
        ]);

        const description = getDescription(item, [
            "description",
            "reason",
            "explanation",
            "why_trending",
            "insight"
        ]);

        const card = createElement("div", "topic-item");

        card.appendChild(createElement("span", "topic-marker"));

        const content = createElement("div", "topic-content");

        content.appendChild(
            createElement(
                "div",
                "topic-name",
                name || "Trending topic"
            )
        );

        if (description) {
            content.appendChild(
                createElement(
                    "div",
                    "topic-description",
                    description
                )
            );
        }

        card.appendChild(content);
        elements.trendingTopics.appendChild(card);
    });
}

/* =========================================
   SEO TITLE SUGGESTIONS
========================================= */

function renderTitles(items) {
    clearElement(elements.seoTitles);

    const titles = asArray(items);

    if (!titles.length) {
        renderEmpty(
            elements.seoTitles,
            "No SEO title suggestions were returned."
        );
        return;
    }

    titles.forEach((item) => {
        const title = getText(item, [
            "title",
            "seo_title",
            "suggestion",
            "text",
            "name"
        ]);

        if (!title) {
            return;
        }

        const row = createElement("div", "title-item");

        row.appendChild(
            createElement("div", "title-text", title)
        );

        const copyButton = createElement(
            "button",
            "copy-button",
            "Copy"
        );

        copyButton.type = "button";
        copyButton.setAttribute(
            "aria-label",
            "Copy SEO title"
        );

        copyButton.addEventListener("click", async () => {
            const copied = await copyText(title);

            if (copied) {
                copyButton.textContent = "Copied";
                copyButton.classList.add("copied");

                showCopyNotice("SEO title copied");

                setTimeout(() => {
                    copyButton.textContent = "Copy";
                    copyButton.classList.remove("copied");
                }, 1600);
            } else {
                showCopyNotice(
                    "Copy unavailable. Please select the title manually."
                );
            }
        });

        row.appendChild(copyButton);
        elements.seoTitles.appendChild(row);
    });

    if (!elements.seoTitles.children.length) {
        renderEmpty(
            elements.seoTitles,
            "No usable SEO title suggestions were returned."
        );
    }
}

/* =========================================
   KEYWORDS AND HASHTAGS
========================================= */

function renderTags(container, items, isHashtag = false) {
    clearElement(container);

    const values = asArray(items);

    if (!values.length) {
        renderEmpty(
            container,
            isHashtag
                ? "No hashtags were returned."
                : "No keywords were returned."
        );
        return;
    }

    values.forEach((item) => {
        const value = getText(item, [
            "keyword",
            "hashtag",
            "tag",
            "name",
            "text",
            "value"
        ]);

        if (!value) {
            return;
        }

        const tag = createElement(
            "button",
            isHashtag ? "tag hashtag-tag" : "tag",
            value
        );

        tag.type = "button";

        tag.setAttribute(
            "aria-label",
            `Copy ${isHashtag ? "hashtag" : "keyword"}: ${value}`
        );

        tag.title = "Tap to copy";

        tag.addEventListener("click", async () => {
            const copied = await copyText(value);

            showCopyNotice(
                copied
                    ? `${isHashtag ? "Hashtag" : "Keyword"} copied`
                    : "Copy unavailable. Please select the text manually."
            );
        });

        container.appendChild(tag);
    });

    if (!container.children.length) {
        renderEmpty(container, "No usable items were returned.");
    }
}

/* =========================================
   CONTENT ANGLES
========================================= */

function renderAngles(items) {
    clearElement(elements.contentAngles);

    const angles = asArray(items);

    if (!angles.length) {
        renderEmpty(
            elements.contentAngles,
            "No content angles were returned."
        );
        return;
    }

    angles.forEach((item, index) => {
        const title = getText(item, [
            "angle",
            "title",
            "idea",
            "name",
            "topic",
            "text"
        ]);

        const description = getDescription(item, [
            "description",
            "explanation",
            "approach",
            "details",
            "reason"
        ]);

        const card = createElement("div", "angle-item");

        card.appendChild(
            createElement(
                "div",
                "angle-number",
                `IDEA ${String(index + 1).padStart(2, "0")}`
            )
        );

        card.appendChild(
            createElement(
                "div",
                "angle-title",
                title || "Content idea"
            )
        );

        if (description) {
            card.appendChild(
                createElement(
                    "div",
                    "angle-description",
                    description
                )
            );
        }

        elements.contentAngles.appendChild(card);
    });
}

/* =========================================
   RENDER COMPLETE REPORT
========================================= */

function renderReport(data, niche) {
    const analysis = getAnalysis(data);

    elements.resultsTitle.textContent =
        `${niche} trend report`;

    renderTopics(analysis.trending_topics);
    renderTitles(analysis.seo_titles);
    renderTags(elements.keywords, analysis.keywords);
    renderTags(elements.hashtags, analysis.hashtags, true);
    renderAngles(analysis.content_angles);

    elements.resultsSection.hidden = false;

    // Move the report into view without abruptly
    // jumping the user to the top of the page.
    elements.resultsSection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

/* =========================================
   COPY TEXT
========================================= */

async function copyText(text) {
    try {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
            return true;
        }
    } catch {
        // Try the fallback below.
    }

    let temporaryInput;

    try {
        temporaryInput = document.createElement("textarea");
        temporaryInput.value = text;
        temporaryInput.setAttribute("readonly", "");
        temporaryInput.style.position = "fixed";
        temporaryInput.style.left = "-9999px";
        temporaryInput.style.top = "0";

        document.body.appendChild(temporaryInput);

        temporaryInput.select();
        temporaryInput.setSelectionRange(0, text.length);

        return document.execCommand("copy");
    } catch {
        return false;
    } finally {
        if (temporaryInput && temporaryInput.parentNode) {
            temporaryInput.parentNode.removeChild(temporaryInput);
        }
    }
}

/* =========================================
   LOCAL REPORT HISTORY
========================================= */

function readHistory() {
    try {
        const saved = localStorage.getItem(HISTORY_KEY);

        if (!saved) {
            return [];
        }

        const history = JSON.parse(saved);

        return Array.isArray(history) ? history : [];
    } catch {
        return [];
    }
}

function saveHistory(history) {
    try {
        localStorage.setItem(
            HISTORY_KEY,
            JSON.stringify(history.slice(0, MAX_HISTORY))
        );

        return true;
    } catch {
        showCopyNotice(
            "Report generated, but browser history could not be saved."
        );

        return false;
    }
}

function saveReportToHistory(niche, data) {
    const history = readHistory();

    const report = {
        niche,
        savedAt: new Date().toISOString(),
        data
    };

    // Keep the most recent report at the top.
    const updatedHistory = [
        report,
        ...history.filter(
            (item) =>
                String(item.niche).toLowerCase() !==
                niche.toLowerCase()
        )
    ].slice(0, MAX_HISTORY);

    saveHistory(updatedHistory);
    renderHistory();
}

function formatDate(dateString) {
    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) {
        return "Previously generated";
    }

    return date.toLocaleString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit"
    });
}

function renderHistory() {
    const history = readHistory();

    clearElement(elements.historyList);

    elements.clearHistory.hidden = history.length === 0;

    if (!history.length) {
        const empty = createElement("div", "empty-history");

        empty.appendChild(
            createElement("div", "empty-history-icon", "↗")
        );

        empty.appendChild(
            createElement(
                "p",
                "empty-title",
                "Your next discovery starts here"
            )
        );

        empty.appendChild(
            createElement(
                "p",
                "empty-description",
                "Reports you generate will appear here for easy access."
            )
        );

        elements.historyList.appendChild(empty);
        return;
    }

    history.forEach((report) => {
        const button = createElement("button", "history-item");

        button.type = "button";

        const content = createElement(
            "div",
            "history-item-content"
        );

        content.appendChild(
            createElement(
                "div",
                "history-item-title",
                report.niche || "Untitled report"
            )
        );

        content.appendChild(
            createElement(
                "div",
                "history-item-date",
                formatDate(report.savedAt)
            )
        );

        button.appendChild(content);

        button.appendChild(
            createElement("span", "history-item-arrow", "→")
        );

        button.addEventListener("click", () => {
            if (!report.data) {
                showCopyNotice("This saved report is unavailable.");
                return;
            }

            elements.input.value = report.niche || "";
            updateClearButton();

            renderReport(report.data, report.niche || "Trend");
        });

        elements.historyList.appendChild(button);
    });
}

/* =========================================
   SEARCH AND API REQUEST
========================================= */

async function analyseNiche(niche) {
    const cleanedNiche = niche.trim();

    if (!cleanedNiche) {
        showSearchError("Enter a niche to analyse.");
        elements.input.focus();
        return;
    }

    if (cleanedNiche.length > 150) {
        showSearchError("Please keep your niche under 150 characters.");
        return;
    }

    hideSearchError();
    setLoading(true);

    try {
        const query = new URLSearchParams({
            niche: cleanedNiche
        });

        const response = await fetch(
            `${API_ENDPOINT}?${query.toString()}`,
            {
                method: "GET",
                headers: {
                    Accept: "application/json"
                }
            }
        );

        let data;

        try {
            data = await response.json();
        } catch {
            throw new Error(
                "The server returned an unreadable response. Please try again."
            );
        }

        if (!response.ok) {
            let message = "The analysis request failed.";

            if (data && typeof data.detail === "string") {
                message = data.detail;
            } else if (data && typeof data.error === "string") {
                message = data.error;
            }

            throw new Error(message);
        }

        const analysis = getAnalysis(data);

        const hasInsights = [
            "trending_topics",
            "keywords",
            "hashtags",
            "content_angles",
            "seo_titles"
        ].some((key) => {
            return asArray(analysis[key]).length > 0;
        });

        if (!hasInsights) {
            throw new Error(
                "The server responded, but no structured insights were found. We may need to match the frontend to the exact API response."
            );
        }

        renderReport(data, cleanedNiche);
        saveReportToHistory(cleanedNiche, data);

    } catch (error) {
        console.error("Trend analysis failed:", error);

        showSearchError(
            error.message ||
            "Something went wrong. Check your server and try again."
        );
    } finally {
        setLoading(false);
    }
}

/* =========================================
   INPUT AND BUTTON EVENTS
========================================= */

function updateClearButton() {
    elements.clearSearch.hidden =
        elements.input.value.length === 0;
}

elements.form.addEventListener("submit", (event) => {
    event.preventDefault();
    analyseNiche(elements.input.value);
});

elements.input.addEventListener("input", () => {
    updateClearButton();
    hideSearchError();
});

elements.clearSearch.addEventListener("click", () => {
    elements.input.value = "";
    updateClearButton();
    elements.input.focus();
});

document.querySelectorAll(".category-chip").forEach((button) => {
    button.addEventListener("click", () => {
        const niche = button.dataset.niche;

        if (!niche) {
            return;
        }

        elements.input.value = niche;
        updateClearButton();

        analyseNiche(niche);
    });
});

elements.historyToggle.addEventListener("click", () => {
    elements.historySection.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
});

elements.clearHistory.addEventListener("click", () => {
    const confirmed = window.confirm(
        "Clear all saved trend reports from this browser?"
    );

    if (!confirmed) {
        return;
    }

    try {
        localStorage.removeItem(HISTORY_KEY);
        renderHistory();
        showCopyNotice("Report history cleared");
    } catch {
        showCopyNotice("Could not clear report history.");
    }
});

elements.newSearchButton.addEventListener("click", () => {
    elements.resultsSection.hidden = true;

    elements.input.value = "";
    updateClearButton();

    elements.input.focus();

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
});

/* =========================================
   START APPLICATION
========================================= */

renderHistory();
updateClearButton();