import { useEffect, useState, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { AppSidebar } from "@/components/home/appSideBar";
import { AppPageHeader } from "@/components/layout/AppPageHeader";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { RefreshCw } from "lucide-react";
import { interviewService, type Interview } from "@/lib/api/interview.service";
import { applicationService } from "@/lib/api/application.service";
import type { JobApplication } from "@/lib/types";
import { SortableTh } from "@/components/ui/table-pagination";

const STATUS_COLORS: Record<string, string> = {
  scheduled: "bg-blue-100 text-blue-700",
  completed: "bg-green-100 text-green-700",
  cancelled: "bg-red-100 text-red-700",
  noshow: "bg-orange-100 text-orange-700",
};

const RESULT_COLORS: Record<string, string> = {
  passed: "bg-green-100 text-green-700",
  failed: "bg-red-100 text-red-700",
};

export default function CandidateInterviewsPage() {
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [resultFilter, setResultFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"scheduledAt" | "jobTitle">("scheduledAt");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  const fetchInterviews = useCallback(async () => {
    setLoading(true);
    try {
      const fetchApplications = async () => {
        const limit = 100;
        let page = 1;
        let totalPages = 1;
        const all: JobApplication[] = [];

        do {
          const res = await applicationService.getMyApplications({
            page,
            limit,
            sortBy: "createdAt",
            sortOrder: "desc",
          });
          all.push(...res.applications);
          totalPages = res.totalPages ?? 1;
          page += 1;
        } while (page <= totalPages);

        return all;
      };

      const [interviewsRes, appsRes] = await Promise.allSettled([
        interviewService.getCandidateInterviews(),
        fetchApplications(),
      ]);

      if (interviewsRes.status === "fulfilled") {
        setInterviews(interviewsRes.value.interviews);
      } else {
        throw interviewsRes.reason;
      }

      if (appsRes.status === "fulfilled") {
        setApplications(appsRes.value);
      } else {
        toast.error("Failed to load interview job titles.");
      }
    } catch {
      toast.error("Failed to load your interviews.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInterviews();
  }, [fetchInterviews]);

  const appMap = useMemo(
    () => new Map(applications.map((app) => [app.applicationId, app])),
    [applications]
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return interviews.filter((iv) => {
      const app = appMap.get(iv.applicationId);
      const jobTitle = (app?.job?.title ?? app?.jobTitle ?? "").toLowerCase();
      const matchesSearch = !query || jobTitle.includes(query) || iv.interviewId.toLowerCase().includes(query);
      const matchesStatus = statusFilter === "all" || iv.status === statusFilter;
      const resultValue = iv.result ?? "none";
      const matchesResult = resultFilter === "all" || resultValue === resultFilter;
      return matchesSearch && matchesStatus && matchesResult;
    });
  }, [interviews, appMap, search, statusFilter, resultFilter]);

  const sorted = useMemo(() => {
    const list = [...filtered];
    list.sort((a, b) => {
      if (sortBy === "jobTitle") {
        const aTitle = (appMap.get(a.applicationId)?.job?.title ?? appMap.get(a.applicationId)?.jobTitle ?? "").toLowerCase();
        const bTitle = (appMap.get(b.applicationId)?.job?.title ?? appMap.get(b.applicationId)?.jobTitle ?? "").toLowerCase();
        return sortOrder === "asc" ? aTitle.localeCompare(bTitle) : bTitle.localeCompare(aTitle);
      }

      const aDate = new Date(a.scheduledAt).getTime();
      const bDate = new Date(b.scheduledAt).getTime();
      return sortOrder === "asc" ? aDate - bDate : bDate - aDate;
    });
    return list;
  }, [filtered, sortBy, sortOrder, appMap]);

  const handleSort = (column: string) => {
    if (column !== "scheduledAt" && column !== "jobTitle") return;
    const newOrder = column === sortBy ? (sortOrder === "asc" ? "desc" : "asc") : "asc";
    setSortBy(column);
    setSortOrder(newOrder);
  };

  const handleClear = () => {
    setSearchInput("");
    setSearch("");
    setStatusFilter("all");
    setResultFilter("all");
    setSortBy("scheduledAt");
    setSortOrder("desc");
  };
  const title = "My Interviews";

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <AppPageHeader
          title={title}
          actions={
            <Button size="sm" variant="outline" onClick={fetchInterviews} className="gap-1.5">
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </Button>
          }
        />

        <div className="flex flex-col gap-4 p-4">
          {loading && (
            <div className="text-center py-8 text-muted-foreground">Loading...</div>
          )}

          {!loading && filtered.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              No interviews found.
            </div>
          )}

          {statusFilter === "completed" && (
            <div className="rounded-md border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-700">
              Interview Completed? Check{" "}
              <Link to="/my-applications" className="font-medium underline underline-offset-2">
                My Applications
              </Link>{" "}
              to see your result.
            </div>
          )}

          {!loading && filtered.length > 0 && (
            <Card>
              <CardContent>
                <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                  <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center lg:max-w-xl">
                    <Input
                      placeholder="Search by job title or interview id"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          setSearch(searchInput);
                        }
                      }}
                    />
                    <Button
                      variant="outline"
                      onClick={() => setSearch(searchInput)}
                    >
                      Search
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={handleClear}
                    >
                      Clear
                    </Button>
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <Select
                      value={statusFilter}
                      onValueChange={(value) => setStatusFilter(value)}
                    >
                      <SelectTrigger className="w-full sm:w-[180px]">
                        <SelectValue placeholder="Filter status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Status</SelectItem>
                        <SelectItem value="scheduled">Scheduled</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                        <SelectItem value="cancelled">Cancelled</SelectItem>
                        <SelectItem value="noshow">No Show</SelectItem>
                      </SelectContent>
                    </Select>

                    <Select
                      value={resultFilter}
                      onValueChange={(value) => setResultFilter(value)}
                    >
                      <SelectTrigger className="w-full sm:w-[180px]">
                        <SelectValue placeholder="Filter result" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Results</SelectItem>
                        <SelectItem value="passed">Passed</SelectItem>
                        <SelectItem value="failed">Failed</SelectItem>
                        <SelectItem value="none">No Result</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Interview Id</TableHead>
                        <SortableTh
                          column="jobTitle"
                          label="Job Title"
                          currentSortBy={sortBy}
                          currentSortOrder={sortOrder}
                          onSort={handleSort}
                        />
                        <SortableTh
                          column="scheduledAt"
                          label="Scheduled At"
                          currentSortBy={sortBy}
                          currentSortOrder={sortOrder}
                          onSort={handleSort}
                        />
                        <TableHead>Status</TableHead>
                        <TableHead>Result</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {sorted.map((iv) => {
                        const app = appMap.get(iv.applicationId);
                        const jobTitle = app?.job?.title ?? app?.jobTitle ?? "-";
                        return (
                        <TableRow key={iv.interviewId}>
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            #{iv.interviewId.slice(0, 6)}
                          </TableCell>
                          <TableCell className="text-muted-foreground">
                            {jobTitle}
                          </TableCell>
                          <TableCell className="text-muted-foreground whitespace-nowrap">
                            {new Date(iv.scheduledAt).toLocaleString()}
                          </TableCell>
                          <TableCell>
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${STATUS_COLORS[iv.status] ?? "bg-secondary text-secondary-foreground"
                                }`}
                            >
                              {iv.status}
                            </span>
                          </TableCell>
                          <TableCell>
                            {iv.result ? (
                              <span
                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${RESULT_COLORS[iv.result] ?? ""
                                  }`}
                              >
                                {iv.result}
                              </span>
                            ) : (
                              <span className="text-muted-foreground text-xs">-</span>
                            )}
                          </TableCell>
                        </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}