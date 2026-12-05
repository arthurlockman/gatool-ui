import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Developer from "./Developer";

const { toastSuccess, toastError, useAuthMock, useAuthClientMock } = vi.hoisted(() => ({
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
  useAuthMock: vi.fn(),
  useAuthClientMock: vi.fn(),
}));

vi.mock("react-toastify", () => ({
  toast: { success: toastSuccess, error: toastError },
}));
vi.mock("../contextProviders/AuthProvider", () => ({
  useAuth: useAuthMock,
}));
vi.mock("../contextProviders/AuthClientContext", () => ({
  UseAuthClient: useAuthClientMock,
}));
vi.mock("components/NotificationBanner", () => ({ default: () => null }));
vi.mock("react-select", () => ({
  default: ({ options, inputValue, onChange, onInputChange, ...props }) => (
    <div>
      <input
        aria-label={props["aria-label"]}
        value={inputValue}
        onChange={(event) =>
          onInputChange(event.target.value, { action: "input-change" })
        }
      />
      {options.map((option) => (
        <button key={option.value} onClick={() => onChange(option)}>
          {option.label}
        </button>
      ))}
    </div>
  ),
}));

function response(status, data) {
  return {
    status,
    statusText: status === 204 ? "No Content" : "OK",
    json: vi.fn(async () => data),
  };
}

function developerProps(overrides = {}) {
  return {
    putNotifications: vi.fn(),
    getNotifications: vi.fn(),
    getSyncStatus: vi.fn(async () => ({
      lastUpdated: "2026-07-26T12:00:00Z",
      totalEvents: 4,
      subscribes: 2,
      unsubscribes: 1,
      profileUpdates: 1,
      cleaned: 0,
      recentEvents: [],
    })),
    systemBell: false,
    setSystemBell: vi.fn(),
    resetCache: vi.fn(),
    putUserPrefs: vi.fn(),
    getUserPrefs: vi.fn(),
    ...overrides,
  };
}

describe("Developer user role editor", () => {
  let httpClient;
  let eventRoleGranted;

  beforeEach(() => {
    eventRoleGranted = false;
    useAuthMock.mockReturnValue({
      user: { "https://gatool.org/roles": ["admin"] },
      getAccessToken: vi.fn(async () => "token"),
    });
    httpClient = {
      get: vi.fn(async (path) => {
        if (path === "system/seasons") {
          return response(200, { frc: 2026, ftc: 2026, updatedBy: null, updatedAt: null });
        }
        if (path === "system/roles") {
          return response(200, [
            {
              name: "firstglobal-write",
              label: "FIRST Global Write",
              description: "Create and update shared FIRST Global team data",
            },
          ]);
        }
        if (path.startsWith("system/users?")) {
          return response(200, [
            {
              email: "person+test@example.com",
              roles: eventRoleGranted ? ["user", "firstglobal-write"] : ["user"],
              createdAt: "2026-01-01T00:00:00Z",
              lastLoginAt: null,
            },
          ]);
        }
        throw new Error(`Unexpected GET ${path}`);
      }),
      put: vi.fn(async () => {
        eventRoleGranted = true;
        return response(200, {
          email: "person+test@example.com",
          roles: ["user", "firstglobal-write"],
          createdAt: "2026-01-01T00:00:00Z",
          lastLoginAt: null,
        });
      }),
      delete: vi.fn(async () => {
        eventRoleGranted = false;
        return response(200, {
          email: "person+test@example.com",
          roles: ["user"],
          createdAt: "2026-01-01T00:00:00Z",
          lastLoginAt: null,
        });
      }),
    };
    useAuthClientMock.mockReturnValue([httpClient, 0]);
  });

  it("searches users and immediately grants only a backend role", async () => {
    render(<Developer {...developerProps()} />);

    fireEvent.click(screen.getByRole("tab", { name: "User Management" }));
    expect(await screen.findByText("Total events: 4")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("User email"), {
      target: { value: "person+test" },
    });

    const userOption = await screen.findByRole("button", {
      name: "person+test@example.com",
    });
    expect(httpClient.get).toHaveBeenCalledWith(
      "system/users?query=person%2Btest&limit=20",
      30000,
      expect.any(AbortSignal)
    );
    fireEvent.click(userOption);

    const userRole = screen.getByLabelText(/User - Base application access/);
    const adminRole = screen.getByLabelText(/Admin - System administrator access/);
    const eventRole = screen.getByLabelText(
      /FIRST Global Write - Create and update shared FIRST Global team data/
    );
    expect(userRole).toBeDisabled();
    expect(userRole).toBeChecked();
    expect(adminRole).toBeDisabled();
    expect(eventRole).not.toBeDisabled();
    expect(eventRole).not.toBeChecked();

    fireEvent.click(eventRole);

    await waitFor(() => {
      expect(httpClient.put).toHaveBeenCalledWith(
        "system/users/person%2Btest%40example.com/roles/firstglobal-write"
      );
      expect(screen.getByText("FIRST Global Write granted.")).toBeInTheDocument();
      expect(eventRole).toBeChecked();
    });
    fireEvent.click(eventRole);

    await waitFor(() => {
      expect(httpClient.delete).toHaveBeenCalledWith(
        "system/users/person%2Btest%40example.com/roles/firstglobal-write"
      );
      expect(screen.getByText("FIRST Global Write revoked.")).toBeInTheDocument();
      expect(eventRole).not.toBeChecked();
    });
  });
});

