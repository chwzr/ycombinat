"use client";
import { Time } from "@/components/time";
import { useQuery } from "react-query";

type ApiFrontTag = "front_page";
type ApiNewestTag = "newest";
type ApiOtherTags = "show_hn" | "ask_hn";

export type FrontPageQuery =
  | {
      tag: ApiFrontTag;
      pageSize: string;
      page: string;
    }
  | {
      tag: ApiNewestTag;
      pageSize: string;
      page: string;
    }
  | {
      tag: ApiOtherTags;
      date: string;
      pageSize: string;
      page: string;
    };

export function useHnPage(
  query: FrontPageQuery,
  options?: { refetchInterval?: number | false }
) {
  const queryKey = getQueryKey(query);
  const refetchInterval = options?.refetchInterval || false;
  const queryRes = useQuery(queryKey, () => fetchHackerNewsFrontPage(query), {
    refetchInterval,
    // keep polling even when the tab/window is in the background,
    // so the page is up to date when it's used as a dashboard
    refetchIntervalInBackground: refetchInterval !== false,
  });
  return queryRes;
}

function getQueryKey(query: FrontPageQuery): string {
  if (query.tag === "front_page") {
    return `front_page_${query.pageSize}_${query.page}`;
  }
  if (query.tag === "newest") {
    return `newest_${query.pageSize}_${query.page}`;
  }
  return `${query.tag}_${query.date}_${query.pageSize}_${query.page}`;
}

export type StoryItem = {
  author: string;
  created_at_i: number;
  created_at: string;
  num_comments: number;
  objectID: string;
  points: number;
  title: string;
  url: string;
};

export type StoryFrontPageJson = {
  hits: StoryItem[];
  nbPages: number;
  hitsPerPage: number;
  page: number;
};

async function fetchHackerNewsFrontPage(args: FrontPageQuery) {
  const url = getQueryUrl(args);
  return fetch(url).then(
    (response) => response.json() as unknown as StoryFrontPageJson
  );
}

function getQueryUrl(args: FrontPageQuery): string {
  const b = new QueryBuilder();
  if (args.tag === "newest") {
    // newest submissions: all stories, ordered by creation date.
    // there is no "newest" tag on algolia, plain "story" sorted by date is it
    b.addTag("story");
    b.setPath("search_by_date");
  } else {
    b.addTag(args.tag);
    if (args.tag !== "front_page") {
      b.setPath("search_by_date");
      b.addCreatedBeforeAfter({
        after: Time.fromDateString({ dateString: args.date })
          .setClockNow()
          .subtract1Day()
          .formatAsHnSeconds(),
        before: Time.fromDateString({ dateString: args.date })
          .setClockNow()
          .formatAsHnSeconds(),
      });
    }
  }
  b.addPageSize(args.pageSize);
  b.addPage(Number(args.page) - 1);
  return b.build();
}

class QueryBuilder {
  private queryString: string = "";
  private baseUrl = "https://hn.algolia.com/api/v1/";
  private path = "search";

  setPath(path: string) {
    this.path = path;
    return this;
  }

  addTag(tag: string) {
    this.queryString += `tags=${tag}&`;
    return this;
  }

  addCreatedBeforeAfter(args: { after: number; before: number }) {
    this.queryString += `numericFilters=created_at_i>${args.after},created_at_i<${args.before}&`;
    return this;
  }

  addPage(page: number) {
    this.queryString += `page=${page}&`;
    return this;
  }

  addPageSize(pageSize: string) {
    this.queryString += `hitsPerPage=${pageSize}&`;
    return this;
  }

  build() {
    const url = `${this.baseUrl}${this.path}?${this.queryString}`;
    return url;
  }
}
