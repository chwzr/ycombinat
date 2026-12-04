"use client";
import { QueryClientProvider } from "react-query";
import { queryClient } from "@/api/query_client";
import {
  FrontPageQuery,
  StoryFrontPageJson,
  StoryItem,
  useHnPage,
} from "@/api/use-hn-page";
import { FrontPageViewer } from "./FrontPageViewer";
import { FrontPageFooter } from "./FrontPageFooter";
import { LoadingScreen } from "./loading_screen";
import { RadioButton } from "./RadioButton";
import React, { useState } from "react";
import { useSetUrlQueryParams } from "./usePageFromParams";
import { Time } from "./time";

export function FrontPageViewerWrapper(props: FrontPageQuery) {
  return (
    <QueryClientProvider client={queryClient}>
      <PageViewer {...props} />
    </QueryClientProvider>
  );
}

const LIVE_UPDATE_INTERVAL_MS = 30 * 1000;

function PageViewer(props: FrontPageQuery) {
  const [liveUpdates, setLiveUpdates] = useState(false);
  const query = useHnPage(props, {
    refetchInterval: liveUpdates ? LIVE_UPDATE_INTERVAL_MS : false,
  });
  // the "newest" page is ordered by the api already, don't reorder it
  const [sortValue, setSortValue] = useState(
    props.tag === "newest" ? SortOption.unsorted : SortOption.byPoints
  );
  const sorted = useFrontPageSort(query.data, sortValue);
  const { patchQueryParams } = useSetUrlQueryParams();
  if (query.isLoading) {
    return <LoadingScreen />;
  }
  if (query.status === "error") {
    return (
      <div className="text-term-red">
        Problem loading data, err: {query.error + ""}
      </div>
    );
  }
  if (!query.data || !sorted) {
    return <div>No data?...</div>;
  }
  const hasDate = props.tag === "show_hn" || props.tag === "ask_hn";
  const dateButtons = hasDate && (
    <DateButtons
      date={props.date}
      onClickYesterday={() => {
        patchQueryParams({
          date: Time.fromDateString({ dateString: props.date })
            .subtract1Day()
            .formatAsDateString(),
          page: "1",
        });
      }}
      onClickTomorrow={() => {
        patchQueryParams({
          date: Time.fromDateString({ dateString: props.date })
            .add1Day()
            .formatAsDateString(),
          page: "1",
        });
      }}
    />
  );
  return (
    <div className="flex flex-col w-full text-ink">
      <div className="pb-3">{dateButtons}</div>
      <SortOptions
        value={sortValue}
        onChange={setSortValue}
        liveUpdates={liveUpdates}
        onLiveUpdatesChange={setLiveUpdates}
        lastUpdatedAt={liveUpdates ? query.dataUpdatedAt : undefined}
      />
      <FrontPageViewer data={sorted} />
      <FrontPageFooter pageCount={query.data.nbPages} />
      <table>
        <tbody>
          <OptionRow
            label="Per page"
            option={
              <PerPageOptions
                value={props.pageSize}
                onChange={(perPage) => patchQueryParams({ perPage })}
              />
            }
          />
          {hasDate && (
            <OptionRow
              label="Date"
              option={
                <DateSelect
                  valueDateString={props.date}
                  onChange={(newDate) =>
                    patchQueryParams({
                      date: Time.fromDateObj({
                        dateObj: newDate,
                      }).formatAsDateString(),
                      page: "1",
                    })
                  }
                />
              }
            />
          )}
          {hasDate && <OptionRow label="" option={dateButtons} />}
        </tbody>
      </table>
    </div>
  );
}

function OptionRow(props: { label: string; option: React.ReactNode }) {
  return (
    <tr className="py-1">
      <td className="pr-2 w-24">{props.label}</td>
      <td className="">{props.option}</td>
    </tr>
  );
}

function PerPageOptions(props: {
  value: string;
  onChange: (newPerPage: string) => void;
}) {
  return (
    <select
      value={props.value}
      className="border border-line bg-surface text-ink p-1"
      onChange={(e) => props.onChange(e.target.value)}
    >
      <option>50</option>
      <option>100</option>
    </select>
  );
}

const today = Time.now().formatAsDateString();

function DateSelect(props: {
  valueDateString: string;
  onChange: (newDate: Date) => void;
}) {
  const onInput = (date: string) => {
    props.onChange(new Date(date));
  };
  return (
    <input
      type="date"
      value={props.valueDateString || today}
      onChange={(e) => onInput(e.target.value)}
    />
  );
}

function DateButtons(props: {
  date: string;
  onClickTomorrow: () => void;
  onClickYesterday: () => void;
}) {
  const canClickTomorrow = React.useMemo(() => {
    const startOfToday = Time.now().startOfDay().formatAsHnSeconds();
    const endOfSelectedDay = Time.fromDateString({ dateString: props.date })
      .endOfDay()
      .formatAsHnSeconds();
    const canClickTomorrow = endOfSelectedDay < startOfToday;
    return canClickTomorrow;
  }, [props.date]);

  return (
    <div className="flex justify-between underline">
      <button onClick={props.onClickYesterday}>Previous Day</button>
      {canClickTomorrow ? (
        <button onClick={props.onClickTomorrow}>Next Day</button>
      ) : (
        <div />
      )}
    </div>
  );
}

function useFrontPageSort(
  data: StoryFrontPageJson | undefined,
  sortValue: SortOption
): StoryFrontPageJson | undefined {
  if (!data) {
    return undefined;
  }
  if (sortValue === SortOption.unsorted) {
    return data;
  }
  const sortFn =
    sortValue === SortOption.byPoints ? sortByPoints : sortByComments;
  const hitsSorted = [...data.hits].sort(sortFn);
  return {
    ...data,
    hits: hitsSorted,
  };
}

function sortByPoints(item1: StoryItem, item2: StoryItem): number {
  return item2.points - item1.points;
}

function sortByComments(item1: StoryItem, item2: StoryItem): number {
  return item2.num_comments - item1.num_comments;
}

const enum SortOption {
  unsorted = "Unsorted",
  byPoints = "Sort by points",
  byComments = "Sort by comments",
}

function SortOptions(props: {
  value: SortOption | undefined;
  onChange: (value: SortOption) => void;
  liveUpdates: boolean;
  onLiveUpdatesChange: (value: boolean) => void;
  lastUpdatedAt?: number;
}) {
  const options: SortOption[] = [
    SortOption.byPoints,
    SortOption.byComments,
    SortOption.unsorted,
  ];

  return (
    <div className="flex flex-wrap items-center gap-2 border border-line p-2 rounded mb-2">
      {options.map((option) => (
        <RadioButton
          key={option}
          value={option}
          label={option}
          checked={option === props.value}
          onChange={(e) => props.onChange(option)}
        />
      ))}
      <label className="ml-auto text-xs flex items-center gap-1 cursor-pointer">
        <input
          type="checkbox"
          className="accent-accent"
          checked={props.liveUpdates}
          onChange={(e) => props.onLiveUpdatesChange(e.target.checked)}
        />
        Live updates
        {props.liveUpdates && props.lastUpdatedAt ? (
          <span className="text-term-green">
            · updated {new Date(props.lastUpdatedAt).toLocaleTimeString()}
          </span>
        ) : null}
      </label>
    </div>
  );
}
