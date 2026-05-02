"use client";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useJobStore } from "@/stores/jobStore";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SortableHead, TablePagination } from "@/components/ui/table-pagination";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { JOB } from "@/constants/job";
import { COMMON_MESSAGE } from "@/constants/common";

export function JobTable() {
  const {
    jobs,
    loading,
    error,
    fetchAll,
    filterByTitle,
    clearFilter,
    resetAll,
    deleteJob,
    page,
    limit,
    total,
    totalPages,
    sortBy,
    sortOrder,
    setPage,
    setSort,
    setLimit,
  } = useJobStore();

  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [deleting, setDeleting] = useState<Record<string, boolean>>({});
  const [locationFilter, setLocationFilter] = useState("all");
  const [jobTypeFilter, setJobTypeFilter] = useState("all");

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleSearch = () => {
    if (!search.trim()) {
      clearFilter();
      return;
    }
    filterByTitle(search);
  };

  const handleClear = () => {
    setSearch("");
    setLocationFilter("all");
    setJobTypeFilter("all");
    resetAll();
  };

  const handleDelete = async (e: React.MouseEvent, jobId: string) => {
    e.stopPropagation();
    if (!window.confirm('Delete this job? This cannot be undone.')) return;
    setDeleting(prev => ({ ...prev, [jobId]: true }));
    try {
      await deleteJob(jobId);
      toast.success('Job deleted.');
    } catch {
      toast.error('Failed to delete job.');
    } finally {
      setDeleting(prev => ({ ...prev, [jobId]: false }));
    }
  };

  return (
    <Card className="p-4">
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center lg:max-w-xl">

          <Input
            placeholder={JOB.JOB_TABLE.SEARCH_BY_TITLE}
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') handleSearch(); }}
            className="w-64"
          />
          <Button onClick={handleSearch} variant="outline">{COMMON_MESSAGE.SEARCH}</Button>
          <Button onClick={handleClear} variant="ghost">{COMMON_MESSAGE.CLEAR}</Button>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Select value={locationFilter} onValueChange={setLocationFilter}>
            <SelectTrigger className="w-full sm:w-[180px]"><SelectValue placeholder="Location" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Locations</SelectItem>
              {Array.from(new Set(jobs.map((job) => job.location).filter(Boolean))).map((location) => (
                <SelectItem key={location} value={location}>{location}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={jobTypeFilter} onValueChange={setJobTypeFilter}>
            <SelectTrigger className="w-full sm:w-[180px]"><SelectValue placeholder="Job Type" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              {Array.from(new Set(jobs.map((job) => job.jobType).filter(Boolean))).map((type) => (
                <SelectItem key={type} value={type}>{type}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {loading && (
        <div className="space-y-3 py-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      )}
      {error && <div className="text-center text-red-500 py-8">{error}</div>}
      {!loading && !error && (
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <SortableHead column="title" label={JOB.JOB_TABLE.TITLE} currentSortBy={sortBy} currentSortOrder={sortOrder} onSort={setSort} />
                <TableHead className="text-left text-sm font-medium">{JOB.JOB_TABLE.LOCATION}</TableHead>
                <TableHead className="text-left text-sm font-medium">{JOB.JOB_TABLE.JOB_TYPE}</TableHead>
                <th className="px-4 py-2 text-left text-sm font-medium">{JOB.JOB_TABLE.OPENINGS}</th>
                <SortableHead column="createdAt" label={JOB.JOB_TABLE.POSTED_AT} currentSortBy={sortBy} currentSortOrder={sortOrder} onSort={setSort} />
                <th></th>
              </TableRow>
            </TableHeader>
            <TableBody>
              {jobs.filter((job) => {
                const locationOk = locationFilter === "all" || job.location === locationFilter;
                const typeOk = jobTypeFilter === "all" || job.jobType === jobTypeFilter;
                return locationOk && typeOk;
              }).length === 0 ? (
                <TableRow>
                  <td colSpan={6} className="text-center py-8 text-muted-foreground">No jobs found.</td>
                </TableRow>
              ) : jobs
                .filter((job) => {
                  const locationOk = locationFilter === "all" || job.location === locationFilter;
                  const typeOk = jobTypeFilter === "all" || job.jobType === jobTypeFilter;
                  return locationOk && typeOk;
                })
                .map((job) => (
                  <TableRow
                    key={job.jobId}
                    className="border-b hover:bg-muted/50 cursor-pointer"
                    onClick={() => navigate(`/jobs/${job.jobId}`)}
                  >
                    <td className="px-4 py-3 text-left">{job.title}</td>
                    <td className="px-4 py-3 text-left">{job.location}</td>
                    <td className="px-4 py-3 text-left">{job.jobType}</td>
                    <td className="px-4 py-3 text-left">{job.openings}</td>
                    <td className="px-4 py-3 text-left text-xs">{new Date(job.createdAt).toLocaleString()}</td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={deleting[job.jobId]}
                        onClick={(e) => handleDelete(e, job.jobId)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
          <TablePagination
            page={page}
            totalPages={totalPages}
            total={total}
            limit={limit}
            onPageChange={setPage}
            onLimitChange={setLimit}
          />
        </div>
      )}
    </Card>
  );
}
