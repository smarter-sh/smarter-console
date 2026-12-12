import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import { BackButton, RangeControls, ReportStatus, ReportTerms, type RangeQuery } from "./controls";

/** The controls, with a range of their own, as a report has. */
function Controls({
  onChange,
  ...props
}: {
  onChange: (query: RangeQuery) => void;
  hasGranularity?: boolean;
  hasMonths?: boolean;
}) {
  const [query, setQuery] = useState<RangeQuery>({ start: null, end: null });
  function change(next: RangeQuery) {
    setQuery(next);
    onChange(next);
  }
  return <RangeControls query={query} onChange={change} earliest="2026-01-01" note="Older is deleted." {...props} />;
}

describe("RangeControls", () => {
  it("changes the range and its periods, and empties a date to the default", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Controls onChange={onChange} hasGranularity />);
    expect(screen.getByText("Older is deleted.")).toBeInTheDocument();
    expect(screen.getByLabelText("From")).toHaveAttribute("min", "2026-01-01");
    await user.type(screen.getByLabelText("From"), "2026-11-01");
    await user.type(screen.getByLabelText("To"), "2026-11-30");
    await user.selectOptions(screen.getByLabelText("Period"), "week");
    expect(onChange).toHaveBeenLastCalledWith({ start: "2026-11-01", end: "2026-11-30", granularity: "week" });
    await user.selectOptions(screen.getByLabelText("Period"), "day");
    await user.clear(screen.getByLabelText("From"));
    await user.clear(screen.getByLabelText("To"));
    expect(onChange).toHaveBeenLastCalledWith({ start: null, end: null, granularity: "day" });
  });

  it("offers months to a report that has them, and only to it", async () => {
    const onChange = vi.fn();
    const { rerender } = render(<Controls onChange={onChange} hasGranularity hasMonths />);
    await userEvent.setup().selectOptions(screen.getByLabelText("Period"), "Month");
    expect(onChange).toHaveBeenLastCalledWith({ start: null, end: null, granularity: "month" });
    rerender(<Controls onChange={onChange} hasGranularity />);
    expect(screen.queryByRole("option", { name: "Month" })).not.toBeInTheDocument();
  });

  it("has no periods for a report that isn't by day or week", () => {
    render(<Controls onChange={vi.fn()} />);
    expect(screen.queryByLabelText("Period")).not.toBeInTheDocument();
  });
});

describe("the parts around a report", () => {
  it("say that it is loading, or the api's error", () => {
    const { rerender } = render(<ReportStatus isPending error={null} />);
    expect(screen.getByText("Loading…")).toBeInTheDocument();
    rerender(<ReportStatus isPending={false} error={new Error("Account 9 not found.")} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Account 9 not found.");
    expect(screen.queryByText("Loading…")).not.toBeInTheDocument();
  });

  it("go back, and list terms", async () => {
    const onBack = vi.fn();
    render(
      <>
        <BackButton label="Back to the class" onBack={onBack} />
        <ReportTerms terms={[{ term: "Status", value: "Active" }]} />
      </>,
    );
    await userEvent.setup().click(screen.getByRole("button", { name: "Back to the class" }));
    expect(onBack).toHaveBeenCalledOnce();
    expect(screen.getByText("Status").tagName).toBe("DT");
    expect(screen.getByText("Active").tagName).toBe("DD");
  });
});