describe("Developer season settings", () => {
  let httpClient;
  let seasonsPutResponse;

  beforeEach(() => {
    toastSuccess.mockClear();
    toastError.mockClear();
    useAuthMock.mockReturnValue({
      user: { "https://gatool.org/roles": ["admin"] },
      getAccessToken: vi.fn(async () => "token"),
    });
    httpClient = {
      get: vi.fn(async (path) => {
        if (path === "system/seasons") {
          return response(200, {
            frc: 2026,
            ftc: 2026,
            updatedBy: "previous@example.com",
            updatedAt: "2026-12-01T12:00:00Z",
          });
        }
        if (path === "system/roles") {
          return response(200, []);
        }
        throw new Error(`Unexpected GET ${path}`);
      }),
      put: vi.fn(async () => seasonsPutResponse),
    };
    seasonsPutResponse = response(200, {
      frc: 2026,
      ftc: 2026,
      updatedBy: "admin@example.com",
      updatedAt: "2026-12-05T12:00:00Z",
    });
    useAuthClientMock.mockReturnValue([httpClient, 0]);
  });

  it("loads the current seasons and metadata", async () => {
    render(<Developer {...developerProps()} />);

    fireEvent.click(screen.getByRole("tab", { name: "Season Settings" }));
    expect(await screen.findByText(/Last updated by previous@example\.com/)).toBeInTheDocument();

    expect(httpClient.get).toHaveBeenCalledWith("system/seasons");
  });

  it("saves changed seasons after confirmation", async () => {
    render(<Developer {...developerProps()} />);

    fireEvent.click(screen.getByRole("tab", { name: "Season Settings" }));
    await screen.findByText(/Last updated by previous@example\.com/);

    // The mocked react-select renders every option as a button; the first
    // rendered "2027" belongs to the FRC select.
    fireEvent.click(screen.getAllByRole("button", { name: "2027" })[0]);

    fireEvent.click(screen.getByRole("button", { name: "Save Current Seasons" }));
    expect(await screen.findByText("Update current seasons?")).toBeInTheDocument();
    const frcLine = screen.getByText(/FRC:/).closest("div");
    expect(frcLine).toHaveTextContent(/2026\s*→\s*2027/);

    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));

    await waitFor(() => {
      expect(httpClient.put).toHaveBeenCalledWith("system/seasons", {
        frc: 2027,
        ftc: 2026,
      });
      expect(toastSuccess).toHaveBeenCalledWith("Current seasons saved successfully.");
    });
  });

  it("shows an error toast when saving fails", async () => {
    seasonsPutResponse = {
      status: 500,
      statusText: "Internal Server Error",
      json: vi.fn(async () => null),
    };
    render(<Developer {...developerProps()} />);

    fireEvent.click(screen.getByRole("tab", { name: "Season Settings" }));
    await screen.findByText(/Last updated by previous@example\.com/);

    fireEvent.click(screen.getAllByRole("button", { name: "2027" })[0]);
    fireEvent.click(screen.getByRole("button", { name: "Save Current Seasons" }));
    fireEvent.click(await screen.findByRole("button", { name: "Save Changes" }));

    await waitFor(() => {
      expect(toastError).toHaveBeenCalledWith(
        "Save failed: Internal Server Error. Please try again."
      );
    });
  });
});
