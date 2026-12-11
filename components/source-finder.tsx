"use client";

import { useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import {
  REDDIT_COMMUNITIES,
  REDDIT_SEARCHES,
  redditSearchUrl,
} from "@/lib/source-search";

export function RedditFinder() {
  const [community, setCommunity] = useState("All Reddit");
  return (
    <details className="source-finder">
      <summary>
        <Search size={18} /> Find Reddit discussions
      </summary>
      <div className="finder-content">
        <div className="section-heading">
          <div>
            <h3>Search for decisions, not just complaints.</h3>
            <p>
              These are search phrases, not hashtags. Open a search, read the
              discussion, then paste the link and a relevant excerpt into
              Sources below.
            </p>
          </div>
          <label>
            Community
            <select
              value={community}
              onChange={(event) => setCommunity(event.target.value)}
            >
              {REDDIT_COMMUNITIES.map((name) => (
                <option key={name} value={name}>
                  {name === "All Reddit" ? name : `r/${name}`}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="reddit-searches">
          {REDDIT_SEARCHES.map(({ topic, query }) => (
            <a
              key={topic}
              href={redditSearchUrl(query, community)}
              target="_blank"
              rel="noreferrer"
            >
              <span>{topic}</span>
              <strong>{query}</strong>
              <ArrowUpRight size={15} />
            </a>
          ))}
        </div>
        <p className="fine-print">
          Record the query, community, sort order and collection date. Positive
          accounts and people choosing local providers matter too. A community
          name does not prove where a commenter lives. If access is restricted,
          do not bypass it. Reddit is not scraped by this app.
        </p>
      </div>
    </details>
  );
}
