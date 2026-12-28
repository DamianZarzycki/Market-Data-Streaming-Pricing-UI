import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/apiClient", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/services/apiClient")>()),
  apiClient: { get: vi.fn(), post: vi.fn() },
}));

import { ApiError, apiClient } from "@/services/apiClient";
import {
  KILL_SWITCH_RESET_BY,
  fetchRiskDecisions,
  fetchRiskHealth,
  listProfilesWithState,
  resumeProfile,
  riskErrorMessage,
} from "@/services/riskService";

const get = vi.mocked(apiClient.get);

beforeEach(() => {
  vi.resetAllMocks();
});

describe("resumeProfile", () => {
  it("posts the default user and the trimmed justification to the profile's resume URL", async () => {
    vi.mocked(apiClient.post).mockResolvedValue({ profile_id: "p-1", status: "ACTIVE" });

    const profile = await resumeProfile("p-1", "  Trade closed by hand, checked  ");

    expect(profile.status).toBe("ACTIVE");
    expect(apiClient.post).toHaveBeenCalledWith(expect.stringMatching(/\/profiles\/p-1\/resume$/), {
      reset_by: KILL_SWITCH_RESET_BY,
      justification: "Trade closed by hand, checked",
    });
  });
});

describe("fetchRiskHealth", () => {
  it("returns the body of a 503: it says what does not work", async () => {
    const body = { status: "DOWN", reasons: ["database: timeout"] };
    get.mockRejectedValue(new ApiError("Request failed", 503, body));
    expect(await fetchRiskHealth()).toBe(body);
  });

  it("fails when something else answered in its place", async () => {
    get.mockRejectedValue(new ApiError("Request failed", 503, "<html>Service Unavailable</html>"));
    await expect(fetchRiskHealth()).rejects.toThrow("Request failed");
    get.mockRejectedValue(new ApiError("Bad gateway", 502, { error: "Bad gateway" }));
    await expect(fetchRiskHealth()).rejects.toThrow("Bad gateway");
  });
});

describe("listProfilesWithState", () => {
  it("names a service from before this view, whose profiles have no state", async () => {
    get.mockResolvedValue({ profiles: [{ profile_id: "p-1", state: {} }, { profile_id: "p-2" }] });
    const error = await listProfilesWithState().catch((caught: unknown) => caught);
    expect(riskErrorMessage(error)).toMatch(/^Risk-service is older than this view/);
  });

  it("returns the profiles, also when there are none", async () => {
    get.mockResolvedValue({ profiles: [] });
    expect(await listProfilesWithState()).toEqual([]);
  });
});

it("asks for the decisions of one profile, or of all", async () => {
  get.mockResolvedValue({ decisions: [] });
  await fetchRiskDecisions(5, "p-1");
  await fetchRiskDecisions(100);
  expect(get.mock.calls.map(([url]) => url.split("?")[1])).toEqual([
    "limit=5&profile_id=p-1",
    "limit=100",
  ]);
});

it("says that the service did not answer, instead of the browser's or the proxy's words", () => {
  const silent = "Risk-service did not answer.";
  expect(riskErrorMessage(new TypeError("Failed to fetch"))).toBe(silent);
  // The Vite proxy answers with an empty 500 when it does not reach the service.
  expect(riskErrorMessage(new ApiError("Request failed with status 500", 500, ""))).toBe(silent);
  const own = new ApiError("Unknown profile_id", 404, { message: "Unknown profile_id" });
  expect(riskErrorMessage(own)).toBe("Unknown profile_id");
});
